import { HttpError, json, readJson, now, clientIp } from '../../../src/lib/http.js';
import { verifyPassword, hashPassword } from '../../../src/lib/crypto.js';
import { sessionCookie } from '../../../src/lib/session.js';
import { rateLimit } from '../../../src/lib/ratelimit.js';
import { publicUser } from '../../../src/lib/auth.js';

let dummyHash = null;

export async function onRequestPost({ request, env }) {
  const body = await readJson(request);
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');
  await rateLimit(env, `login:${clientIp(request)}`, 20, 900);

  const user = email ? await env.DB.prepare('SELECT * FROM users WHERE email = ?').bind(email).first() : null;
  let ok = false;
  if (user && user.password_hash) {
    ok = await verifyPassword(password, user.password_hash);
  } else {
    // Spend the same time as a real check so e-mails cannot be probed by timing.
    dummyHash = dummyHash || (await hashPassword('dummy-password-value'));
    await verifyPassword(password, dummyHash);
  }
  if (!ok) throw new HttpError(401, 'bad_credentials', 'Wrong e-mail or password');

  await env.DB.prepare('UPDATE users SET last_login_at = ? WHERE id = ?').bind(now(), user.id).run();
  const cookie = await sessionCookie(env, 'client', { uid: user.id, sv: user.session_version });
  return json({ user: publicUser(user) }, 200, { 'set-cookie': cookie });
}
