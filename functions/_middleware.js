// The admin panel is protected by Cloudflare Access only on the main domain (BASE_DOMAIN).
// On any other host (www, *.pages.dev, preview deployments) send /admin to the main domain
// and refuse /api/admin, so Access cannot be bypassed through another address.
export async function onRequest(context) {
  const { request, env } = context;
  const base = env.BASE_DOMAIN;
  const url = new URL(request.url);
  const isAdminPage = url.pathname === '/admin' || url.pathname.startsWith('/admin/');
  const isAdminApi = url.pathname === '/api/admin' || url.pathname.startsWith('/api/admin/');

  if (base && url.hostname !== base && env.DEMO_MODE !== 'true' && !['localhost', '127.0.0.1'].includes(url.hostname)) {
    if (isAdminPage) {
      return Response.redirect(`https://${base}${url.pathname}${url.search}`, 302);
    }
    if (isAdminApi) {
      return new Response(JSON.stringify({ error: 'admin_host', message: `Use https://${base}/admin/` }), {
        status: 403,
        headers: { 'content-type': 'application/json; charset=utf-8' },
      });
    }
  }
  return context.next();
}
