'use strict';

const CATEGORY_SKILL_MAP = Object.freeze({
  syntax_error: 'syntax',
  reference_error: 'variables and scope',
  type_error: 'types and data structures',
  null_reference: 'null safety',
  async_error: 'asynchronous programming',
  import_error: 'modules and dependencies',
  logic_error: 'problem solving',
  security: 'secure coding',
  maintainability: 'code maintainability',
  readability: 'code readability',
  unknown: 'general debugging',
});

function skillForCategory(category) {
  return CATEGORY_SKILL_MAP[String(category || 'unknown').toLowerCase()] || 'general debugging';
}

module.exports = { CATEGORY_SKILL_MAP, skillForCategory };
