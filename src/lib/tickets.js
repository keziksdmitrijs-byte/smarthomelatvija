import { HttpError, now } from './http.js';

export async function ticketsWithMessages(env, where, binds) {
  const { results: tickets } = await env.DB.prepare(
    `SELECT t.*, u.name AS user_name, u.email AS user_email, c.hostname AS hostname
       FROM tickets t
       JOIN users u ON u.id = t.user_id
       LEFT JOIN connections c ON c.id = t.connection_id
      WHERE ${where}
      ORDER BY t.status = 'open' DESC, t.updated_at DESC
      LIMIT 100`,
  ).bind(...binds).all();
  if (!tickets.length) return [];
  const ids = tickets.map((t) => t.id);
  const { results: messages } = await env.DB.prepare(
    `SELECT * FROM ticket_messages WHERE ticket_id IN (${ids.map(() => '?').join(',')}) ORDER BY created_at, id`,
  ).bind(...ids).all();
  return tickets.map((t) => ({
    id: t.id,
    status: t.status,
    createdAt: t.created_at,
    updatedAt: t.updated_at,
    connectionId: t.connection_id,
    hostname: t.hostname,
    userId: t.user_id,
    userName: t.user_name,
    userEmail: t.user_email,
    messages: messages
      .filter((m) => m.ticket_id === t.id)
      .map((m) => ({
        author: m.author,
        body: m.body,
        diagnostics: m.diagnostics ? JSON.parse(m.diagnostics) : null,
        createdAt: m.created_at,
      })),
  }));
}

export async function addMessage(env, ticketId, author, body, diagnostics = null, reopen = false) {
  const text = String(body || '').trim().slice(0, 4000);
  if (!text) throw new HttpError(400, 'message_required', 'Message is empty');
  await env.DB.batch([
    env.DB.prepare('INSERT INTO ticket_messages (ticket_id, author, body, diagnostics, created_at) VALUES (?, ?, ?, ?, ?)')
      .bind(ticketId, author, text, diagnostics ? JSON.stringify(diagnostics) : null, now()),
    env.DB.prepare(`UPDATE tickets SET updated_at = ?${reopen ? ", status = 'open'" : ''} WHERE id = ?`).bind(now(), ticketId),
  ]);
}
