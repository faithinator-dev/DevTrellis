'use strict';

process.env.NODE_ENV = 'test';
process.env.SUPABASE_URL = 'https://test.supabase.co';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-role-key-for-unit-test';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createAnalyticsService } = require('../../src/modules/analytics/service');

function makeClient() {
  const responses = {
    progress: { data: [
      { challenge_id: 'c1', completion_status: 'completed' },
      { challenge_id: 'c2', completion_status: 'needs_improvement' },
    ], error: null },
    submissions: { data: [{ created_at: '2026-12-02T08:00:00.000Z' }], count: 7, error: null },
    skill_records: { data: [{ skill_name: 'javascript', proficiency_score: '0.65', sample_count: 4 }], error: null },
    diagnostics: { data: [{ error_category: 'reference_error' }, { error_category: 'reference_error' }], error: null },
  };
  return {
    from(table) {
      const query = {
        select() { return this; },
        eq() { return this; },
        order() { return this; },
        limit() { return this; },
        then(resolve, reject) { return Promise.resolve(responses[table]).then(resolve, reject); },
      };
      return query;
    },
  };
}

test('overview returns completed count, exact submission count, estimated skills and recommendations', async () => {
  const service = createAnalyticsService({ client: makeClient(), clock: () => new Date('2026-12-02T12:00:00.000Z') });
  const result = await service.overview('user-a');
  assert.equal(result.totalCompletedChallenges, 1);
  assert.equal(result.totalSubmissions, 7);
  assert.equal(result.streak, 1);
  assert.equal(result.skillProgress[0].estimatedProgress, 0.65);
  assert.match(result.skillProgress[0].label, /Estimated progress/);
  assert.equal(result.topErrorCategories[0].category, 'reference_error');
  assert.match(result.recommendation, /variables and scope/);
});
