'use strict';

/**
 * validate.js — Zod request validation middleware.
 *
 * Usage: router.post('/', validate(schema), controller);
 * Optional target: validate(schema, 'params' | 'query').
 */

const { ValidationError } = require('./errorHandler');

/**
 * @param {{ safeParse: (value: unknown) => { success: boolean, data?: unknown, error?: { issues?: Array } } }} schema
 * @param {'body'|'params'|'query'} [target='body']
 * @returns {import('express').RequestHandler}
 */
function validate(schema, target = 'body') {
  if (!schema || typeof schema.safeParse !== 'function') {
    throw new TypeError('validate() requires a Zod schema with safeParse()');
  }
  if (!['body', 'params', 'query'].includes(target)) {
    throw new TypeError("Validation target must be 'body', 'params', or 'query'");
  }

  return function validateRequest(req, res, next) {
    const result = schema.safeParse(req[target]);
    if (!result.success) {
      const details = (result.error?.issues || []).map((issue) => ({
        field: Array.isArray(issue.path) ? issue.path.join('.') : '',
        message: issue.message || 'Invalid value',
      }));
      return next(new ValidationError('Request validation failed', details));
    }

    // Keep the parsed value (including Zod transforms/defaults) for handlers.
    if (target === 'query') {
      // Express 5 exposes query through a getter; use a dedicated validated
      // property rather than attempting to overwrite req.query.
      req.validatedQuery = result.data;
    } else {
      req[target] = result.data;
    }
    return next();
  };
}

module.exports = validate;
