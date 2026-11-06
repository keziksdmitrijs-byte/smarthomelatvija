// Requests the public address and explains the answer.
export async function probeHostname(hostname) {
  try {
    const res = await fetch(`https://${hostname}/`, {
      redirect: 'manual',
      signal: AbortSignal.timeout(8000),
      headers: { 'user-agent': 'SmartHomeLatvija-check/1.0' },
    });
    let body = '';
    try {
      body = (await res.text()).slice(0, 4000);
    } catch {
      /* ignore */
    }
    return interpretProbe(res.status, body);
  } catch (err) {
    return { httpStatus: 0, result: 'unreachable' };
  }
}

export function interpretProbe(status, body = '') {
  let result = 'unknown';
  if (status >= 200 && status < 400) result = 'ok';
  else if (status === 400) result = 'trusted_proxy';
  else if (status === 502 || status === 504) result = 'bad_origin';
  else if (status === 530 || /error code:?\s*1033/i.test(body)) result = 'tunnel_offline';
  else if (status === 401 || status === 403) result = 'ok';
  return { httpStatus: status, result };
}
