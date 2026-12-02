'use strict';

/**
 * logger.js — Structured JSON logger.
 *
 * Writes one JSON line per log entry to stdout (info/debug) or stderr (warn/error).
 *
 * SECURITY: Never pass secrets, tokens, or passwords as ctx values.
 * The logger does not redact automatically; callers must not include
 * SUPABASE_SERVICE_ROLE_KEY, AI_API_KEY, passwords, or raw JWTs in context.
 *
 * Log shape:
 *   { ts, level, requestId, userId, msg, ctx }
 */

const NODE_ENV = process.env.NODE_ENV || 'development';

// Log levels in ascending severity order
const LEVELS = { debug: 0, info: 1, warn: 2, error: 3 };

// In production suppress debug; in test suppress everything below warn
const MIN_LEVEL = NODE_ENV === 'production' ? 'info'
  : NODE_ENV === 'test' ? 'warn'
  : 'debug';

/**
 * Write a structured log line.
 * @param {'debug'|'info'|'warn'|'error'} level
 * @param {string} msg
 * @param {object} [ctx]
 */
function write(level, msg, ctx = {}) {
  if (LEVELS[level] < LEVELS[MIN_LEVEL]) return;

  const entry = {
    ts: new Date().toISOString(),
    level,
    requestId: ctx.requestId ?? null,
    userId: ctx.userId ?? null,
    msg,
    // Spread remaining ctx fields, excluding any that look like secrets
    ctx: sanitizeCtx(ctx),
  };

  const line = JSON.stringify(entry);

  if (level === 'error' || level === 'warn') {
    process.stderr.write(line + '\n');
  } else {
    process.stdout.write(line + '\n');
  }
}

/**
 * Remove any ctx keys that look like they might carry secret values.
 * This is a defence-in-depth measure; callers should never pass secrets.
 * Key comparison is case-insensitive to catch both 'authorization' and 'Authorization'.
 */
const SECRET_KEYS = new Set([
  'password', 'token', 'accesstoken', 'refreshtoken',
  'servicerolekey', 'apikey', 'secret', 'authorization',
]);

function sanitizeCtx(ctx) {
  const safe = {};
  for (const [k, v] of Object.entries(ctx)) {
    if (k === 'requestId' || k === 'userId') continue; // already hoisted
    if (SECRET_KEYS.has(k.toLowerCase())) {
      safe[k] = '[REDACTED]';
    } else {
      safe[k] = v;
    }
  }
  return safe;
}

const logger = {
  debug: (msg, ctx) => write('debug', msg, ctx),
  info:  (msg, ctx) => write('info',  msg, ctx),
  warn:  (msg, ctx) => write('warn',  msg, ctx),
  error: (msg, ctx) => write('error', msg, ctx),
};

module.exports = logger;
