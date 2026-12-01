'use strict';

// Generic static-text patterns shared by all supported languages.
// Rules inspect text only; submitted source is never parsed or executed.
function textOf(input = {}) {
  return [input.errorMessage, input.stackTrace, input.code].filter((v) => typeof v === 'string').join('\n');
}
function rule(id, category, severity, pattern, explanation, suggestedFix, correctiveExample = null) {
  return { id, category, severity, match: (input) => pattern.test(textOf(input)), explanation, suggestedFix, correctiveExample };
}
module.exports = [
  rule('GEN_NULL_REFERENCE', 'NullReference', 'error', /(?:cannot read propert(?:y|ies) of null|null reference|null pointer|null object|object reference not set)/i, 'A value expected to contain an object is null, so the code cannot access its members.', 'Check the value before accessing its properties, and trace where it should be initialized.', 'if (value !== null && value !== undefined) { console.log(value.name); }'),
  rule('GEN_UNDEFINED_VARIABLE', 'UndefinedVariable', 'error', /(?:is not defined|undefined variable|unknown identifier|undeclared identifier)/i, 'The code refers to a name that is not available in the current scope.', 'Check spelling, declaration order, and whether the name is in scope.'),
  rule('GEN_SYNTAX_ERROR', 'SyntaxError', 'error', /(?:syntaxerror|syntax error|unexpected token|unexpected end of input|invalid syntax)/i, 'The source or reported error contains a syntax problem that prevents normal parsing.', 'Inspect the indicated line and nearby delimiters, quotes, commas, and operators.'),
  rule('GEN_TYPE_MISMATCH', 'TypeMismatch', 'error', /(?:typeerror|type mismatch|cannot convert .* to|is not assignable to|expected .* but got)/i, 'An operation received a value whose type does not match what it expects.', 'Verify the value type at the boundary and convert or validate it before use.'),
  rule('GEN_INDEX_OUT_OF_RANGE', 'IndexOutOfRange', 'error', /(?:index out of range|out of bounds|rangeerror: invalid array length|list index out of range)/i, 'An index or position is outside the valid range of the collection.', 'Check collection length and validate the index before accessing an element.'),
  rule('GEN_DIVIDE_BY_ZERO', 'ArithmeticError', 'error', /(?:division by zero|divide by zero|zero division error)/i, 'A division operation uses zero as its divisor.', 'Validate the divisor before dividing and define the expected zero-input behavior.'),
  rule('GEN_IMPORT_NOT_FOUND', 'ImportError', 'error', /(?:module not found|cannot find module|no module named|importerror)/i, 'A requested module or package could not be resolved.', 'Check the package name, installation, import path, and runtime environment.'),
  rule('GEN_PERMISSION_DENIED', 'PermissionError', 'warning', /(?:permission denied|access is denied|eacces|eperm|not authorized)/i, 'The operation appears to lack the required permission.', 'Check the resource permissions and use the least-privileged access needed.'),
  rule('GEN_TIMEOUT', 'TimeoutError', 'warning', /(?:timed? ?out|timeout exceeded|deadline exceeded|request timeout)/i, 'An operation did not complete within its allowed time.', 'Check for blocked work, slow dependencies, missing cancellation, or an unsuitable timeout.'),
  rule('GEN_RECURSION_LIMIT', 'RecursionError', 'error', /(?:maximum call stack size exceeded|maximum recursion depth exceeded|stack overflow)/i, 'Recursive calls appear to have exceeded the available call stack.', 'Verify that each recursive path reaches a base case and that input size is bounded.'),
];
