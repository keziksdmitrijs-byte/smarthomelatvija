// Signed, HttpOnly session cookies (HMAC-SHA256). Two independent cookies:
// one for clients of the portal and one for the administrator.

import { HttpError, now } from './http.js';
import { b64url, fromB64url } from './crypto.js';

const enc = new TextEncoder();
const dec = new TextDecoder();

export const COOKIES = {
  client: { name: 'shl_session', maxAge: 60 * 60 * 24 * 30 },
  admin: { name: 'shl_admin', maxAge: 60 * 60 * 12 },
};

async function hmacKey(env) {
  const secret = env.SESSION_SECRET || '';
  if (secret.length < 24) {
    throw new HttpError(500, 'config', 'SESSION_SECRET is missing or shorter than 24 characters');
  }
  return crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

export async function sessionCookie(env, kind, payload) {
  const { name, maxAge } = COOKIES[kind];
  const body = b64url(enc.encode(JSON.stringify({ ...payload, k: kind, exp: now() + maxAge })));
  const key = await hmacKey(env);
  const sig = b64url(new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(body))));
  return `${name}=${body}.${sig}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}

export function clearCookie(kind) {
  return `${COOKIES[kind].name}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}

function readCookie(request, name) {
  const header = request.headers.get('cookie') || '';
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return null;
}

export async function readSession(request, env, kind) {
  const raw = readCookie(request, COOKIES[kind].name);
  if (!raw || !raw.includes('.')) return null;
  const [body, sig] = raw.split('.');
  try {
    const key = await hmacKey(env);
    const ok = await crypto.subtle.verify('HMAC', key, fromB64url(sig), enc.encode(body));
    if (!ok) return null;
    const payload = JSON.parse(dec.decode(fromB64url(body)));
    if (payload.k !== kind || typeof payload.exp !== 'number' || payload.exp < now()) return null;
    return payload;
  } catch (err) {
    if (err instanceof HttpError) throw err;
    return null;
  }
}
