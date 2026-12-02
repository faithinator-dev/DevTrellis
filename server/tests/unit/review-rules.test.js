'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { analyzeSource, buildReview } = require('../../src/modules/reviews/rules');

test('review rules detect common maintainability and security concerns', () => {
  const findings = analyzeSource("console.log('debug');\neval(userInput);\nconst api_key = 'abcdefghijk';");
  assert.ok(findings.some((item) => item.ruleId === 'MAINT_CONSOLE_LOG'));
  assert.ok(findings.some((item) => item.ruleId === 'SEC_EVAL'));
  assert.ok(findings.some((item) => item.ruleId === 'SEC_SECRET_LITERAL'));
});

test('review output groups findings into the documented response sections', () => {
  const result = buildReview('element.innerHTML = input;\n// TODO: sanitize');
  assert.equal(result.securityWarnings.length, 1);
  assert.equal(result.detectedPatterns.length, 1);
  assert.equal(result.maintainabilityNotes.length, 1);
  assert.ok(result.improvementSuggestions.length >= 2);
});
