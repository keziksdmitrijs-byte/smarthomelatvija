import { HttpError, json, intParam } from '../../../../../src/lib/http.js';
import { getConnection, logEvent } from '../../../../../src/lib/connections.js';
import { cloudflare } from '../../../../../src/lib/cloudflare.js';

export async function onRequestGet({ env, params }) {
  const conn = await getConnection(env, intParam(params.id));
  if (conn.state !== 'active') throw new HttpError(409, 'revoked', 'Connection is revoked');
  const token = await cloudflare(env).getToken(conn.tunnel_id);
  await logEvent(env, { connectionId: conn.id, userId: conn.user_id, actor: 'admin', type: 'token_viewed' });
  return json({ token });
}
