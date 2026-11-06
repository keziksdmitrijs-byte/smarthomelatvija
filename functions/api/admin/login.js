import { HttpError, json, readJson, clientIp } from '../../../src/lib/http.js';
import { secretsEqual } from '../../../src/lib/crypto.js';
import { sessionCookie } from '../../../src/lib/session.js';
import { rateLimit } from '../../../src/lib/ratelimit.js';

export async function onRequestPost({ request, env }) {
  const expected = env.ADMIN_PASSWORD || '';
  if (expected.length < 8) throw new HttpError(500, 'config', 'ADMIN_PASSWORD is not configured');
  await rateLimit(env, `admin-login:${clientIp(request)}`, 10, 900);
  const body = await readJson(request);
  if (!(await secretsEqual(String(body.password || ''), expected))) {
    throw new HttpError(401, 'bad_credentials', 'Wrong password');
  }
  const cookie = await sessionCookie(env, 'admin', { role: 'admin' });
  return json({ ok: true }, 200, { 'set-cookie': cookie });
}
