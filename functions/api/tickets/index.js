import { HttpError, json, readJson, now } from '../../../src/lib/http.js';
import { requireClient } from '../../../src/lib/auth.js';
import { ticketsWithMessages, addMessage } from '../../../src/lib/tickets.js';
import { getOwnConnection, diagnose } from '../../../src/lib/connections.js';
import { rateLimit } from '../../../src/lib/ratelimit.js';

export async function onRequestGet(context) {
  const user = await requireClient(context);
  return json({ tickets: await ticketsWithMessages(context.env, 't.user_id = ?', [user.id]) });
}

// "Vajag palīdzību?" — creates a ticket, optionally with a fresh diagnostics snapshot.
export async function onRequestPost(context) {
  const user = await requireClient(context);
  const { env } = context;
  const body = await readJson(context.request);
  if (!String(body.message || '').trim()) throw new HttpError(400, 'message_required', 'Message is empty');
  await rateLimit(env, `ticket:${user.id}`, 10, 3600);

  let connectionId = null;
  let diagnostics = null;
  if (body.connectionId) {
    const conn = await getOwnConnection(env, user, Number(body.connectionId));
    connectionId = conn.id;
    if (body.attachDiagnostics) {
      try {
        diagnostics = await diagnose(env, conn);
      } catch (err) {
        diagnostics = { error: err.message };
      }
    }
  }
  const ticket = await env.DB.prepare(
    "INSERT INTO tickets (user_id, connection_id, status, created_at, updated_at) VALUES (?, ?, 'open', ?, ?) RETURNING id",
  ).bind(user.id, connectionId, now(), now()).first();
  await addMessage(env, ticket.id, 'client', body.message, diagnostics);
  return json({ id: ticket.id }, 201);
}
