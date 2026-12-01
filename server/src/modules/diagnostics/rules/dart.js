'use strict';

// Dart/Flutter-specific static-text rules. Submitted Dart is never executed.
function textOf(input = {}) {
  return [input.errorMessage, input.stackTrace, input.code].filter((v) => typeof v === 'string').join('\n');
}
function rule(id, category, severity, pattern, explanation, suggestedFix, correctiveExample = null) {
  return { id, category, severity, match: (input) => pattern.test(textOf(input)), explanation, suggestedFix, correctiveExample };
}
module.exports = [
  rule('DART_NULL_CHECK_OPERATOR', 'NullSafetyError', 'error', /Null check operator used on a null value/i, 'The null-assertion operator was used when the value was null.', 'Prefer null-aware access, provide a fallback, or validate the value before asserting non-null.'),
  rule('DART_TYPE_MISMATCH', 'TypeError', 'error', /is not a subtype of type|type .* is not a subtype/i, 'A value does not satisfy the type expected by the receiving expression.', 'Check the declared and runtime types, then convert or validate the value explicitly.'),
  rule('DART_LATE_INITIALIZATION', 'LateInitializationError', 'error', /LateInitializationError/i, 'A late variable was read before it had been initialized.', 'Initialize the variable before reading it or use a nullable/default-initialized field.'),
  rule('DART_NO_SUCH_METHOD', 'NoSuchMethodError', 'error', /NoSuchMethodError/i, 'A method or property was accessed on an object that does not support it.', 'Verify the object type, nullability, and member name before calling it.'),
  rule('DART_FUTURE_ERROR', 'AsyncError', 'error', /Unhandled Exception:.*Future|Future.*completed with an error/i, 'An asynchronous Future completed with an error that may not be handled.', 'Await the Future in try/catch or attach an error handler at the call site.'),
  rule('DART_RANGE_ERROR', 'RangeError', 'error', /RangeError/i, 'An index or numeric value is outside the permitted range.', 'Validate the value against the collection length or API range before use.'),
  rule('DART_STATE_ERROR', 'StateError', 'error', /StateError/i, 'An operation was attempted while an object was in an invalid state.', 'Check the object lifecycle and state preconditions before performing the operation.'),
  rule('DART_FORMAT_EXCEPTION', 'FormatException', 'error', /FormatException/i, 'A string or input value could not be parsed in the expected format.', 'Validate the input format and handle parsing failures explicitly.'),
  rule('DART_MISSING_PLUGIN', 'MissingPluginException', 'error', /MissingPluginException/i, 'Flutter could not find a registered implementation for a platform plugin call.', 'Verify plugin installation, platform registration, and a full app restart after adding plugins.'),
  rule('DART_SETSTATE_AFTER_DISPOSE', 'LifecycleError', 'warning', /setState\(\) called after dispose\(\)/i, 'A widget attempted to update state after it had been disposed.', 'Cancel asynchronous work in dispose() or check mounted before calling setState().'),
  rule('DART_ASYNC_GAP', 'AsyncMisuse', 'warning', /use_build_context_synchronously/i, 'A BuildContext may be used after an asynchronous gap without checking widget validity.', 'Check context.mounted (or State.mounted) after await before using the context.'),
];
