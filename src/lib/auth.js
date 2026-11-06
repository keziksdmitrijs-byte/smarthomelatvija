import { HttpError } from './http.js';

// Loads the signed-in client and checks that the session was not revoked.
export async function requireClient(context) {
  const s = context.data.client;
  if (!s || !s.uid) throw new HttpError(401, 'unauthorized', 'Please sign in');
  const user = await context.env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(s.uid).first();
  if (!user || user.session_version !== s.sv || !user.password_hash) {
    throw new HttpError(401, 'unauthorized', 'Please sign in');
  }
  return user;
}

export function requireAdmin(context) {
  const s = context.data.admin;
  if (!s || s.role !== 'admin') throw new HttpError(401, 'unauthorized', 'Admin sign-in required');
  return s;
}

export function publicUser(user) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    phone: user.phone,
    lang: user.lang,
  };
}
