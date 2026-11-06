import { HttpError, json, readJson } from '../../../../src/lib/http.js';
import { createConnection, connectionView } from '../../../../src/lib/connections.js';

// The installer creates a connection for a client (e.g. on site, during installation).
export async function onRequestPost({ request, env }) {
  const body = await readJson(request);
  const user = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(Number(body.clientId) || 0).first();
  if (!user) throw new HttpError(404, 'not_found', 'Client not found');
  const { connection, token } = await createConnection(env, {
    user,
    name: body.name,
    service: body.service,
    actor: 'admin',
  });
  return json({ connection: connectionView(connection), token }, 201);
}
