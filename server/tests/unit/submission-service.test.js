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

test('createSubmission persists the engine diagnostic status in the diagnostics history row', async () => {
  const diagnosticWrites = [];
  let submissionWriteCount = 0;
  let skillUpdateCalls = 0;

  function builder(table) {
    return {
      table,
      operation: null,
      payload: null,
      insert(payload) { this.operation = 'insert'; this.payload = payload; return this; },
      update(payload) { this.operation = 'update'; this.payload = payload; return this; },
      upsert(payload) { this.operation = 'upsert'; this.payload = payload; return this; },
      select() { return this; },
      eq() { return this; },
      async maybeSingle() {
        return { data: { id: 'challenge-1', title: 'Test challenge', technology: 'javascript', is_published: true }, error: null };
      },
      async single() {
        if (table === 'submissions' && this.operation === 'insert') {
          submissionWriteCount += 1;
          return {
            data: {
              id: submissionId, user_id: userId, challenge_id: 'challenge-1',
              source_code: 'const value = missing;', language: 'javascript',
              diagnostic_status: 'analysis_failed', challenge_status: 'needs_improvement',
              created_at: '2026-12-02T08:00:00.000Z',
            },
            error: null,
          };
        }
        if (table === 'submissions' && this.operation === 'update') {
          return {
            data: {
              id: submissionId, user_id: userId, challenge_id: 'challenge-1',
              language: 'javascript', diagnostic_status: this.payload.diagnostic_status,
              challenge_status: 'needs_improvement', created_at: '2026-12-02T08:00:00.000Z',
            },
            error: null,
          };
        }
        if (table === 'diagnostics' && this.operation === 'insert') {
          diagnosticWrites.push(this.payload);
          return {
            data: {
              id: 'diagnostic-1', ...this.payload,
              created_at: '2026-12-02T08:00:01.000Z',
            },
            error: null,
          };
        }
        throw new Error('Unexpected single() query');
      },
      then(resolve, reject) {
        return Promise.resolve({ data: null, error: null }).then(resolve, reject);
      },
    };
  }

  const client = { from: (table) => builder(table) };
  const service = createSubmissionService({
    client,
    engine: {
      analyze: async () => ({
        diagnostic_status: 'issues_found',
        error_category: 'reference_error',
        severity: 'error',
        explanation: 'A referenced variable is missing.',
        suggested_fix: 'Declare the variable.',
        matched_rules: [],
        parsed_frames: [],
        confidence: 'rule',
      }),
    },
    skills: {
      resultScore: () => 0,
      updateScore: async () => { skillUpdateCalls += 1; return null; },
    },
  });

  const result = await service.createSubmission(userId, {
    challengeId: 'challenge-1',
    sourceCode: 'const value = missing;',
    language: 'javascript',
  });

  assert.equal(submissionWriteCount, 1);
  assert.equal(diagnosticWrites.length, 1);
  assert.equal(diagnosticWrites[0].diagnostic_status, 'issues_found');
  assert.equal(result.diagnostic.diagnosticStatus, 'issues_found');
  assert.equal(skillUpdateCalls, 0, 'diagnostic submissions must not change skill proficiency');
  assert.equal(Object.hasOwn(result, 'skillUpdate'), false);
});
