'use strict';

process.env.NODE_ENV = 'test';
process.env.SUPABASE_URL = 'https://test.supabase.co';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-role-key-for-unit-test';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  listLearningPathsQuerySchema,
  learningPathParamsSchema,
} = require('../../src/modules/learning/schema');

test('learning path query applies safe pagination defaults', () => {
  const parsed = listLearningPathsQuerySchema.safeParse({});
  assert.equal(parsed.success, true);
  assert.deepEqual(parsed.data, { page: 1, limit: 20 });
});

test('learning path query coerces pagination and accepts supported filters', () => {
  const parsed = listLearningPathsQuerySchema.safeParse({
    page: '2',
    limit: '50',
    technology: ' javascript ',
    difficulty: 'beginner',
  });
  assert.equal(parsed.success, true);
  assert.deepEqual(parsed.data, {
    page: 2,
    limit: 50,
    technology: 'javascript',
    difficulty: 'beginner',
  });
});

test('learning path query rejects unsafe pagination and unknown filters', () => {
  assert.equal(listLearningPathsQuerySchema.safeParse({ page: '0' }).success, false);
  assert.equal(listLearningPathsQuerySchema.safeParse({ limit: '101' }).success, false);
  assert.equal(listLearningPathsQuerySchema.safeParse({ difficulty: 'expert' }).success, false);
  assert.equal(listLearningPathsQuerySchema.safeParse({ admin: 'true' }).success, false);
});

test('learning path route accepts seeded PostgreSQL UUIDs and rejects malformed IDs', () => {
  assert.equal(learningPathParamsSchema.safeParse({ id: 'not-a-uuid' }).success, false);
  assert.equal(learningPathParamsSchema.safeParse({ id: '550e8400-e29b-41d4-a716-446655440000' }).success, true);
  assert.equal(learningPathParamsSchema.safeParse({ id: 'a1b2c3d4-0001-0001-0001-000000000001' }).success, true);
});
