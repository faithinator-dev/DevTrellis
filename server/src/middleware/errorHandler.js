'use strict';

/**
 * errorHandler.js — Centralised Express error handler.
 *
 * Maps named error classes to HTTP status codes and the standard error envelope:
 *   { error: { code, message, details? } }
 *
 * Must be registered as the LAST middleware in app.js.
 */

const logger = require('../services/logger');
const NODE_ENV = process.env.NODE_ENV || 'development';

// ---------------------------------------------------------------------------
// Named error classes
// ---------------------------------------------------------------------------

class AppError extends Error {
  constructor(message, name, statusCode) {
    super(message);
    this.name = name;
    this.statusCode = statusCode;
  }
}

class ValidationError extends AppError {
  constructor(message, details = []) {
    super(message, 'ValidationError', 400);
    this.details = details;
  }
}

class UnauthorizedError extends AppError {
  constructor(message = 'Authentication required') {
    super(message, 'UnauthorizedError', 401);
  }
}

class ForbiddenError extends AppError {
  constructor(message = 'Access denied') {
    super(message, 'ForbiddenError', 403);
  }
}

class NotFoundError extends AppError {
  constructor(message = 'Resource not found') {
    super(message, 'NotFoundError', 404);
  }
}

class ConflictError extends AppError {
  constructor(message = 'Resource already exists') {
    super(message, 'ConflictError', 409);
  }
}

class AIUnavailableError extends AppError {
  // 200 — AI failure is handled gracefully, not as an HTTP error
  constructor(message = 'AI provider unavailable') {
    super(message, 'AIUnavailableError', 200);
  }
}

// ---------------------------------------------------------------------------
// Error code map
// ---------------------------------------------------------------------------

const ERROR_CODE_MAP = {
  ValidationError:  'VALIDATION_ERROR',
  UnauthorizedError: 'UNAUTHORIZED',
  ForbiddenError:   'FORBIDDEN',
  NotFoundError:    'NOT_FOUND',
  ConflictError:    'CONFLICT',
  QUIZ_NOT_READY: 'QUIZ_NOT_READY',
  INVALID_QUIZ_ANSWERS: 'INVALID_QUIZ_ANSWERS',
  AIUnavailableError: 'AI_UNAVAILABLE',
};

// ---------------------------------------------------------------------------
// Handler
// ---------------------------------------------------------------------------

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const statusCode = err.statusCode ?? 500;
  const code = ERROR_CODE_MAP[err.name] ?? 'INTERNAL_ERROR';

  // Log all 5xx errors with the full stack; 4xx just get a warning
  const level = statusCode >= 500 ? 'error' : 'warn';
  logger[level]('request error', {
    requestId: req.requestId,
    userId: req.user?.id ?? null,
    code,
    status: statusCode,
    message: err.message,
    // Only include stack trace in development — never in production or test
    ...(NODE_ENV === 'development' && { stack: err.stack }),
  });

  const body = {
    error: {
      code,
      message: statusCode >= 500
        ? 'An unexpected error occurred. Please try again later.'
        : err.message,
    },
  };

  if (err.details?.length) {
    body.error.details = err.details;
  }

  res.status(statusCode).json(body);
}

module.exports = errorHandler;
module.exports.ValidationError   = ValidationError;
module.exports.UnauthorizedError = UnauthorizedError;
module.exports.ForbiddenError    = ForbiddenError;
module.exports.NotFoundError     = NotFoundError;
module.exports.ConflictError     = ConflictError;
module.exports.AIUnavailableError = AIUnavailableError;
module.exports.AppError          = AppError;
