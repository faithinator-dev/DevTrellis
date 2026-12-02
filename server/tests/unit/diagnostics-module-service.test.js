'use strict';

process.env.NODE_ENV = 'test';
process.env.SUPABASE_URL = 'https://test.supabase.co';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-role-key-for-unit-test';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createDiagnosticsService } = require('../../src/modules/diagnostics/service');

const userId = 'user-authenticated';
const diagnosticId = '550e8400-e29b-41d4-a716-446655440000';

function makeRow(overrides = {}) {
  return {
    id: diagnosticId,
    diagnostic_status: 'issues_found',
    language: 'javascript',
    error_category: 'reference_error',
    severity: 'error',
    explanation: 'A variable is not defined.',
    suggested_fix: 'Declare the variable before use.',
    corrective_example: null,
    matched_rules: [{ ruleId: 'JS_REFERENCE_ERROR' }],
    parsed_frames: [],
    confidence: 'rule',
    created_at: '2026-12-02T08:00:00.000Z',
    ...overrides,
  };
}

function makeClient({ insertError = null, historyRows = [], historyError = null, count = historyRows.length } = {}) {
  const calls = [];
  const client = {
    calls,
    from(table) {
      assert.equal(table, 'diagnostics');
      const query = {
        operation: null,
        payload: null,
        filters: [],
        insert(payload) {
          this.operation = 'insert';
          this.payload = payload;
          calls.push({ operation: 'insert', payload });
          return this;
        },
        select(columns, options) {
          this.columns = columns;
          this.options = options;
          return this;
        },
        eq(column, value) {
          this.filters.push([column, value]);
          return this;
        },
        order(column, options) {
          this.ordering = [column, options];
          return this;
        },
        range(from, to) {
          this.rangeValues = [from, to];
          calls.push({ operation: 'history', filters: this.filters, range: this.rangeValues });
          return this;
        },
        async single() {
          return { data: insertError ? null : makeRow({ ...this.payload, diagnostic_status: this.payload?.diagnostic_status }), error: insertError };
        },
        then(resolve, reject) {
          return Promise.resolve({ data: historyRows, error: historyError, count })
            .then(resolve, reject);
        },
      };
      return query;
    },
  };
  return client;
}

test('analyze persists the engine result under the authenticated user and updates skill progress', async () => {
  const client = makeClient();
  const skillCalls = [];
  const engine = {
    async analyze(input) {
      assert.deepEqual(input, {
        language: 'javascript',
        code: 'const x = missing;',
        errorMessage: '',
        stackTrace: '',
      });
      return {
        diagnostic_status: 'issues_found',
        error_category: 'reference_error',
        severity: 'error',
        explanation: 'A variable is not defined.',
        suggested_fix: 'Declare it.',
        matched_rules: [{ ruleId: 'JS_REFERENCE_ERROR' }],
        parsed_frames: [],
        confidence: 'rule',
      };
    },
  };
  const skills = {
    resultScore: (status) => status === 'clean' ? 1 : status === 'issues_found' ? 0 : 0.5,
    async updateScore(...args) {
      skillCalls.push(args);
      return { skillName: 'javascript', estimatedProgress: 0.4, sampleCount: 2 };
    },
  };
  const service = createDiagnosticsService({ client, engine, skills });
  const result = await service.analyze(userId, {
    language: ' JavaScript ',
    code: 'const x = missing;',
  });

  assert.equal(result.id, diagnosticId);
  assert.equal(result.diagnosticStatus, 'issues_found');
  assert.ok(result.diagnosticLimitation);
  assert.equal(result.skillUpdate.estimatedProgress, 0.4);
  assert.equal(client.calls[0].payload.user_id, userId);
  assert.equal(client.calls[0].payload.diagnostic_status, 'issues_found');
  assert.deepEqual(skillCalls, [[userId, 'javascript', 0]]);
});

test('analyze converts an unexpected engine exception into a persisted analysis_failed result', async () => {
  const client = makeClient();
  const service = createDiagnosticsService({
    client,
    engine: { analyze: async () => { throw new Error('internal details'); } },
    skills: { resultScore: () => 0.5, updateScore: async () => null },
  });

  const result = await service.analyze(userId, { language: 'python', errorMessage: 'SyntaxError' });
  assert.equal(result.diagnosticStatus, 'analysis_failed');
  assert.equal(client.calls[0].payload.diagnostic_status, 'analysis_failed');
  assert.equal(client.calls[0].payload.explanation, 'The diagnostic engine could not complete analysis.');
});

test('analyze fails safely when the diagnostic record cannot be persisted', async () => {
  const client = makeClient({ insertError: { message: 'database unavailable' } });
  const service = createDiagnosticsService({
    client,
    engine: { analyze: async () => ({ diagnostic_status: 'clean' }) },
    skills: {},
  });

  await assert.rejects(
    service.analyze(userId, { language: 'dart', code: 'final x = 1;' }),
    (error) => error.statusCode === 502 && error.name === 'DEPENDENCY_ERROR',
  );
});

test('history is paginated and always scoped to the authenticated user', async () => {
  const row = makeRow();
  const client = makeClient({ historyRows: [row], count: 21 });
  const service = createDiagnosticsService({ client, engine: {}, skills: {} });

  const result = await service.history(userId, {
    page: 2, limit: 10, language: 'JavaScript', diagnosticStatus: 'issues_found',
  });

  assert.equal(result.data.length, 1);
  assert.equal(result.data[0].diagnosticStatus, 'issues_found');
  assert.deepEqual(result.meta, { total: 21, page: 2, limit: 10, hasNext: true });
  assert.deepEqual(client.calls[0].filters, [
    ['user_id', userId],
    ['language', 'javascript'],
    ['diagnostic_status', 'issues_found'],
  ]);
  assert.deepEqual(client.calls[0].range, [10, 19]);
});

test('history returns an empty page when no diagnostics exist', async () => {
  const client = makeClient({ historyRows: [], count: 0 });
  const service = createDiagnosticsService({ client, engine: {}, skills: {} });
  const result = await service.history(userId, { page: 1, limit: 20 });
  assert.deepEqual(result.data, []);
  assert.equal(result.meta.hasNext, false);
});

test('history maps database errors to a safe dependency error', async () => {
  const client = makeClient({ historyError: { message: 'private database details' } });
  const service = createDiagnosticsService({ client, engine: {}, skills: {} });
  await assert.rejects(
    service.history(userId, { page: 1, limit: 20 }),
    (error) => error.statusCode === 502 && !error.message.includes('private database details'),
  );
});
