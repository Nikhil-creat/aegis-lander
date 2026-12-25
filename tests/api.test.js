import { test } from 'node:test';
import assert from 'node:assert';
import copilot from '../api/copilot.js';
const call = async req => { const res = { code: 200, status(c) { this.code = c; return this; }, json(b) { this.body = b; } };
  await copilot({ headers: {}, ...req }, res); return res; };
test('rejects GET', async () => assert.equal((await call({ method: 'GET' })).code, 405));
test('rejects unknown provider', async () => assert.equal((await call({ method: 'POST', body: { provider: 'x' } })).code, 400));
test('works without a key', async () => { delete process.env.GROQ_API_KEY;
  assert.equal((await call({ method: 'POST', body: { provider: 'groq' } })).body.action, 'none'); });
