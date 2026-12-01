'use strict';

process.env.NODE_ENV = 'test';
process.env.SUPABASE_URL = 'https://test.supabase.co';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-role-key-for-unit-test';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { z } = require('zod');
const validate = require('../../src/middleware/validate');

describe('validate middleware', () => {
  it('passes parsed body data to the next handler', () => {
    const middleware = validate(z.object({ name: z.string().trim() }));
    const req = { body: { name: '  Faith  ' } };
    let nextError;
    middleware(req, {}, (error) => { nextError = error; });
    assert.equal(nextError, undefined);
    assert.deepEqual(req.body, { name: 'Faith' });
  });

  it('returns a ValidationError with field details for invalid data', () => {
    const middleware = validate(z.object({ email: z.string().email() }));
    let nextError;
    middleware({ body: { email: 'not-an-email' } }, {}, (error) => { nextError = error; });
    assert.equal(nextError.name, 'ValidationError');
    assert.equal(nextError.statusCode, 400);
    assert.ok(nextError.details.some((item) => item.field === 'email'));
  });

  it('supports validating route params', () => {
    const middleware = validate(z.object({ id: z.string().uuid() }), 'params');
    const req = { params: { id: 'not-a-uuid' } };
    let nextError;
    middleware(req, {}, (error) => { nextError = error; });
    assert.equal(nextError.statusCode, 400);
  });

  it('stores parsed query data in validatedQuery for Express 5 compatibility', () => {
    const middleware = validate(z.object({ page: z.coerce.number().int().positive() }), 'query');
    const req = { query: { page: '2' } };
    let nextError;
    middleware(req, {}, (error) => { nextError = error; });
    assert.equal(nextError, undefined);
    assert.deepEqual(req.validatedQuery, { page: 2 });
  });
});
