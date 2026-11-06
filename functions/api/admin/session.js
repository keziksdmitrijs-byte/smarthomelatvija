import { json, isTrue } from '../../../src/lib/http.js';

export function onRequestGet({ data, env }) {
  return json({
    signedIn: !!(data.admin && data.admin.role === 'admin'),
    demo: isTrue(env.DEMO_MODE),
    baseDomain: env.BASE_DOMAIN || '',
    defaultService: env.DEFAULT_SERVICE || 'http://homeassistant.local:8123',
  });
}
