import { HttpError, json, readJson, intParam, str } from '../../../../../src/lib/http.js';
import { connectionView } from '../../../../../src/lib/connections.js';
import { validateLang } from '../../../../../src/lib/validate.js';

export async function onRequestGet({ env, params }) {
  const id = intParam(params.id);
  const user = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(id).first();
  if (!user) throw new HttpError(404, 'not_found', 'Client not found');
  const { results } = await env.DB.prepare('SELECT * FROM connections WHERE user_id = ? ORDER BY created_at DESC').bind(id).all();
  return json({
    client: {
      id: user.id,
      email: user.email,
      name: user.name,
      phone: user.phone,
      site: user.site,
      notes: user.notes,
      lang: user.lang,
      createdAt: user.created_at,
      lastLoginAt: user.last_login_at,
      invitePending: !!user.invite_code,
      hasPassword: !!user.password_hash,
    },
    connections: results.map((c) => connectionView(c)),
  });
}

export async function onRequestPatch({ request, env, params }) {
  const id = intParam(params.id);
  const body = await readJson(request);
  const user = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(id).first();
  if (!user) throw new HttpError(404, 'not_found', 'Client not found');
  const next = {
    name: body.name !== undefined ? str(body.name, 120) : user.name,
    phone: body.phone !== undefined ? str(body.phone, 40) : user.phone,
    site: body.site !== undefined ? str(body.site, 200) : user.site,
    notes: body.notes !== undefined ? str(body.notes, 2000) : user.notes,
    lang: body.lang !== undefined ? validateLang(body.lang) : user.lang,
  };
  await env.DB.prepare('UPDATE users SET name = ?, phone = ?, site = ?, notes = ?, lang = ? WHERE id = ?')
    .bind(next.name, next.phone, next.site, next.notes, next.lang, id).run();
  return json({ ok: true });
}
