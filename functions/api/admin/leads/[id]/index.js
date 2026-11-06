import { HttpError, json, readJson, intParam } from '../../../../../src/lib/http.js';

export async function onRequestPost({ request, env, params }) {
  const id = intParam(params.id);
  const body = await readJson(request);
  if (!['new', 'done'].includes(body.status)) throw new HttpError(400, 'bad_status', 'Unknown status');
  const res = await env.DB.prepare('UPDATE leads SET status = ? WHERE id = ?').bind(body.status, id).run();
  if (!res.meta.changes) throw new HttpError(404, 'not_found', 'Lead not found');
  return json({ ok: true });
}
