'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateStreak } = require('../../src/modules/analytics/service');
const { skillForCategory } = require('../../src/modules/analytics/categorySkillMap');

test('streak counts consecutive UTC dates including an active streak last seen yesterday', () => {
  const now = new Date('2026-12-02T09:00:00.000Z');
  assert.equal(calculateStreak([
    { created_at: '2026-12-01T23:00:00.000Z' },
    { created_at: '2026-11-30T10:00:00.000Z' },
    { created_at: '2026-11-29T08:00:00.000Z' },
  ], now), 3);
});

test('streak is zero when the most recent submission is older than yesterday', () => {
  assert.equal(calculateStreak([{ created_at: '2026-11-29T10:00:00.000Z' }], new Date('2026-12-02T09:00:00.000Z')), 0);
});

test('category-to-skill mapping falls back safely for unknown categories', () => {
  assert.equal(skillForCategory('syntax_error'), 'syntax');
  assert.equal(skillForCategory('new_category'), 'general debugging');
});
