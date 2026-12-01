import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';

import handler from '../api/contact.js';

const ORIGIN = 'https://site.test';
const TOKEN = 'fake-token-for-tests';
const VALID = { name: 'Ada', email: 'ada@example.com', message: 'Hello' };
const realFetch = globalThis.fetch;
const realConsoleError = console.error;
let calls;

const mockSanity = (impl) => {
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    return impl();
  };
};

const call = async (overrides = {}) => {
  const res = {
    headers: {},
    setHeader(key, value) {
      this.headers[key] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.data = data;
      return this;
    },
    end() {
      return this;
    }
  };
  const req = { method: 'POST', headers: { origin: ORIGIN }, body: VALID };
  Object.defineProperties(req, Object.getOwnPropertyDescriptors(overrides));
  await handler(req, res);
  return res;
};

beforeEach(() => {
  calls = [];
  process.env.SANITY_PROJECT_ID = 'testproject';
  process.env.SANITY_WRITE_TOKEN = TOKEN;
  process.env.ALLOWED_ORIGINS = `${ORIGIN}, http://localhost:3000`;
  console.error = () => {};
  mockSanity(() => ({ ok: true, status: 200 }));
});

afterEach(() => {
  globalThis.fetch = realFetch;
  console.error = realConsoleError;
});

test('stores a valid message under a private id', async () => {
  const res = await call();
  assert.equal(res.statusCode, 201);
  assert.equal(res.headers['Access-Control-Allow-Origin'], ORIGIN);
  assert.equal(calls.length, 1);
  assert.equal(
    calls[0].url,
    'https://testproject.api.sanity.io/v2022-02-01/data/mutate/production'
  );
  assert.equal(calls[0].options.headers.Authorization, `Bearer ${TOKEN}`);
  assert.deepEqual(JSON.parse(calls[0].options.body), {
    mutations: [{ create: { _id: 'contact.', _type: 'contact', ...VALID } }]
  });
});

test('ignores extra fields, including _id and _type', async () => {
  await call({ body: { ...VALID, _id: 'works', _type: 'works', extra: 1 } });
  assert.deepEqual(JSON.parse(calls[0].options.body).mutations[0].create, {
    _id: 'contact.',
    _type: 'contact',
    ...VALID
  });
});

test('rejects unknown and missing origins', async () => {
  for (const headers of [{ origin: 'https://evil.test' }, {}]) {
    const res = await call({ headers });
    assert.equal(res.statusCode, 403);
    assert.equal(res.headers['Access-Control-Allow-Origin'], undefined);
  }
  assert.equal(calls.length, 0);
});

test('answers preflight and rejects other methods', async () => {
  assert.equal((await call({ method: 'OPTIONS' })).statusCode, 204);
  assert.equal((await call({ method: 'GET' })).statusCode, 405);
  assert.equal(calls.length, 0);
});

test('rejects invalid input', async () => {
  const bodies = [
    undefined,
    'text',
    [],
    { ...VALID, name: '   ' },
    { ...VALID, email: 'not-an-email' },
    { ...VALID, message: { $ne: '' } },
    { ...VALID, name: 'a'.repeat(101) },
    { ...VALID, message: 'a'.repeat(5001) }
  ];
  for (const body of bodies) {
    assert.equal((await call({ body })).statusCode, 400);
  }
  assert.equal(calls.length, 0);
});

test('treats malformed JSON as a bad request', async () => {
  const res = await call({
    get body() {
      throw new Error('Invalid JSON');
    }
  });
  assert.equal(res.statusCode, 400);
});

test('fails safely without configuration', async () => {
  delete process.env.SANITY_WRITE_TOKEN;
  assert.equal((await call()).statusCode, 500);
  assert.equal(calls.length, 0);
});

test('reports Sanity failures without leaking details', async () => {
  const failures = [
    () => ({ ok: false, status: 401 }),
    () => {
      throw new Error(`network ${TOKEN}`);
    }
  ];
  for (const failure of failures) {
    mockSanity(failure);
    const res = await call();
    assert.equal(res.statusCode, 502);
    assert.ok(!JSON.stringify(res.data).includes(TOKEN));
  }
});
