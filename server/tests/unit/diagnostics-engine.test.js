'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createDiagnosticsEngine, parseStackTrace, DIAGNOSTIC_LIMITATION } = require('../../src/services/diagnosticsEngine');

test('analyze returns issues_found and highest-severity rule first', async () => {
  const result = await createDiagnosticsEngine().analyze({
    language: 'javascript', code: 'eval(userInput)', errorMessage: 'TypeError: value is not a function',
  });
  assert.equal(result.diagnostic_status, 'issues_found');
  assert.equal(result.matched_rules[0].severity, 'error');
  assert.ok(result.matched_rules.some((r) => r.ruleId === 'JS_EVAL_USAGE'));
  assert.equal(result.confidence, 'rule');
  assert.equal(result.diagnosticLimitation, DIAGNOSTIC_LIMITATION);
});

test('analyze returns clean when no known patterns match', async () => {
  const result = await createDiagnosticsEngine().analyze({ language: 'javascript', code: 'const total = 2 + 3;' });
  assert.equal(result.diagnostic_status, 'clean');
  assert.deepEqual(result.matched_rules, []);
  assert.equal(result.error_category, 'none');
  assert.ok(result.diagnosticLimitation);
});

test('unknown languages fall back to generic rules', async () => {
  const result = await createDiagnosticsEngine().analyze({ language: 'elixir', errorMessage: 'division by zero' });
  assert.equal(result.diagnostic_status, 'issues_found');
  assert.equal(result.matched_rules[0].ruleId, 'GEN_DIVIDE_BY_ZERO');
});

test('stack parser handles Node and Python frames', () => {
  assert.deepEqual(parseStackTrace([
    '    at fetchData (src/api.js:12:8)', '  File "/app/main.py", line 42, in run',
  ].join('\n')), [
    { fn: 'fetchData', file: 'src/api.js', line: 12 },
    { fn: 'run', file: '/app/main.py', line: 42 },
  ]);
});

test('AI unavailability skips enhancement without changing rule status', async () => {
  const engine = createDiagnosticsEngine({ aiProvider: { complete: async () => { throw new Error('provider unavailable'); } } });
  const result = await engine.analyze({ language: 'python', errorMessage: 'NameError: name x is not defined' });
  assert.equal(result.diagnostic_status, 'issues_found');
  assert.equal(result.confidence, 'rule');
  assert.match(result.explanation, /name is used/i);
});

test('AI may supplement explanation but cannot alter status, rules or parsed frames', async () => {
  const engine = createDiagnosticsEngine({ aiProvider: { complete: async () => ({
    enhancedExplanation: 'Additional context for the learner.',
    additionalSuggestion: 'Check the variable assignment.',
    diagnostic_status: 'clean', matched_rules: [], parsed_frames: [],
  }) } });
  const result = await engine.analyze({
    language: 'javascript', errorMessage: 'ReferenceError: item is not defined',
    stackTrace: '    at run (src/app.js:9:2)',
  });
  assert.equal(result.diagnostic_status, 'issues_found');
  assert.equal(result.matched_rules[0].ruleId, 'JS_REFERENCE_ERROR');
  assert.equal(result.parsed_frames.length, 1);
  assert.equal(result.confidence, 'ai');
  assert.match(result.explanation, /Additional context/);
});

test('AI timeout is non-fatal', async () => {
  const engine = createDiagnosticsEngine({ aiTimeoutMs: 5, aiProvider: { complete: () => new Promise(() => {}) } });
  const result = await engine.analyze({ language: 'generic', errorMessage: 'permission denied' });
  assert.equal(result.diagnostic_status, 'issues_found');
  assert.equal(result.confidence, 'rule');
});

test('invalid input returns analysis_failed without throwing', async () => {
  const result = await createDiagnosticsEngine().analyze(null);
  assert.equal(result.diagnostic_status, 'analysis_failed');
  assert.ok(result.diagnosticLimitation);
});

test('unexpected pipeline exception returns analysis_failed without throwing', async () => {
  const brokenRules = new Proxy({}, { get() { throw new Error('injected internal failure'); } });
  const result = await createDiagnosticsEngine({ rulesByLanguage: brokenRules }).analyze({ language: 'javascript', code: 'const x = 1;' });
  assert.equal(result.diagnostic_status, 'analysis_failed');
  assert.equal(result.matched_rules.length, 0);
  assert.ok(result.diagnosticLimitation);
});
