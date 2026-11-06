import { HttpError, json, readJson, now, str, clientIp, isTrue } from '../../../src/lib/http.js';
import { hashPassword } from '../../../src/lib/crypto.js';
import { sessionCookie } from '../../../src/lib/session.js';
import { rateLimit } from '../../../src/lib/ratelimit.js';
import { validateEmail, validateLang, validatePassword } from '../../../src/lib/validate.js';
import { publicUser } from '../../../src/lib/auth.js';

// Sets a password from an invite link (normal way), or — only when ALLOW_SIGNUP=true —
// creates a new account without an invite.
export async function onRequestPost({ request, env }) {
  const body = await readJson(request);
  const password = validatePassword(body.password);
  const lang = validateLang(body.lang);
  const hash = await hashPassword(password);
  let user;

  if (body.invite) {
    await rateLimit(env, `invite:${clientIp(request)}`, 20, 900);
    user = await env.DB.prepare(
      `UPDATE users SET password_hash = ?, invite_code = NULL, invite_expires_at = NULL,
         session_version = session_version + 1, lang = ?, last_login_at = ?
       WHERE invite_code = ? AND invite_expires_at > ? RETURNING *`,
    ).bind(hash, lang, now(), String(body.invite), now()).first();
    if (!user) throw new HttpError(400, 'invite_invalid', 'Invite link is invalid or expired');
  } else {
    if (!isTrue(env.ALLOW_SIGNUP)) throw new HttpError(403, 'signup_closed', 'Registration is by invitation only');
    await rateLimit(env, `signup:${clientIp(request)}`, 5, 3600);
    const email = validateEmail(body.email);
    const exists = await env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
    if (exists) throw new HttpError(409, 'email_taken', 'This e-mail is already registered');
    user = await env.DB.prepare(
      'INSERT INTO users (email, password_hash, name, phone, lang, created_at, last_login_at) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING *',
    ).bind(email, hash, str(body.name, 120), str(body.phone, 40), lang, now(), now()).first();
  }

  const cookie = await sessionCookie(env, 'client', { uid: user.id, sv: user.session_version });
  return json({ user: publicUser(user) }, 200, { 'set-cookie': cookie });
}
