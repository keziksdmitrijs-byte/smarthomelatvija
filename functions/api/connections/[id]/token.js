import { json, intParam } from '../../../../src/lib/http.js';
import { requireClient } from '../../../../src/lib/auth.js';
import { getOwnConnection } from '../../../../src/lib/connections.js';
import { cloudflare } from '../../../../src/lib/cloudflare.js';

// The token is never stored in our database — it is read from Cloudflare on request.
export async function onRequestGet(context) {
  const user = await requireClient(context);
  const conn = await getOwnConnection(context.env, user, intParam(context.params.id));
  const token = await cloudflare(context.env).getToken(conn.tunnel_id);
  return json({ token });
}
