// Business logic for remote-access connections: one Cloudflare Tunnel + one DNS record
// + one ingress route per client's home.

import { HttpError, now } from './http.js';
import { cloudflare } from './cloudflare.js';
import { nameProblem, normalizeName, validateService } from './validate.js';

// What the browser gets to see about a connection.
export function connectionView(conn, live = {}) {
  return {
    id: conn.id,
    name: conn.name,
    hostname: conn.hostname,
    url: `https://${conn.hostname}`,
    service: conn.service,
    state: conn.state,
    status: live.status || (conn.state === 'active' ? conn.last_status || 'unknown' : 'revoked'),
    activeAt: live.activeAt || null,
    inactiveAt: live.inactiveAt || null,
    createdAt: conn.created_at,
    tokenIssuedAt: conn.token_issued_at,
    tokenRotations: conn.token_rotations,
    lastStatusAt: conn.last_status_at,
    revokedAt: conn.revoked_at,
  };
}

export async function recentEvents(env, connectionId, limit = 8) {
  const { results } = await env.DB.prepare(
    'SELECT actor, type, detail, created_at FROM events WHERE connection_id = ? ORDER BY created_at DESC, id DESC LIMIT ?',
  ).bind(connectionId, limit).all();
  return results;
}

// Cloudflare tunnel status → our status.
const STATUS = { healthy: 'online', degraded: 'degraded', down: 'offline', inactive: 'pending' };

export function mapStatus(cfStatus) {
  return STATUS[cfStatus] || 'unknown';
}

export async function logEvent(env, { connectionId = null, userId = null, actor, type, detail = '' }) {
  await env.DB.prepare(
    'INSERT INTO events (connection_id, user_id, actor, type, detail, created_at) VALUES (?, ?, ?, ?, ?, ?)',
  ).bind(connectionId, userId, actor, type, String(detail).slice(0, 500), now()).run();
}

export async function getConnection(env, id) {
  const conn = await env.DB.prepare('SELECT * FROM connections WHERE id = ?').bind(id).first();
  if (!conn) throw new HttpError(404, 'not_found', 'Connection not found');
  return conn;
}

export async function getOwnConnection(env, user, id) {
  const conn = await getConnection(env, id);
  if (conn.user_id !== user.id || conn.state !== 'active') throw new HttpError(404, 'not_found', 'Connection not found');
  return conn;
}

export async function checkName(env, rawName, cf = cloudflare(env)) {
  const name = normalizeName(rawName);
  const problem = nameProblem(name);
  if (problem) return { name, ok: false, reason: problem };
  const taken = await env.DB.prepare("SELECT id FROM connections WHERE name = ? AND state = 'active'").bind(name).first();
  if (taken) return { name, ok: false, reason: 'name_taken' };
  const existing = await cf.findDns(`${name}.${env.BASE_DOMAIN}`);
  if (existing) return { name, ok: false, reason: 'name_taken' };
  return { name, ok: true, hostname: `${name}.${env.BASE_DOMAIN}` };
}

export async function createConnection(env, { user, name: rawName, service: rawService, actor }) {
  if (!env.BASE_DOMAIN) throw new HttpError(500, 'config', 'BASE_DOMAIN is not configured');
  const cf = cloudflare(env);
  const service = validateService(rawService, env.DEFAULT_SERVICE || 'http://homeassistant.local:8123');

  const max = Number(env.MAX_CONNECTIONS_PER_CLIENT || 3);
  const count = await env.DB.prepare("SELECT COUNT(*) AS n FROM connections WHERE user_id = ? AND state = 'active'")
    .bind(user.id).first();
  if (count.n >= max) throw new HttpError(409, 'limit_reached', `A client can have at most ${max} connections`);

  const check = await checkName(env, rawName, cf);
  if (!check.ok) throw new HttpError(409, check.reason, 'This address is not available');
  const { name, hostname } = check;

  const tunnel = await cf.createTunnel(`shl-${name}`);
  let dns = null;
  try {
    await cf.putConfig(tunnel.id, hostname, service);
    dns = await cf.createDns(hostname, tunnel.id, `SmartHomeLatvija client #${user.id}`);
  } catch (err) {
    // Roll back so no half-made tunnel is left in the account.
    try {
      await cf.deleteTunnel(tunnel.id);
    } catch {
      /* best effort */
    }
    if (err instanceof HttpError && (err.extra.cfCodes || []).includes(81053)) {
      throw new HttpError(409, 'name_taken', 'This address is not available');
    }
    throw err;
  }

  const t = now();
  let row;
  try {
    row = await env.DB.prepare(
      `INSERT INTO connections (user_id, name, hostname, service, tunnel_id, dns_record_id, state, last_status, last_status_at, token_issued_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'active', 'pending', ?, ?, ?) RETURNING *`,
    ).bind(user.id, name, hostname, service, tunnel.id, dns ? dns.id : null, t, t, t).first();
  } catch (err) {
    try {
      if (dns) await cf.deleteDns(dns.id);
      await cf.deleteTunnel(tunnel.id);
    } catch {
      /* best effort */
    }
    throw new HttpError(409, 'name_taken', 'This address is not available');
  }
  await logEvent(env, { connectionId: row.id, userId: user.id, actor, type: 'created', detail: hostname });

  const token = tunnel.token || (await cf.getToken(tunnel.id));
  return { connection: row, token };
}

// Updates our stored status and writes an event when it changed.
export async function syncStatus(env, conn, status) {
  if (!status || status === 'unknown' || conn.last_status === status) return conn;
  await env.DB.prepare('UPDATE connections SET last_status = ?, last_status_at = ? WHERE id = ?')
    .bind(status, now(), conn.id).run();
  if (conn.last_status) {
    await logEvent(env, { connectionId: conn.id, userId: conn.user_id, actor: 'system', type: 'status', detail: status });
  }
  return { ...conn, last_status: status, last_status_at: now() };
}

export async function liveStatus(env, conn, cf = cloudflare(env)) {
  if (conn.state !== 'active') return { status: 'revoked' };
  try {
    const tunnel = await cf.getTunnel(conn.tunnel_id);
    const status = mapStatus(tunnel.status);
    await syncStatus(env, conn, status);
    return {
      status,
      activeAt: tunnel.conns_active_at || null,
      inactiveAt: tunnel.conns_inactive_at || null,
    };
  } catch (err) {
    return { status: 'unknown', error: err.message };
  }
}

export async function rotateToken(env, conn, { actor, disconnect = false }) {
  const cf = cloudflare(env);
  await cf.rotateSecret(conn.tunnel_id);
  if (disconnect) {
    try {
      await cf.deleteConnections(conn.tunnel_id);
    } catch {
      /* the tunnel may have no connections */
    }
  }
  const token = await cf.getToken(conn.tunnel_id);
  await env.DB.prepare('UPDATE connections SET token_issued_at = ?, token_rotations = token_rotations + 1 WHERE id = ?')
    .bind(now(), conn.id).run();
  await logEvent(env, { connectionId: conn.id, userId: conn.user_id, actor, type: 'token_rotated', detail: disconnect ? 'disconnect' : '' });
  return token;
}

export async function disconnectAll(env, conn, actor) {
  await cloudflare(env).deleteConnections(conn.tunnel_id);
  await logEvent(env, { connectionId: conn.id, userId: conn.user_id, actor, type: 'disconnected' });
}

export async function revokeConnection(env, conn, actor) {
  if (conn.state !== 'active') return;
  const cf = cloudflare(env);
  try {
    await cf.deleteConnections(conn.tunnel_id);
  } catch {
    /* none active */
  }
  let recordId = conn.dns_record_id;
  if (!recordId) {
    const rec = await cf.findDns(conn.hostname);
    recordId = rec ? rec.id : null;
  }
  if (recordId) {
    try {
      await cf.deleteDns(recordId);
    } catch (err) {
      if (!String(err.message).includes('81044')) throw err; // 81044 = record not found
    }
  }
  await cf.deleteTunnel(conn.tunnel_id);
  await env.DB.prepare("UPDATE connections SET state = 'revoked', revoked_at = ?, last_status = 'revoked' WHERE id = ?")
    .bind(now(), conn.id).run();
  await logEvent(env, { connectionId: conn.id, userId: conn.user_id, actor, type: 'revoked' });
}

// Full check used by the client "Check" button and by the admin diagnostics card.
export async function diagnose(env, conn) {
  const cf = cloudflare(env);
  const checks = [];

  const [dns, config, tunnel, connectors, probe] = await Promise.all([
    cf.findDns(conn.hostname).catch((e) => ({ error: e.message })),
    cf.getConfig(conn.tunnel_id).catch((e) => ({ error: e.message })),
    cf.getTunnel(conn.tunnel_id).catch((e) => ({ error: e.message })),
    cf.getConnections(conn.tunnel_id).catch(() => []),
    cf.probe(conn.hostname),
  ]);

  const expected = `${conn.tunnel_id}.cfargotunnel.com`;
  const dnsOk = !!dns && !dns.error && dns.content === expected && dns.proxied !== false;
  checks.push({ id: 'dns', ok: dnsOk, detail: dns && !dns.error ? `${dns.type || 'CNAME'} → ${dns.content}${dns.proxied ? ' · proxied' : ''}` : 'missing' });

  const rule = config && !config.error && (config.ingress || []).find((r) => r.hostname === conn.hostname);
  checks.push({ id: 'route', ok: !!rule, detail: rule ? `${conn.hostname} → ${rule.service}` : 'missing' });

  const status = tunnel && !tunnel.error ? mapStatus(tunnel.status) : 'unknown';
  const connCount = connectors.reduce((n, c) => n + ((c.conns && c.conns.length) || 0), 0);
  checks.push({
    id: 'tunnel',
    ok: status === 'online' || status === 'degraded',
    status,
    connections: connCount,
    detail: tunnel && !tunnel.error ? `status: ${tunnel.status}` : 'unknown',
    lastSeen: tunnel && (tunnel.conns_inactive_at || tunnel.conns_active_at) || null,
  });

  checks.push({ id: 'http', ok: probe.result === 'ok', result: probe.result, httpStatus: probe.httpStatus });

  await syncStatus(env, conn, status);
  return { status, checks, checkedAt: now() };
}
