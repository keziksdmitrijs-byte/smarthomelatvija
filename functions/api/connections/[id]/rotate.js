import { json, intParam } from '../../../../src/lib/http.js';
import { requireClient } from '../../../../src/lib/auth.js';
import { getOwnConnection, rotateToken } from '../../../../src/lib/connections.js';

// "Atjaunot atslēgu": new token, and existing connections made with the old one are dropped.
export async function onRequestPost(context) {
  const user = await requireClient(context);
  const conn = await getOwnConnection(context.env, user, intParam(context.params.id));
  const token = await rotateToken(context.env, conn, { actor: 'client', disconnect: true });
  return json({ token });
}
