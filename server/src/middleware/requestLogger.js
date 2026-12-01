'use strict';

/**
 * requestLogger.js — Express middleware that assigns a requestId and logs
 * each incoming request and its eventual response status.
 *
 * Uses crypto.randomUUID() (built-in Node.js 14.17+) — no extra dependency.
 */

const { randomUUID } = require('crypto');
const logger = require('../services/logger');

/**
 * Attach a unique requestId to each request and log entry/exit.
 */
function requestLogger(req, res, next) {
  const requestId = randomUUID();
  req.requestId = requestId;

  const startMs = Date.now();

  logger.info('request received', {
    requestId,
    method: req.method,
    path: req.path,
    ip: req.ip,
  });

  res.on('finish', () => {
    const duration = Date.now() - startMs;
    const level = res.statusCode >= 500 ? 'error'
      : res.statusCode >= 400 ? 'warn'
      : 'info';

    logger[level]('request completed', {
      requestId,
      userId: req.user?.id ?? null,
      method: req.method,
      path: req.path,
      status: res.statusCode,
      durationMs: duration,
    });
  });

  next();
}

module.exports = requestLogger;
