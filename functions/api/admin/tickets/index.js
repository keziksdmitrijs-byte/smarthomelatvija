import { json } from '../../../../src/lib/http.js';
import { ticketsWithMessages } from '../../../../src/lib/tickets.js';

export async function onRequestGet({ request, env }) {
  const status = new URL(request.url).searchParams.get('status');
  const tickets = status === 'open' || status === 'closed'
    ? await ticketsWithMessages(env, 't.status = ?', [status])
    : await ticketsWithMessages(env, '1 = 1', []);
  return json({ tickets });
}
