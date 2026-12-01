'use strict';

process.env.NODE_ENV = 'test';
process.env.SUPABASE_URL = 'https://test.supabase.co';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-role-key-for-unit-test';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

function makeReq(authorization) {
  return {
    headers: authorization ? { authorization } : {},
    get(name) { return this.headers[name.toLowerCase()]; },
  };
}

function makeRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
}

describe('auth middleware', () => {
  const { createAuthMiddleware } = require('../../src/middleware/auth');

  it('passes a valid token and attaches the verified Supabase user', async () => {
    let receivedToken;
    const user = { id: 'user-123', email: 'dev@example.com' };
    const middleware = createAuthMiddleware({
      auth: { async getUser(token) { receivedToken = token; return { data: { user }, error: null }; } },
    });
    const req = makeReq('Bearer valid-token');
    const res = makeRes();
    let nextCalled = false;

    await middleware(req, res, () => { nextCalled = true; });

    assert.equal(receivedToken, 'valid-token');
    assert.equal(req.user, user);
    assert.equal(nextCalled, true);
    assert.equal(res.statusCode, 200);
  });

  it('returns 401 when the Bearer token is missing', async () => {
    const middleware = createAuthMiddleware({ auth: { async getUser() { throw new Error('must not call'); } } });
    const res = makeRes();
    let nextCalled = false;

    await middleware(makeReq(undefined), res, () => { nextCalled = true; });

    assert.equal(res.statusCode, 401);
    assert.equal(res.body.error.code, 'UNAUTHORIZED');
    assert.equal(nextCalled, false);
  });

  it('returns 401 when Supabase rejects an expired token', async () => {
    const middleware = createAuthMiddleware({
      auth: { async getUser() { return { data: { user: null }, error: new Error('expired') }; } },
    });
    const res = makeRes();

    await middleware(makeReq('Bearer expired-token'), res, () => assert.fail('next must not run'));

    assert.equal(res.statusCode, 401);
    assert.equal(res.body.error.code, 'UNAUTHORIZED');
  });

  it('fails closed when Supabase verification throws', async () => {
    const middleware = createAuthMiddleware({ auth: { async getUser() { throw new Error('network error'); } } });
    const res = makeRes();

    await middleware(makeReq('Bearer token'), res, () => assert.fail('next must not run'));

    assert.equal(res.statusCode, 401);
    assert.equal(res.body.error.code, 'UNAUTHORIZED');
    assert.equal(JSON.stringify(res.body).includes('network error'), false);
  });

  it('rejects malformed authorization schemes', async () => {
    const middleware = createAuthMiddleware({ auth: { async getUser() { assert.fail('must not call'); } } });
    const res = makeRes();

    await middleware(makeReq('Basic abc'), res, () => assert.fail('next must not run'));

    assert.equal(res.statusCode, 401);
  });
});
