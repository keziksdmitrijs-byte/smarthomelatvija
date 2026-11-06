import { json } from '../../../src/lib/http.js';
import { clearCookie } from '../../../src/lib/session.js';

export function onRequestPost() {
  return json({ ok: true }, 200, { 'set-cookie': clearCookie('client') });
}
