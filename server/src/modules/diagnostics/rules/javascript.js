'use strict';

// JavaScript-specific static-text rules. No rule evaluates submitted code.
function textOf(input = {}) {
  return [input.errorMessage, input.stackTrace, input.code].filter((v) => typeof v === 'string').join('\n');
}
function rule(id, category, severity, pattern, explanation, suggestedFix, correctiveExample = null) {
  return { id, category, severity, match: (input) => pattern.test(textOf(input)), explanation, suggestedFix, correctiveExample };
}
module.exports = [
  rule('JS_NOT_A_FUNCTION', 'TypeError', 'error', /(?:is not a function|not callable)/i, 'A value is being called as a function, but its current value is not callable.', 'Inspect the value before calling it and verify the import, assignment, and method name.', 'if (typeof handler === "function") handler();'),
  rule('JS_NULL_PROPERTY_ACCESS', 'TypeError', 'error', /(?:cannot read propert(?:y|ies) of null|null is not an object)/i, 'The code attempts to read a property from null.', 'Guard the value or provide a safe default before reading its properties.'),
  rule('JS_UNDEFINED_PROPERTY_ACCESS', 'TypeError', 'error', /(?:cannot read propert(?:y|ies) of undefined|undefined is not an object)/i, 'The code attempts to read a property from undefined.', 'Trace where the value is assigned and validate it before property access.'),
  rule('JS_REFERENCE_ERROR', 'ReferenceError', 'error', /(?:ReferenceError:.*is not defined|is not defined)/i, 'A JavaScript identifier is referenced outside its declared scope or before it exists.', 'Declare the identifier in the correct scope and check spelling and import names.'),
  rule('JS_CONST_REASSIGNMENT', 'TypeError', 'error', /(?:assignment to constant variable|invalid assignment to const)/i, 'A binding declared with const is being reassigned.', 'Use let if reassignment is intended, or keep the const binding and mutate an appropriate object property.'),
  rule('JS_JSON_PARSE', 'SyntaxError', 'error', /(?:Unexpected token .* in JSON|JSON\.parse|Unexpected end of JSON input)/i, 'JSON parsing failed because the supplied text is not valid JSON.', 'Validate the response body and handle parse failures before using the parsed value.'),
  rule('JS_UNHANDLED_PROMISE', 'UnhandledPromiseRejection', 'warning', /(?:unhandled promise rejection|unhandledrejection)/i, 'A Promise rejection appears not to have an error handler.', 'Await the Promise inside try/catch or attach a rejection handler.'),
  rule('JS_AWAIT_OUTSIDE_ASYNC', 'SyntaxError', 'error', /(?:await is only valid in async functions|await.*outside.*async)/i, 'The await expression appears outside an async function or supported module context.', 'Move the await into an async function or use a supported top-level-await module.'),
  rule('JS_MISSING_AWAIT', 'AsyncMisuse', 'warning', /(?:promise.*not awaited|forgot to await|returns a promise.*without await)/i, 'An asynchronous operation may be continuing before its result is available.', 'Await the Promise or explicitly return it so the caller can coordinate completion.'),
  rule('JS_EVAL_USAGE', 'SecurityPattern', 'warning', /\beval\s*\(/, 'The source text contains eval(), which executes dynamically constructed JavaScript.', 'Prefer explicit functions or a safe data parser; do not evaluate untrusted input.'),
  rule('JS_LOOSE_EQUALITY', 'EqualityPattern', 'info', /(^|[^=!])==(?!=)|(^|[^!])!=(?!=)/m, 'The source text appears to use loose equality, which performs type coercion.', 'Use strict equality (=== or !==) unless coercion is deliberate and documented.'),
  rule('JS_MAP_UNDEFINED', 'TypeError', 'error', /(?:\.map is not a function|Cannot read properties of undefined \(reading 'map'\))/i, 'The value used with Array.map may not be an array.', 'Validate the value as an array or default it to an empty array before mapping.', 'const items = Array.isArray(value) ? value : []; items.map(renderItem);'),
  rule('JS_SPREAD_NON_ITERABLE', 'TypeError', 'error', /(?:is not iterable|spread.*not iterable|cannot spread)/i, 'An iterable operation received a value that cannot be iterated.', 'Check that the value is an array, string, or another valid iterable before spreading.'),
  rule('JS_CIRCULAR_JSON', 'TypeError', 'error', /(?:Converting circular structure to JSON|circular.*JSON)/i, 'JSON serialization encountered a circular object reference.', 'Remove or transform circular references before serializing the object.'),
  rule('JS_SETSTATE_AFTER_UNMOUNT', 'LifecycleError', 'warning', /(?:state update on an unmounted component|cannot update.*unmounted)/i, 'A UI state update appears to occur after the component has unmounted.', 'Cancel pending work or guard state updates during component cleanup.'),
  rule('JS_FETCH_NETWORK', 'NetworkError', 'warning', /(?:Failed to fetch|NetworkError when attempting to fetch|fetch failed)/i, 'A fetch request failed before a usable response was received.', 'Check network connectivity, CORS configuration, URL validity, and request cancellation.'),
];
