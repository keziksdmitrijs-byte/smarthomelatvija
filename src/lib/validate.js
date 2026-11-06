import { HttpError } from './http.js';

// Sub-domains that clients may not take.
const RESERVED = new Set([
  'www', 'admin', 'api', 'portal', 'app', 'mail', 'email', 'smtp', 'imap', 'pop', 'pop3', 'ftp', 'sftp',
  'ns', 'ns1', 'ns2', 'dns', 'mx', 'webmail', 'autodiscover', 'autoconfig', 'cpanel', 'dev', 'test',
  'staging', 'stage', 'beta', 'demo', 'cdn', 'static', 'assets', 'img', 'media', 'files', 'status',
  'help', 'support', 'blog', 'shop', 'docs', 'login', 'auth', 'account', 'dashboard', 'secure',
  'vpn', 'remote', 'cloudflare', 'homeassistant', 'ha', 'calculator', 'faq',
]);

const NAME_RE = /^[a-z0-9](?:[a-z0-9-]{1,28})[a-z0-9]$/;

export function normalizeName(raw) {
  return String(raw || '').trim().toLowerCase();
}

// Returns null when valid, otherwise an error code the UI can translate.
export function nameProblem(name) {
  if (!NAME_RE.test(name)) return 'name_format';
  if (name.includes('--')) return 'name_format';
  if (RESERVED.has(name)) return 'name_reserved';
  return null;
}

export function validateService(raw, fallback) {
  const value = String(raw || '').trim() || fallback;
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new HttpError(400, 'service_format', 'Local address must look like http://homeassistant.local:8123');
  }
  if (!['http:', 'https:'].includes(url.protocol) || !url.hostname || url.username || url.password) {
    throw new HttpError(400, 'service_format', 'Local address must look like http://homeassistant.local:8123');
  }
  return `${url.protocol}//${url.host}`;
}

export function validateEmail(raw) {
  const email = String(raw || '').trim().toLowerCase();
  if (email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpError(400, 'email_format', 'Invalid e-mail');
  }
  return email;
}

export function validatePassword(raw) {
  const password = String(raw || '');
  if (password.length < 10 || password.length > 200) {
    throw new HttpError(400, 'password_short', 'Password must be at least 10 characters');
  }
  return password;
}

export function validateLang(raw) {
  return ['lv', 'ru', 'en'].includes(raw) ? raw : 'lv';
}
