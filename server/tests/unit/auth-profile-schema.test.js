'use strict';

process.env.NODE_ENV = 'test';
process.env.SUPABASE_URL = 'https://test.supabase.co';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-role-key';

const test = require('node:test');
const assert = require('node:assert/strict');
const { registerSchema, loginSchema, updateProfileSchema } = require('../../src/modules/auth/schema');

test('registration normalizes email and requires an eight-character password', () => {
  const parsed = registerSchema.safeParse({ email: '  DEV@Example.com ', password: 'password123' });
  assert.equal(parsed.success, true);
  assert.equal(parsed.data.email, 'dev@example.com');
  assert.equal(registerSchema.safeParse({ email: 'bad', password: 'short' }).success, false);
});

test('login rejects missing credentials and rejects unknown fields', () => {
  assert.equal(loginSchema.safeParse({ email: 'dev@example.com', password: 'x' }).success, true);
  assert.equal(loginSchema.safeParse({ email: 'dev@example.com' }).success, false);
  assert.equal(loginSchema.safeParse({ email: 'dev@example.com', password: 'x', role: 'admin' }).success, false);
});

test('profile updates validate fields and require at least one change', () => {
  assert.equal(updateProfileSchema.safeParse({}).success, false);
  assert.equal(updateProfileSchema.safeParse({ username: 'valid_user' }).success, true);
  assert.equal(updateProfileSchema.safeParse({ username: 'no spaces' }).success, false);
  assert.equal(updateProfileSchema.safeParse({ skillLevel: 'expert' }).success, false);
  assert.equal(updateProfileSchema.safeParse({ avatarUrl: null }).success, true);
  assert.equal(updateProfileSchema.safeParse({ isAdmin: true }).success, false);
});
