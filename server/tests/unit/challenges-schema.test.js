'use strict';

process.env.NODE_ENV = 'test';
process.env.SUPABASE_URL = 'https://test.supabase.co';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-role-key-for-unit-test';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  listChallengesQuerySchema,
  challengeParamsSchema,
} = require('../../src/modules/challenges/schema');

test('challenge query defaults pagination', () => {
  const result = listChallengesQuerySchema.safeParse({});
  assert.equal(result.success, true);
  assert.deepEqual(result.data, { page: 1, limit: 20 });
});

test('challenge query accepts all documented filters', () => {
  const result = listChallengesQuerySchema.safeParse({
    learningPathId: '550e8400-e29b-41d4-a716-446655440000',
    difficulty: 'intermediate',
    technology: ' JavaScript ',
    page: '2',
    limit: '30',
  });
  assert.equal(result.success, true);
  assert.deepEqual(result.data, {
    learningPathId: '550e8400-e29b-41d4-a716-446655440000',
    difficulty: 'intermediate',
    technology: 'JavaScript',
    page: 2,
    limit: 30,
  });
});

test('challenge query accepts seeded PostgreSQL learning path identifiers', () => {
  const result = listChallengesQuerySchema.safeParse({
    learningPathId: 'a1b2c3d4-0001-0001-0001-000000000001',
  });
  assert.equal(result.success, true);
  assert.equal(result.data.learningPathId, 'a1b2c3d4-0001-0001-0001-000000000001');
});

test('challenge query rejects invalid filters, pagination and unknown fields', () => {
  assert.equal(listChallengesQuerySchema.safeParse({ difficulty: 'expert' }).success, false);
  assert.equal(listChallengesQuerySchema.safeParse({ page: '0' }).success, false);
  assert.equal(listChallengesQuerySchema.safeParse({ limit: '101' }).success, false);
  assert.equal(listChallengesQuerySchema.safeParse({ userId: 'other-user' }).success, false);
});

test('challenge id parameter accepts PostgreSQL UUID-shaped seeded identifiers', () => {
  assert.equal(challengeParamsSchema.safeParse({ id: 'invalid' }).success, false);
  assert.equal(challengeParamsSchema.safeParse({ id: '550e8400-e29b-41d4-a716-446655440000' }).success, true);
  assert.equal(challengeParamsSchema.safeParse({ id: 'c0000001-0001-0001-0001-000000000001' }).success, true);
});
