import { HttpError, json, readJson, now, str } from '../../../../src/lib/http.js';
import { validateEmail, validateLang } from '../../../../src/lib/validate.js';
import { issueInvite } from '../../../../src/lib/invites.js';

export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare(
    `SELECT u.id, u.email, u.name, u.phone, u.site, u.lang, u.created_at, u.last_login_at,
            u.invite_code IS NOT NULL AS invite_pending,
            (SELECT COUNT(*) FROM connections c WHERE c.user_id = u.id AND c.state = 'active') AS connections,
            (SELECT COUNT(*) FROM tickets t WHERE t.user_id = u.id AND t.status = 'open') AS open_tickets
       FROM users u ORDER BY u.created_at DESC`,
  ).all();
  return json({
    clients: results.map((u) => ({
      id: u.id,
      email: u.email,
      name: u.name,
      phone: u.phone,
      site: u.site,
      lang: u.lang,
      createdAt: u.created_at,
      lastLoginAt: u.last_login_at,
      invitePending: !!u.invite_pending,
      connections: u.connections,
      openTickets: u.open_tickets,
    })),
  });
}

// New client + invite link that the installer sends by e-mail / WhatsApp.
export async function onRequestPost({ request, env }) {
  const body = await readJson(request);
  const email = validateEmail(body.email);
  const exists = await env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
  if (exists) throw new HttpError(409, 'email_taken', 'A client with this e-mail already exists');
  const user = await env.DB.prepare(
    'INSERT INTO users (email, name, phone, site, notes, lang, created_at) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id',
  ).bind(email, str(body.name, 120), str(body.phone, 40), str(body.site, 200), str(body.notes, 2000), validateLang(body.lang), now()).first();
  const invite = await issueInvite(env, request, user.id);
  return json({ id: user.id, invite }, 201);
}
