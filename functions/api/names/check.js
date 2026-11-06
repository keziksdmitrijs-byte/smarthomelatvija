import { json } from '../../../src/lib/http.js';
import { requireClient } from '../../../src/lib/auth.js';
import { checkName } from '../../../src/lib/connections.js';

// Is <name>.BASE_DOMAIN free? Only for signed-in clients, so it cannot be used to scan the zone.
export async function onRequestGet(context) {
  await requireClient(context);
  const name = new URL(context.request.url).searchParams.get('name') || '';
  const result = await checkName(context.env, name);
  return json(result);
}
