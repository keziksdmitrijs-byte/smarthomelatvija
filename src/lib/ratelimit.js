import { HttpError, now } from './http.js';

// Simple sliding-window limiter stored in D1. Enough for login and contact forms;
// for heavy abuse add a Cloudflare WAF rate-limiting rule as well.
export async function rateLimit(env, key, limit, windowSec) {
  const since = now() - windowSec;
  const row = await env.DB.prepare('SELECT COUNT(*) AS n FROM rate_limits WHERE key = ? AND created_at > ?')
    .bind(key, since)
    .first();
  if (row && row.n >= limit) {
    throw new HttpError(429, 'rate_limited', 'Too many attempts, try again later');
  }
  await env.DB.batch([
    env.DB.prepare('INSERT INTO rate_limits (key, created_at) VALUES (?, ?)').bind(key, now()),
    env.DB.prepare('DELETE FROM rate_limits WHERE created_at < ?').bind(now() - 86400),
  ]);
}
