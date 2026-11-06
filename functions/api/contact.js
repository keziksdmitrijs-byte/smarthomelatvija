import { HttpError, json, readJson, str, now, clientIp } from '../../src/lib/http.js';
import { rateLimit } from '../../src/lib/ratelimit.js';
import { validateLang } from '../../src/lib/validate.js';

// Contact form on the main page → "Заявки" in the admin panel.
export async function onRequestPost({ request, env }) {
  const body = await readJson(request, 10000);
  if (str(body.website)) return json({ ok: true }); // honeypot field filled by bots
  const name = str(body.name, 120);
  const phone = str(body.phone, 40);
  const email = str(body.email, 200);
  const message = str(body.message, 4000);
  if (!name || (!phone && !email)) {
    throw new HttpError(400, 'contact_required', 'Name and a phone number or e-mail are required');
  }
  await rateLimit(env, `contact:${clientIp(request)}`, 5, 3600);
  await env.DB.prepare('INSERT INTO leads (name, phone, email, message, lang, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(name, phone, email, message, validateLang(body.lang), now())
    .run();
  return json({ ok: true });
}
