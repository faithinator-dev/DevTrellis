'use strict';

process.env.NODE_ENV = 'test';
process.env.SUPABASE_URL = 'https://test.supabase.co';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-role-key-for-unit-test';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createSubmissionService } = require('../../src/modules/challenges/submission-service');

const submissionId = '550e8400-e29b-41d4-a716-446655440000';
const userId = 'user-owner';

function makeOwnershipClient(row) {
  return {
    from(table) {
      assert.equal(table, 'submissions');
      return {
        select() { return this; },
        eq() { return this; },
        maybeSingle: async () => ({ data: row, error: null }),
      };
    },
  };
}

test('getSubmission rejects access by a different authenticated user with 403', async () => {
  const client = makeOwnershipClient({
    id: submissionId, user_id: 'another-user', challenge_id: 'challenge-1',
    source_code: 'secret source', language: 'javascript',
    diagnostic_status: 'clean', challenge_status: 'needs_improvement',
    created_at: '2026-12-01T00:00:00.000Z', challenge: { title: 'Private challenge' },
    diagnostic: [],
  });
  const service = createSubmissionService({ client, engine: { analyze: async () => ({}) }, skills: {} });
  await assert.rejects(
    service.getSubmission(userId, submissionId),
    (error) => error.statusCode === 403 && error.name === 'ForbiddenError',
  );
});

test('getSubmission returns 404 when the submission does not exist', async () => {
  const service = createSubmissionService({
    client: makeOwnershipClient(null), engine: { analyze: async () => ({}) }, skills: {},
  });
  await assert.rejects(service.getSubmission(userId, submissionId), (error) => error.statusCode === 404);
});
