'use strict';

/**
 * rateLimiter.js — Global and auth-specific rate limiters.
 *
 * globalLimiter  — 100 requests per 15 min per IP (all routes)
 * authLimiter    — 10 requests per 15 min per IP (login / register)
 *
 * Values are drawn from validated env config so they can be tuned per
 * environment without code changes.
 */

const rateLimit = require('express-rate-limit');
const env = require('../config/env');

const globalLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX,
  standardHeaders: 'draft-7', // Return `RateLimit-*` headers
  legacyHeaders: false,
  message: {
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many requests. Please wait before trying again.',
    },
  },
});

const authLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_AUTH_MAX,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many login attempts. Please wait before trying again.',
    },
  },
});

module.exports = { globalLimiter, authLimiter };
