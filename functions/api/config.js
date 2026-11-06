import { json, isTrue } from '../../src/lib/http.js';

// Public settings the portal needs before sign-in.
export function onRequestGet({ env }) {
  return json({
    baseDomain: env.BASE_DOMAIN || '',
    defaultService: env.DEFAULT_SERVICE || 'http://homeassistant.local:8123',
    demo: isTrue(env.DEMO_MODE),
    allowSignup: isTrue(env.ALLOW_SIGNUP),
    maxConnections: Number(env.MAX_CONNECTIONS_PER_CLIENT || 3),
  });
}
