// DEMO_MODE: a stand-in for the Cloudflare API, stored in D1, so the whole flow can be
// tried locally without a Cloudflare account. A new tunnel "connects" 20 seconds after it
// is created, as if the client had pasted the token into the Cloudflared app.

import { HttpError, now } from './http.js';
import { b64, randomBytes } from './crypto.js';
import { interpretProbe } from './probe.js';

const CONNECT_AFTER = 20;

function uuid() {
  return crypto.randomUUID();
}

function tokenFor(row) {
  return btoa(JSON.stringify({ a: 'demo0account0tag', t: row.id, s: row.secret }));
}

function statusOf(row) {
  const t = now();
  if (row.disconnected_at) {
    return t - row.disconnected_at > CONNECT_AFTER ? 'healthy' : 'down';
  }
  return t - row.created_at > CONNECT_AFTER ? 'healthy' : 'inactive';
}

function asTunnel(row) {
  const status = statusOf(row);
  const connectedAt = row.disconnected_at ? row.disconnected_at + CONNECT_AFTER : row.created_at + CONNECT_AFTER;
  return {
    id: row.id,
    name: row.name,
    status,
    created_at: new Date(row.created_at * 1000).toISOString(),
    conns_active_at: status === 'healthy' ? new Date(connectedAt * 1000).toISOString() : null,
    conns_inactive_at: status === 'down' ? new Date(row.disconnected_at * 1000).toISOString() : null,
    remote_config: true,
  };
}

export function demoCloudflare(env) {
  const db = env.DB;
  async function row(id) {
    const r = await db.prepare('SELECT * FROM demo_tunnels WHERE id = ? AND deleted = 0').bind(id).first();
    if (!r) throw new HttpError(502, 'cloudflare', 'Cloudflare API (demo): tunnel not found');
    return r;
  }
  return {
    demo: true,
    async createTunnel(name) {
      const r = { id: uuid(), name, secret: b64(randomBytes(32)), created_at: now() };
      await db.prepare('INSERT INTO demo_tunnels (id, name, secret, created_at) VALUES (?, ?, ?, ?)')
        .bind(r.id, r.name, r.secret, r.created_at).run();
      return { id: r.id, token: tokenFor(r) };
    },
    async putConfig(id, hostname, service) {
      await row(id);
      const config = { ingress: [{ hostname, service, originRequest: {} }, { service: 'http_status:404' }] };
      await db.prepare('UPDATE demo_tunnels SET config = ? WHERE id = ?').bind(JSON.stringify(config), id).run();
    },
    async getConfig(id) {
      const r = await row(id);
      return r.config ? JSON.parse(r.config) : null;
    },
    async getToken(id) {
      return tokenFor(await row(id));
    },
    async getTunnel(id) {
      return asTunnel(await row(id));
    },
    async listTunnels() {
      const { results } = await db.prepare('SELECT * FROM demo_tunnels WHERE deleted = 0').all();
      return results.map(asTunnel);
    },
    async getConnections(id) {
      const t = asTunnel(await row(id));
      if (t.status !== 'healthy') return [];
      const conns = ['rix01', 'arn01', 'rix01', 'arn01'].map((colo, i) => ({ colo_name: colo, id: `${id}-${i}` }));
      return [{ id: 'demo-connector', conns }];
    },
    async rotateSecret(id) {
      await row(id);
      await db.prepare('UPDATE demo_tunnels SET secret = ? WHERE id = ?').bind(b64(randomBytes(32)), id).run();
    },
    async deleteConnections(id) {
      await row(id);
      await db.prepare('UPDATE demo_tunnels SET disconnected_at = ? WHERE id = ?').bind(now(), id).run();
    },
    async deleteTunnel(id) {
      await db.prepare('UPDATE demo_tunnels SET deleted = 1 WHERE id = ?').bind(id).run();
    },
    async createDns(hostname, tunnelId, comment) {
      const exists = await db.prepare('SELECT id FROM demo_dns WHERE name = ?').bind(hostname).first();
      if (exists) {
        throw new HttpError(502, 'cloudflare', 'Cloudflare API (demo): 81053: record already exists', { cfCodes: [81053] });
      }
      const rec = { id: uuid().replace(/-/g, ''), name: hostname, content: `${tunnelId}.cfargotunnel.com`, proxied: true };
      await db.prepare('INSERT INTO demo_dns (id, name, content, proxied, comment) VALUES (?, ?, ?, 1, ?)')
        .bind(rec.id, rec.name, rec.content, String(comment || '')).run();
      return rec;
    },
    async findDns(hostname) {
      const r = await db.prepare('SELECT * FROM demo_dns WHERE name = ?').bind(hostname).first();
      return r ? { ...r, proxied: !!r.proxied, type: 'CNAME' } : null;
    },
    async deleteDns(id) {
      await db.prepare('DELETE FROM demo_dns WHERE id = ?').bind(id).run();
    },
    async dnsCount() {
      const r = await db.prepare('SELECT COUNT(*) AS n FROM demo_dns').first();
      return (r ? r.n : 0) + 6; // pretend the site itself uses a few records
    },
    async probe(hostname) {
      const dns = await db.prepare('SELECT content FROM demo_dns WHERE name = ?').bind(hostname).first();
      if (!dns) return { httpStatus: 0, result: 'unreachable' };
      const id = dns.content.split('.')[0];
      const r = await db.prepare('SELECT * FROM demo_tunnels WHERE id = ? AND deleted = 0').bind(id).first();
      if (!r) return interpretProbe(530, 'error code: 1033');
      return statusOf(r) === 'healthy' ? interpretProbe(200) : interpretProbe(530, 'error code: 1033');
    },
  };
}
