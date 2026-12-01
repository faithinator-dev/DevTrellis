'use strict';

// Python-specific static-text rules. Submitted Python is never executed.
function textOf(input = {}) {
  return [input.errorMessage, input.stackTrace, input.code].filter((v) => typeof v === 'string').join('\n');
}
function rule(id, category, severity, pattern, explanation, suggestedFix, correctiveExample = null) {
  return { id, category, severity, match: (input) => pattern.test(textOf(input)), explanation, suggestedFix, correctiveExample };
}
module.exports = [
  rule('PY_INDENTATION_ERROR', 'IndentationError', 'error', /IndentationError|unexpected indent|unindent does not match/i, 'Python indentation is inconsistent with the block structure.', 'Use consistent indentation (commonly four spaces) and align statements within each block.'),
  rule('PY_ATTRIBUTE_ERROR', 'AttributeError', 'error', /AttributeError:/i, 'An object does not provide the attribute or method being accessed.', 'Inspect the object type and available attributes; check for None and spelling mistakes.'),
  rule('PY_IMPORT_ERROR', 'ImportError', 'error', /ImportError:/i, 'Python could not import the requested name or module.', 'Verify the module path, exported name, package installation, and active environment.'),
  rule('PY_MODULE_NOT_FOUND', 'ModuleNotFoundError', 'error', /ModuleNotFoundError:/i, 'The requested Python module could not be found in the active environment.', 'Install the dependency in the active environment and verify the import name.'),
  rule('PY_NAME_ERROR', 'NameError', 'error', /NameError:/i, 'A name is used before it has been defined in the current scope.', 'Check spelling, assignment order, and whether the name is available in this scope.'),
  rule('PY_TYPE_ERROR', 'TypeError', 'error', /TypeError:/i, 'An operation or function received a value of an unsupported type.', 'Check argument types and convert or validate values before the operation.'),
  rule('PY_KEY_ERROR', 'KeyError', 'error', /KeyError:/i, 'A dictionary lookup requested a key that is not present.', 'Check key existence or use dict.get() when a missing key is an expected case.', 'value = mapping.get("key", default_value)'),
  rule('PY_INDEX_ERROR', 'IndexError', 'error', /IndexError:/i, 'A sequence index is outside the available positions.', 'Check the sequence length and validate indexes before access.'),
  rule('PY_ZERO_DIVISION', 'ZeroDivisionError', 'error', /ZeroDivisionError:/i, 'A numeric operation attempted to divide by zero.', 'Check the denominator and define a safe behavior when it is zero.'),
  rule('PY_SYNTAX_ERROR', 'SyntaxError', 'error', /SyntaxError:/i, 'Python could not parse the source because its syntax is invalid.', 'Inspect the reported line and nearby quotes, colons, brackets, and indentation.'),
  rule('PY_AWAIT_OUTSIDE_ASYNC', 'SyntaxError', 'error', /'await' outside function|await outside async/i, 'The await expression is outside an async function.', 'Place await inside an async def function and run it through an async event loop.'),
];
