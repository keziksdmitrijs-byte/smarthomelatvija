import { HttpError, errorResponse } from '../../src/lib/http.js';
import { readSession } from '../../src/lib/session.js';

// Runs before every /api/* route: blocks cross-site writes, reads sessions,
// and turns thrown errors into JSON answers.
export async function onRequest(context) {
  const { request, env } = context;
  try {
    const url = new URL(request.url);
    if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method)) {
      const origin = request.headers.get('origin');
      if (origin && origin !== url.origin) throw new HttpError(403, 'bad_origin', 'Cross-site request blocked');
    }
    if (!env.DB) throw new HttpError(500, 'config', 'D1 database binding "DB" is missing');
    context.data.client = await readSession(request, env, 'client');
    context.data.admin = await readSession(request, env, 'admin');
    return await context.next();
  } catch (err) {
    return errorResponse(err);
  }
}
