import { requireAdmin } from '../../../src/lib/auth.js';

const OPEN = new Set(['/api/admin/login', '/api/admin/logout', '/api/admin/session']);

// Every /api/admin/* route except sign-in requires the admin cookie.
export async function onRequest(context) {
  const path = new URL(context.request.url).pathname.replace(/\/$/, '');
  if (!OPEN.has(path)) requireAdmin(context);
  return context.next();
}
