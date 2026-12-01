'use strict';

process.env.NODE_ENV = 'test';
process.env.SUPABASE_URL = 'https://test.supabase.co';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-role-key-for-unit-test';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createChallengesService } = require('../../src/modules/challenges/service');

const challenge = {
  id: 'challenge-1',
  learning_path_id: 'path-1',
  title: 'Variables and Scope',
  description: 'Understand variable scope.',
  difficulty: 'beginner',
  technology: 'javascript',
  requirements: [{ text: 'Declare variables.' }],
  example_inputs: [{ label: 'Input', value: 'let x = 5;' }],
  expected_outputs: [{ label: 'Expected', value: '5' }],
  hints: [{ text: 'Think about block scope.' }],
  order_index: 1,
};

function makeClient({ challenges = [challenge], progress = [], challengeError = null, progressError = null } = {}) {
  const calls = [];
  const client = {
    from(table) {
      const query = {
        table,
        filters: [],
        select(columns, options) { this.columns = columns; this.selectOptions = options; return this; },
        eq(column, value) { this.filters.push([column, value]); return this; },
        in(column, values) { this.filters.push([column, values]); return this; },
        order(column, options) { this.orderBy = [column, options]; return this; },
        range(from, to) { this.rangeBy = [from, to]; return this; },
        async maybeSingle() {
          calls.push({ table, query: this });
          return { data: challenges[0] || null, error: challengeError };
        },
        then(resolve, reject) {
          calls.push({ table, query: this });
          const allRows = table === 'challenges' ? challenges : progress;
          const error = table === 'challenges' ? challengeError : progressError;
          const data = table === 'challenges' && this.rangeBy
            ? allRows.slice(this.rangeBy[0], this.rangeBy[1] + 1)
            : allRows;
          return Promise.resolve({ data, error, count: allRows.length }).then(resolve, reject);
        },
      };
      return query;
    },
  };
  return { client, calls };
}

test('listChallenges returns published challenge summaries and the user progress state', async () => {
  const { client, calls } = makeClient({
    progress: [{ challenge_id: 'challenge-1', completion_status: 'completed' }],
  });
  const service = createChallengesService(client);
  const result = await service.listChallenges('user-1', { page: 1, limit: 20 });

  assert.equal(result.data.length, 1);
  assert.equal(result.data[0].learningPathId, 'path-1');
  assert.equal(result.data[0].completionStatus, 'completed');
  assert.deepEqual(result.meta, { total: 1, page: 1, limit: 20, hasNext: false });

  const progressCall = calls.find((call) => call.table === 'progress');
  assert.ok(progressCall.query.filters.some(([column, value]) => column === 'user_id' && value === 'user-1'));
  assert.ok(progressCall.query.filters.some(([column]) => column === 'challenge_id'));
});

test('listChallenges defaults completion status when no progress row exists', async () => {
  const { client } = makeClient({ progress: [] });
  const service = createChallengesService(client);
  const result = await service.listChallenges('user-1', { page: 1, limit: 10 });

  assert.equal(result.data[0].completionStatus, 'needs_improvement');
});

test('listChallenges applies filters, pagination and hasNext metadata', async () => {
  const { client, calls } = makeClient({ challenges: [challenge, { ...challenge, id: 'challenge-2' }] });
  const service = createChallengesService(client);
  const result = await service.listChallenges('user-1', {
    page: 2, limit: 1, learningPathId: 'path-1', difficulty: 'beginner', technology: 'javascript',
  });

  const query = calls.find((call) => call.table === 'challenges').query;
  assert.deepEqual(query.rangeBy, [1, 1]);
  assert.ok(query.filters.some(([key, value]) => key === 'learning_path_id' && value === 'path-1'));
  assert.ok(query.filters.some(([key, value]) => key === 'difficulty' && value === 'beginner'));
  assert.ok(query.filters.some(([key, value]) => key === 'technology' && value === 'javascript'));
  assert.equal(result.data.length, 1);
  assert.equal(result.meta.total, 2);
  assert.equal(result.meta.hasNext, false);
});

test('listChallenges reports a next page when additional rows remain', async () => {
  const { client } = makeClient({ challenges: [challenge, { ...challenge, id: 'challenge-2' }] });
  const service = createChallengesService(client);
  const result = await service.listChallenges('user-1', { page: 1, limit: 1 });

  assert.equal(result.data.length, 1);
  assert.equal(result.meta.hasNext, true);
});

test('getChallenge returns full challenge content and completion status', async () => {
  const { client, calls } = makeClient({
    progress: [{ challenge_id: 'challenge-1', completion_status: 'completed' }],
  });
  const service = createChallengesService(client);
  const result = await service.getChallenge('user-1', 'challenge-1');

  assert.deepEqual(result.requirements, challenge.requirements);
  assert.deepEqual(result.exampleInputs, challenge.example_inputs);
  assert.deepEqual(result.expectedOutputs, challenge.expected_outputs);
  assert.deepEqual(result.hints, challenge.hints);
  assert.equal(result.completionStatus, 'completed');
  assert.ok(calls.find((call) => call.table === 'challenges').query.filters
    .some(([column, value]) => column === 'is_published' && value === true));
});

test('getChallenge returns 404 when challenge is not found', async () => {
  const { client } = makeClient({ challenges: [] });
  const service = createChallengesService(client);
  await assert.rejects(service.getChallenge('user-1', 'missing'),
    (error) => error.statusCode === 404);
});

test('progress database errors fail safely instead of returning incomplete status', async () => {
  const { client } = makeClient({ progressError: { message: 'database unavailable' } });
  const service = createChallengesService(client);
  await assert.rejects(service.listChallenges('user-1', { page: 1, limit: 20 }),
    (error) => error.statusCode === 502);
});
