'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const ruleSets = {
  generic: require('../../src/modules/diagnostics/rules/generic'),
  javascript: require('../../src/modules/diagnostics/rules/javascript'),
  python: require('../../src/modules/diagnostics/rules/python'),
  dart: require('../../src/modules/diagnostics/rules/dart'),
};

test('each language rule set exports the required number of well-formed rules', () => {
  assert.ok(ruleSets.generic.length >= 10);
  assert.ok(ruleSets.javascript.length >= 15);
  assert.ok(ruleSets.python.length >= 10);
  assert.ok(ruleSets.dart.length >= 10);
  for (const rules of Object.values(ruleSets)) {
    const ids = new Set();
    for (const item of rules) {
      assert.equal(typeof item.id, 'string');
      assert.equal(ids.has(item.id), false, 'duplicate rule id: ' + item.id);
      ids.add(item.id);
      assert.equal(typeof item.category, 'string');
      assert.ok(['critical', 'error', 'warning', 'info'].includes(item.severity));
      assert.equal(typeof item.match, 'function');
      assert.equal(typeof item.explanation, 'string');
      assert.equal(typeof item.suggestedFix, 'string');
    }
  }
});

test('representative generic and language-specific rules match error text', () => {
  assert.equal(ruleSets.generic.find((r) => r.id === 'GEN_NULL_REFERENCE').match({ errorMessage: 'Null reference exception' }), true);
  assert.equal(ruleSets.javascript.find((r) => r.id === 'JS_REFERENCE_ERROR').match({ errorMessage: 'ReferenceError: userName is not defined' }), true);
  assert.equal(ruleSets.python.find((r) => r.id === 'PY_INDENTATION_ERROR').match({ errorMessage: 'IndentationError: unexpected indent' }), true);
  assert.equal(ruleSets.dart.find((r) => r.id === 'DART_NULL_CHECK_OPERATOR').match({ errorMessage: 'Null check operator used on a null value' }), true);
});

test('rule matchers are deterministic and do not mutate input', () => {
  const input = Object.freeze({ language: 'javascript', code: 'const value = 1;', errorMessage: '' });
  for (const rules of Object.values(ruleSets)) {
    for (const item of rules) assert.equal(item.match(input), item.match(input));
  }
});
