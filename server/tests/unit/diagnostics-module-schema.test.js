'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  analyzeDiagnosticSchema,
  diagnosticHistoryQuerySchema,
} = require('../../src/modules/diagnostics/schema');

test('diagnostic analysis accepts code and normalizes whitespace in language', () => {
  const parsed = analyzeDiagnosticSchema.parse({ language: ' JavaScript ', code: 'const x = 1;' });
  assert.equal(parsed.language, 'JavaScript');
  assert.equal(parsed.code, 'const x = 1;');
  assert.equal(parsed.errorMessage, '');
});

test('diagnostic analysis accepts an error message without source code', () => {
  const parsed = analyzeDiagnosticSchema.parse({ language: 'python', errorMessage: 'NameError: x is not defined' });
  assert.equal(parsed.errorMessage, 'NameError: x is not defined');
});

test('diagnostic analysis rejects empty input and unknown fields', () => {
  assert.equal(analyzeDiagnosticSchema.safeParse({ language: 'javascript' }).success, false);
  assert.equal(analyzeDiagnosticSchema.safeParse({ language: 'javascript', code: 'x', userId: 'attacker' }).success, false);
});

test('diagnostic analysis enforces source and error size limits', () => {
  assert.equal(analyzeDiagnosticSchema.safeParse({ language: 'js', code: 'x'.repeat(50001) }).success, false);
  assert.equal(analyzeDiagnosticSchema.safeParse({ language: 'js', errorMessage: 'x'.repeat(10001) }).success, false);
});

test('history query applies pagination defaults and accepts filters', () => {
  const parsed = diagnosticHistoryQuerySchema.parse({ page: '2', limit: '10', language: 'python', diagnosticStatus: 'clean' });
  assert.deepEqual(parsed, { page: 2, limit: 10, language: 'python', diagnosticStatus: 'clean' });
  assert.deepEqual(diagnosticHistoryQuerySchema.parse({}), { page: 1, limit: 20 });
});

test('history query rejects invalid pagination and diagnostic status', () => {
  assert.equal(diagnosticHistoryQuerySchema.safeParse({ page: '0' }).success, false);
  assert.equal(diagnosticHistoryQuerySchema.safeParse({ limit: '101' }).success, false);
  assert.equal(diagnosticHistoryQuerySchema.safeParse({ diagnosticStatus: 'passed' }).success, false);
});
