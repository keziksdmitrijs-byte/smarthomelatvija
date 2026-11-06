// Small HTTP helpers shared by all API routes.

export class HttpError extends Error {
  constructor(status, code, message, extra = {}) {
    super(message || code);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      ...headers,
    },
  });
}

export function errorResponse(err) {
  if (err instanceof HttpError) {
    return json({ error: err.code, message: err.message, ...err.extra }, err.status);
  }
  console.error('Unhandled error', err && err.stack ? err.stack : err);
  return json({ error: 'internal', message: 'Internal error' }, 500);
}

export async function readJson(request, maxBytes = 20000) {
  const type = request.headers.get('content-type') || '';
  if (!type.toLowerCase().startsWith('application/json')) {
    throw new HttpError(415, 'bad_content_type', 'Expected application/json');
  }
  const text = await request.text();
  if (text.length > maxBytes) throw new HttpError(413, 'too_large', 'Request body too large');
  try {
    const data = JSON.parse(text || '{}');
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('not an object');
    return data;
  } catch {
    throw new HttpError(400, 'bad_json', 'Invalid JSON');
  }
}

export function now() {
  return Math.floor(Date.now() / 1000);
}

export function str(value, max = 500) {
  if (value === undefined || value === null) return '';
  return String(value).trim().slice(0, max);
}

export function intParam(value) {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) throw new HttpError(404, 'not_found', 'Not found');
  return n;
}

export function clientIp(request) {
  return request.headers.get('cf-connecting-ip') || 'local';
}

export function isTrue(value) {
  return String(value || '').toLowerCase() === 'true';
}
