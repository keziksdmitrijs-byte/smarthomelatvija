import { HttpError, json, now } from '../../../src/lib/http.js';

// Lets the portal greet the client by name when they open an invite link.
export async function onRequestGet({ request, env }) {
  const code = new URL(request.url).searchParams.get('code') || '';
  if (code.length < 16) throw new HttpError(404, 'invite_invalid', 'Invite link is invalid or expired');
  const user = await env.DB.prepare('SELECT email, name FROM users WHERE invite_code = ? AND invite_expires_at > ?')
    .bind(code, now())
    .first();
  if (!user) throw new HttpError(404, 'invite_invalid', 'Invite link is invalid or expired');
  return json({ email: user.email, name: user.name });
}
