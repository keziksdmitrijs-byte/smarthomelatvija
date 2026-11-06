import { json, now } from '../../../src/lib/http.js';
import { cloudflare } from '../../../src/lib/cloudflare.js';
import { connectionView, mapStatus, syncStatus } from '../../../src/lib/connections.js';

const HOUR = 3600;
const DAY = 86400;

// Everything the "Подключения" screen needs, with one Cloudflare call for all statuses.
export async function onRequestGet({ env }) {
  const cf = cloudflare(env);
  const { results: rows } = await env.DB.prepare(
    `SELECT c.*, u.name AS user_name, u.email AS user_email, u.phone AS user_phone, u.site AS user_site,
            (SELECT COUNT(*) FROM tickets t WHERE t.user_id = u.id AND t.status = 'open') AS open_tickets
       FROM connections c JOIN users u ON u.id = c.user_id
      WHERE c.state = 'active' OR c.revoked_at > ?
      ORDER BY c.created_at DESC`,
  ).bind(now() - 90 * DAY).all();

  let tunnels = [];
  let cfError = null;
  try {
    tunnels = await cf.listTunnels();
  } catch (err) {
    cfError = err.message;
  }
  const byId = new Map(tunnels.map((t) => [t.id, t]));

  const counts = { online: 0, degraded: 0, offline: 0, pending: 0, revoked: 0, unknown: 0 };
  const attention = [];
  const items = [];
  for (const row of rows) {
    let live = {};
    if (row.state === 'active') {
      const t = byId.get(row.tunnel_id);
      live = t
        ? { status: mapStatus(t.status), activeAt: t.conns_active_at, inactiveAt: t.conns_inactive_at }
        : { status: cfError ? 'unknown' : 'missing' };
      if (live.status !== 'missing') await syncStatus(env, row, live.status);
    }
    const view = connectionView(row, live);
    if (view.status === 'missing') view.status = 'unknown';
    counts[view.status] = (counts[view.status] || 0) + 1;

    const inactiveSince = live.inactiveAt ? Math.floor(Date.parse(live.inactiveAt) / 1000) : row.last_status_at;
    if (view.status === 'offline' && now() - (inactiveSince || 0) > HOUR) {
      attention.push({ connectionId: row.id, kind: 'offline', since: inactiveSince });
    } else if (view.status === 'degraded') {
      attention.push({ connectionId: row.id, kind: 'degraded' });
    } else if (view.status === 'pending' && now() - row.token_issued_at > 2 * DAY) {
      attention.push({ connectionId: row.id, kind: 'never_connected', since: row.token_issued_at });
    }
    if (row.state === 'active' && now() - row.token_issued_at > 365 * DAY) {
      attention.push({ connectionId: row.id, kind: 'old_token', since: row.token_issued_at });
    }

    items.push({
      ...view,
      client: { id: row.user_id, name: row.user_name, email: row.user_email, phone: row.user_phone, site: row.user_site },
      openTickets: row.open_tickets,
    });
  }

  let dnsCount = null;
  try {
    dnsCount = await cf.dnsCount();
  } catch {
    /* shown as unknown */
  }

  const ticketRow = await env.DB.prepare("SELECT COUNT(*) AS n FROM tickets WHERE status = 'open'").first();
  const leadRow = await env.DB.prepare("SELECT COUNT(*) AS n FROM leads WHERE status = 'new'").first();

  return json({
    connections: items,
    counts,
    attention,
    usage: {
      tunnels: cfError ? null : tunnels.length,
      tunnelLimit: 1000,
      dnsRecords: dnsCount,
      dnsLimit: Number(env.DNS_RECORD_LIMIT || 200),
    },
    openTickets: ticketRow.n,
    newLeads: leadRow.n,
    cloudflareError: cfError,
  });
}
