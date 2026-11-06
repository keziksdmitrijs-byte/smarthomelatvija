import { json } from '../../src/lib/http.js';

export function onRequest() {
  return json({ error: 'not_found', message: 'Unknown API route' }, 404);
}
