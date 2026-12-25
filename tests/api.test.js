import { test } from 'node:test';
import assert from 'node:assert';
import copilot from '../api/copilot.js';
const call = async req => { const res = { code: 200, status(c) { this.code = c; return this; }, json(b) { this.body = b; } };
  await copilot({ headers: {}, ...req }, res); return res; };
test('rejects GET', async () => assert.equal((await call({ method: 'GET' })).code, 405));
test('rejects unknown provider', async () => assert.equal((await call({ method: 'POST', body: { provider: 'x' } })).code, 400));
test('works without a key', async () => { delete process.env.GROQ_API_KEY;
  assert.equal((await call({ method: 'POST', body: { provider: 'groq' } })).body.action, 'none'); });
test('combined mode survives one failing provider', async () => {
  Object.assign(process.env, { GROQ_API_KEY: 'a', GEMINI_API_KEY: 'b' }); delete process.env.ANTHROPIC_API_KEY;
  const real = global.fetch;
  global.fetch = async url => url.includes('groq') ? { ok: false, status: 401 }
    : { ok: true, json: async () => ({ choices: [{ message: { content: '{"advice":"Brake now","action":"none"}' } }] }) };
  const r = await call({ method: 'POST', body: { provider: 'all' } }); global.fetch = real;
  assert.equal(r.body.source, 'gemini'); assert.equal(r.body.providers[0].note, 'key rejected');
});
