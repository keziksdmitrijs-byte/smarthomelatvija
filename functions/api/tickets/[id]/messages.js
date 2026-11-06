import { HttpError, json, readJson, intParam } from '../../../../src/lib/http.js';
import { requireClient } from '../../../../src/lib/auth.js';
import { addMessage } from '../../../../src/lib/tickets.js';

export async function onRequestPost(context) {
  const user = await requireClient(context);
  const id = intParam(context.params.id);
  const ticket = await context.env.DB.prepare('SELECT * FROM tickets WHERE id = ? AND user_id = ?').bind(id, user.id).first();
  if (!ticket) throw new HttpError(404, 'not_found', 'Ticket not found');
  const body = await readJson(context.request);
  await addMessage(context.env, id, 'client', body.message, null, true);
  return json({ ok: true });
}
