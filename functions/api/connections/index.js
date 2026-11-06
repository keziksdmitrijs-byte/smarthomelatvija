import { json, readJson } from '../../../src/lib/http.js';
import { requireClient } from '../../../src/lib/auth.js';
import { createConnection, connectionView, liveStatus, recentEvents } from '../../../src/lib/connections.js';
import { cloudflare } from '../../../src/lib/cloudflare.js';

export async function onRequestGet(context) {
  const user = await requireClient(context);
  const { env } = context;
  const { results } = await env.DB.prepare(
    "SELECT * FROM connections WHERE user_id = ? AND state = 'active' ORDER BY created_at",
  ).bind(user.id).all();
  const cf = cloudflare(env);
  const items = await Promise.all(
    results.map(async (conn) => {
      const live = await liveStatus(env, conn, cf);
      return { ...connectionView(conn, live), events: await recentEvents(env, conn.id) };
    }),
  );
  return json({ connections: items });
}

export async function onRequestPost(context) {
  const user = await requireClient(context);
  const body = await readJson(context.request);
  const { connection, token } = await createConnection(context.env, {
    user,
    name: body.name,
    service: body.service,
    actor: 'client',
  });
  return json({ connection: connectionView(connection), token }, 201);
}
