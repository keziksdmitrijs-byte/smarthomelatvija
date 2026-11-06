import { json, intParam } from '../../../../../src/lib/http.js';
import { getConnection, connectionView, diagnose, recentEvents } from '../../../../../src/lib/connections.js';
import { ticketsWithMessages } from '../../../../../src/lib/tickets.js';

// Client card: connection, diagnostics, log and support tickets.
export async function onRequestGet({ env, params }) {
  const conn = await getConnection(env, intParam(params.id));
  const user = await env.DB.prepare('SELECT id, email, name, phone, site, notes, lang, created_at, last_login_at, invite_code FROM users WHERE id = ?')
    .bind(conn.user_id).first();
  let diagnostics = null;
  if (conn.state === 'active') {
    try {
      diagnostics = await diagnose(env, conn);
    } catch (err) {
      diagnostics = { error: err.message };
    }
  }
  const { results: others } = await env.DB.prepare(
    'SELECT * FROM connections WHERE user_id = ? AND id != ? ORDER BY created_at DESC',
  ).bind(conn.user_id, conn.id).all();
  return json({
    connection: { ...connectionView(conn, diagnostics && diagnostics.status ? { status: diagnostics.status } : {}), tunnelId: conn.tunnel_id },
    client: {
      id: user.id,
      email: user.email,
      name: user.name,
      phone: user.phone,
      site: user.site,
      notes: user.notes,
      lang: user.lang,
      createdAt: user.created_at,
      lastLoginAt: user.last_login_at,
      invitePending: !!user.invite_code,
    },
    otherConnections: others.map((c) => connectionView(c)),
    diagnostics,
    events: await recentEvents(env, conn.id, 50),
    tickets: await ticketsWithMessages(env, 't.user_id = ?', [conn.user_id]),
  });
}
