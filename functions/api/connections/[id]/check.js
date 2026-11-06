import { json, intParam } from '../../../../src/lib/http.js';
import { requireClient } from '../../../../src/lib/auth.js';
import { getOwnConnection, diagnose } from '../../../../src/lib/connections.js';
import { rateLimit } from '../../../../src/lib/ratelimit.js';

export async function onRequestPost(context) {
  const user = await requireClient(context);
  const conn = await getOwnConnection(context.env, user, intParam(context.params.id));
  await rateLimit(context.env, `check:${conn.id}`, 30, 600);
  return json(await diagnose(context.env, conn));
}
