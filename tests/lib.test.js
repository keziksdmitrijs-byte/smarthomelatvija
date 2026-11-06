import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nameProblem, normalizeName, validateService } from '../src/lib/validate.js';
import { interpretProbe } from '../src/lib/probe.js';
import { hashPassword, verifyPassword, secretsEqual } from '../src/lib/crypto.js';
import { mapStatus } from '../src/lib/connections.js';

test('address names', () => {
  assert.equal(nameProblem('majas-nams'), null);
  assert.equal(nameProblem('abc'), null);
  assert.equal(nameProblem('ab'), 'name_format');
  assert.equal(nameProblem('-abc'), 'name_format');
  assert.equal(nameProblem('abc-'), 'name_format');
  assert.equal(nameProblem('a--b'), 'name_format');
  assert.equal(nameProblem('Māja'), 'name_format');
  assert.equal(nameProblem('a'.repeat(31)), 'name_format');
  assert.equal(nameProblem('www'), 'name_reserved');
  assert.equal(normalizeName('  Majas-Nams '), 'majas-nams');
});

test('local Home Assistant address', () => {
  assert.equal(validateService('', 'http://homeassistant.local:8123'), 'http://homeassistant.local:8123');
  assert.equal(validateService('http://192.168.1.10:8123/lovelace'), 'http://192.168.1.10:8123');
  assert.throws(() => validateService('ftp://x'));
  assert.throws(() => validateService('http://user:pass@host'));
  assert.throws(() => validateService('not a url'));
});

test('address check explains HTTP answers', () => {
  assert.equal(interpretProbe(200).result, 'ok');
  assert.equal(interpretProbe(302).result, 'ok');
  assert.equal(interpretProbe(400).result, 'trusted_proxy');
  assert.equal(interpretProbe(502).result, 'bad_origin');
  assert.equal(interpretProbe(530, 'error code: 1033').result, 'tunnel_offline');
});

test('tunnel status mapping', () => {
  assert.equal(mapStatus('healthy'), 'online');
  assert.equal(mapStatus('degraded'), 'degraded');
  assert.equal(mapStatus('down'), 'offline');
  assert.equal(mapStatus('inactive'), 'pending');
  assert.equal(mapStatus('weird'), 'unknown');
});

test('passwords', async () => {
  const hash = await hashPassword('correct horse battery');
  assert.ok(hash.startsWith('pbkdf2$100000$'));
  assert.equal(await verifyPassword('correct horse battery', hash), true);
  assert.equal(await verifyPassword('wrong', hash), false);
  assert.equal(await secretsEqual('a', 'a'), true);
  assert.equal(await secretsEqual('a', 'b'), false);
});
