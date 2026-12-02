'use strict';

process.env.NODE_ENV = 'test';
process.env.SUPABASE_URL = 'https://test.supabase.co';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-role-key-for-unit-test';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createReviewService } = require('../../src/modules/reviews/service');

const userId = 'user-a';
const reviewId = '550e8400-e29b-41d4-a716-446655440000';

function row(overrides = {}) {
  return {
    id: reviewId, user_id: userId, language: 'javascript', source_code: 'console.log(1);',
    readability_notes: [], detected_patterns: [], maintainability_notes: [], security_warnings: [],
    improvement_suggestions: [], confidence: 'rule', created_at: '2026-12-02T00:00:00.000Z',
    ...overrides,
  };
}

test('create persists a rule-based review when AI is unavailable', async () => {
  let inserted;
  const client = {
    from(table) {
      assert.equal(table, 'code_reviews');
      return {
        insert(payload) {
          inserted = payload;
          return { select: () => ({ single: async () => ({ data: row(payload), error: null }) }) };
        },
      };
    },
  };
  const service = createReviewService({ client, provider: { complete: async () => { throw new Error('disabled'); } } });
  const result = await service.create(userId, { language: 'JavaScript', sourceCode: 'eval(input);' });
  assert.equal(result.confidence, 'rule');
  assert.equal(inserted.user_id, userId);
  assert.equal(inserted.language, 'javascript');
  assert.equal(inserted.security_warnings.length, 1);
});

test('getById rejects access to another user review', async () => {
  const client = {
    from(table) {
      assert.equal(table, 'code_reviews');
      return {
        select() { return this; },
        eq() { return this; },
        maybeSingle: async () => ({ data: row({ user_id: 'user-b' }), error: null }),
      };
    },
  };
  const service = createReviewService({ client, provider: { complete: async () => { throw new Error('disabled'); } } });
  await assert.rejects(service.getById(userId, reviewId), (error) => error.statusCode === 403);
});
