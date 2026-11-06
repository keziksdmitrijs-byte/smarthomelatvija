import { HttpError, json, readJson, intParam, now } from '../../../../../src/lib/http.js';
import { addMessage } from '../../../../../src/lib/tickets.js';

// POST {message} → reply;  POST {status: "open" | "closed"} → change status.
export async function onRequestPost({ request, env, params }) {
  const id = intParam(params.id);
  const ticket = await env.DB.prepare('SELECT id FROM tickets WHERE id = ?').bind(id).first();
  if (!ticket) throw new HttpError(404, 'not_found', 'Ticket not found');
  const body = await readJson(request);
  if (body.message) await addMessage(env, id, 'admin', body.message);
  if (body.status === 'open' || body.status === 'closed') {
    await env.DB.prepare('UPDATE tickets SET status = ?, updated_at = ? WHERE id = ?').bind(body.status, now(), id).run();
  }
  return json({ ok: true });
}
