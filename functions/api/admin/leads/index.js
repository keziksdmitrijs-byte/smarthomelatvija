import { json } from '../../../../src/lib/http.js';

export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare('SELECT * FROM leads ORDER BY status = \'new\' DESC, created_at DESC LIMIT 200').all();
  return json({
    leads: results.map((l) => ({
      id: l.id,
      name: l.name,
      phone: l.phone,
      email: l.email,
      message: l.message,
      lang: l.lang,
      status: l.status,
      createdAt: l.created_at,
    })),
  });
}
