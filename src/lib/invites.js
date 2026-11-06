import { now } from './http.js';
import { randomId } from './crypto.js';

const INVITE_DAYS = 14;

// Creates (or replaces) the client's invite code. The link is also how a forgotten
// password is reset: the client opens it and sets a new one.
export async function issueInvite(env, request, userId) {
  const code = randomId(24);
  const expires = now() + INVITE_DAYS * 86400;
  await env.DB.prepare('UPDATE users SET invite_code = ?, invite_expires_at = ? WHERE id = ?').bind(code, expires, userId).run();
  const origin = new URL(request.url).origin;
  return { url: `${origin}/portal/?invite=${code}`, expiresAt: expires };
}
