import { HttpError, json, readJson, intParam } from '../../../../../src/lib/http.js';
import {
  getConnection, rotateToken, disconnectAll, revokeConnection, diagnose,
} from '../../../../../src/lib/connections.js';

// POST {action: "rotate" | "disconnect" | "revoke" | "check", disconnect?: boolean}
export async function onRequestPost({ request, env, params }) {
  const conn = await getConnection(env, intParam(params.id));
  const body = await readJson(request);
  if (conn.state !== 'active') throw new HttpError(409, 'revoked', 'Connection is revoked');
  switch (body.action) {
    case 'rotate':
      return json({ token: await rotateToken(env, conn, { actor: 'admin', disconnect: !!body.disconnect }) });
    case 'disconnect':
      await disconnectAll(env, conn, 'admin');
      return json({ ok: true });
    case 'revoke':
      await revokeConnection(env, conn, 'admin');
      return json({ ok: true });
    case 'check':
      return json(await diagnose(env, conn));
    default:
      throw new HttpError(400, 'bad_action', 'Unknown action');
  }
}
