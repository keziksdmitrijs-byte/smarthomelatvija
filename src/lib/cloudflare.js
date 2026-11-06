// Cloudflare API client: tunnels (cfd_tunnel) and DNS records.
// API token permissions needed: Account → Cloudflare Tunnel → Edit, Zone → DNS → Edit.

import { HttpError, isTrue } from './http.js';
import { b64, randomBytes } from './crypto.js';
import { demoCloudflare } from './cloudflare-demo.js';
import { probeHostname } from './probe.js';

const API = 'https://api.cloudflare.com/client/v4';

export function cloudflare(env) {
  if (isTrue(env.DEMO_MODE)) return demoCloudflare(env);
  for (const key of ['CF_API_TOKEN', 'CF_ACCOUNT_ID', 'CF_ZONE_ID']) {
    if (!env[key]) throw new HttpError(500, 'config', `${key} is not configured`);
  }
  const acc = `/accounts/${env.CF_ACCOUNT_ID}/cfd_tunnel`;
  const zone = `/zones/${env.CF_ZONE_ID}/dns_records`;

  async function call(method, path, body) {
    const res = await fetch(API + path, {
      method,
      headers: {
        authorization: `Bearer ${env.CF_API_TOKEN}`,
        'content-type': 'application/json',
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    let data = null;
    try {
      data = await res.json();
    } catch {
      /* non-JSON answer */
    }
    if (!res.ok || !data || data.success === false) {
      const errors = (data && data.errors) || [];
      const message = errors.map((e) => `${e.code}: ${e.message}`).join('; ') || `HTTP ${res.status}`;
      throw new HttpError(502, 'cloudflare', `Cloudflare API: ${message}`, {
        cfCodes: errors.map((e) => e.code),
      });
    }
    return data;
  }

  return {
    demo: false,

    async createTunnel(name) {
      const { result } = await call('POST', acc, { name, config_src: 'cloudflare' });
      return { id: result.id, token: result.token || null };
    },

    async putConfig(tunnelId, hostname, service) {
      await call('PUT', `${acc}/${tunnelId}/configurations`, {
        config: {
          ingress: [
            { hostname, service, originRequest: {} },
            { service: 'http_status:404' },
          ],
        },
      });
    },

    async getConfig(tunnelId) {
      const { result } = await call('GET', `${acc}/${tunnelId}/configurations`);
      return result && result.config ? result.config : null;
    },

    async getToken(tunnelId) {
      const { result } = await call('GET', `${acc}/${tunnelId}/token`);
      return result;
    },

    async getTunnel(tunnelId) {
      const { result } = await call('GET', `${acc}/${tunnelId}`);
      return result;
    },

    async listTunnels() {
      const all = [];
      for (let page = 1; page <= 20; page++) {
        const data = await call('GET', `${acc}?is_deleted=false&per_page=100&page=${page}`);
        all.push(...(data.result || []));
        const info = data.result_info || {};
        if (!info.total_pages || page >= info.total_pages) break;
      }
      return all;
    },

    async getConnections(tunnelId) {
      const { result } = await call('GET', `${acc}/${tunnelId}/connections`);
      return result || [];
    },

    // Rotating the secret invalidates the old token for NEW connections.
    async rotateSecret(tunnelId) {
      await call('PATCH', `${acc}/${tunnelId}`, { tunnel_secret: b64(randomBytes(32)) });
    },

    async deleteConnections(tunnelId) {
      await call('DELETE', `${acc}/${tunnelId}/connections`);
    },

    async deleteTunnel(tunnelId) {
      await call('DELETE', `${acc}/${tunnelId}`);
    },

    async createDns(hostname, tunnelId, comment) {
      const { result } = await call('POST', zone, {
        type: 'CNAME',
        name: hostname,
        content: `${tunnelId}.cfargotunnel.com`,
        proxied: true,
        comment: String(comment || '').slice(0, 100),
      });
      return result;
    },

    async findDns(hostname) {
      const { result } = await call('GET', `${zone}?name=${encodeURIComponent(hostname)}`);
      return (result && result[0]) || null;
    },

    async deleteDns(recordId) {
      await call('DELETE', `${zone}/${recordId}`);
    },

    async dnsCount() {
      const data = await call('GET', `${zone}?per_page=1`);
      return (data.result_info && data.result_info.total_count) || 0;
    },

    async probe(hostname) {
      return probeHostname(hostname);
    },
  };
}
