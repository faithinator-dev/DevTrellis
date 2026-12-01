'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  createSubmissionSchema, listSubmissionsQuerySchema, submissionParamsSchema,
} = require('../../src/modules/challenges/submission-schema');

const id = '550e8400-e29b-41d4-a716-446655440000';

test('submission body accepts valid plain-text source and normalized language', () => {
  const parsed = createSubmissionSchema.safeParse({
    challengeId: id, sourceCode: 'const answer = 42;', language: ' JavaScript ',
  });
  assert.equal(parsed.success, true);
  assert.equal(parsed.data.language, 'JavaScript');
});

test('submission body rejects empty/oversized source and unknown ownership fields', () => {
  assert.equal(createSubmissionSchema.safeParse({ challengeId: id, sourceCode: '', language: 'js' }).success, false);
  assert.equal(createSubmissionSchema.safeParse({ challengeId: id, sourceCode: 'x'.repeat(50001), language: 'js' }).success, false);
  assert.equal(createSubmissionSchema.safeParse({ challengeId: id, sourceCode: 'x', language: 'js', userId: 'other' }).success, false);
});

test('submission list query validates filters and pagination defaults', () => {
  assert.deepEqual(listSubmissionsQuerySchema.parse({}), { page: 1, limit: 20 });
  assert.deepEqual(listSubmissionsQuerySchema.parse({ diagnosticStatus: 'clean', challengeStatus: 'completed', page: '2' }), {
    diagnosticStatus: 'clean', challengeStatus: 'completed', page: 2, limit: 20,
  });
  assert.equal(listSubmissionsQuerySchema.safeParse({ diagnosticStatus: 'passed' }).success, false);
  assert.equal(listSubmissionsQuerySchema.safeParse({ userId: 'other' }).success, false);
});

test('submission route id must be a UUID', () => {
  assert.equal(submissionParamsSchema.safeParse({ id }).success, true);
  assert.equal(submissionParamsSchema.safeParse({ id: 'not-a-uuid' }).success, false);
});
