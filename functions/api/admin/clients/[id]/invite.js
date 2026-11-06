import { HttpError, json, intParam } from '../../../../../src/lib/http.js';
import { issueInvite } from '../../../../../src/lib/invites.js';

// New invite link — also used to reset a forgotten password.
export async function onRequestPost({ request, env, params }) {
  const id = intParam(params.id);
  const user = await env.DB.prepare('SELECT id FROM users WHERE id = ?').bind(id).first();
  if (!user) throw new HttpError(404, 'not_found', 'Client not found');
  return json({ invite: await issueInvite(env, request, id) });
}
