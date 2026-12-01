'use strict';

process.env.NODE_ENV = 'test';
process.env.SUPABASE_URL = 'https://test.supabase.co';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-role-key-for-unit-test';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createSkillService, resultScore } = require('../../src/services/skillService');

function makeClient(existing = null) {
  const calls = [];
  const client = {
    from(table) {
      assert.equal(table, 'skill_records');
      const query = {
        select(columns) { calls.push(['select', columns]); return this; },
        eq(column, value) { calls.push(['eq', column, value]); return this; },
        maybeSingle: async () => ({ data: existing, error: null }),
        upsert(values, options) {
          calls.push(['upsert', values, options]);
          return {
            select: () => ({
              single: async () => ({ data: { skill_name: values.skill_name, proficiency_score: values.proficiency_score, sample_count: values.sample_count }, error: null }),
            }),
          };
        },
      };
      return query;
    },
  };
  return { client, calls };
}

test('diagnostic status maps to the documented score signals', () => {
  assert.equal(resultScore('clean'), 1);
  assert.equal(resultScore('issues_found'), 0);
  assert.equal(resultScore('analysis_failed'), 0.5);
});

test('first skill sample uses neutral baseline and EMA update', async () => {
  const { client, calls } = makeClient();
  const service = createSkillService(client);
  const result = await service.updateScore('user-1', 'JavaScript', 'clean');
  assert.equal(result.estimatedProgress, 0.6);
  assert.equal(result.sampleCount, 1);
  assert.equal(result.skillName, 'javascript');
  assert.equal(calls.find((call) => call[0] === 'upsert')[1].user_id, 'user-1');
});

test('analysis failure is neutral and does not penalize an existing baseline', async () => {
  const { client } = makeClient({ proficiency_score: 0.5, sample_count: 3 });
  const service = createSkillService(client);
  const result = await service.updateScore('user-1', 'dart', 'analysis_failed');
  assert.equal(result.estimatedProgress, 0.5);
  assert.equal(result.sampleCount, 4);
});

test('skill service accepts the numeric resultScore contract', async () => {
  const { client } = makeClient({ proficiency_score: 0.5, sample_count: 0 });
  const result = await createSkillService(client).updateScore('user-1', 'javascript', 1);
  assert.equal(result.estimatedProgress, 0.6);
});

test('existing score applies the 0.8/0.2 exponential moving average', async () => {
  const { client } = makeClient({ proficiency_score: 0.75, sample_count: 2 });
  const service = createSkillService(client);
  const result = await service.updateScore('user-1', 'python', 'issues_found');
  assert.equal(result.estimatedProgress, 0.6);
  assert.equal(result.sampleCount, 3);
});
