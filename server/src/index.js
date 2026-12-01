'use strict';

/**
 * index.js — Server entry point.
 *
 * Loads .env file first (before any other require), then validates env,
 * creates the Express app, starts the HTTP listener, and registers graceful
 * shutdown handlers.
 *
 * Both `npm start` and `npm run dev` point here.
 * Tests import src/app.js directly and set process.env themselves —
 * they do not go through this file.
 */

// Load .env file into process.env before any module reads it.
// dotenv does not override variables that are already set, so explicit
// environment variables (CI, Docker, etc.) always take precedence.
require('dotenv').config();

// Validate env after loading — fail fast before any other module runs
const env = require('./config/env');
const logger = require('./services/logger');
const createApp = require('./app');

const app = createApp();

// ---------------------------------------------------------------------------
// Start listener
// ---------------------------------------------------------------------------

const server = app.listen(env.PORT, () => {
  // Log operational facts only — no secret values
  logger.info('server started', {
    port: env.PORT,
    nodeEnv: env.NODE_ENV,
    aiProvider: env.AI_PROVIDER,
  });
});

// ---------------------------------------------------------------------------
// Graceful shutdown
// ---------------------------------------------------------------------------

function shutdown(signal) {
  logger.info(`${signal} received — shutting down gracefully`);

  server.close((err) => {
    if (err) {
      logger.error('error during server close', { message: err.message });
      process.exit(1);
    }
    logger.info('server closed cleanly');
    process.exit(0);
  });

  // Force exit if shutdown takes longer than 10 seconds
  setTimeout(() => {
    logger.error('graceful shutdown timed out — forcing exit');
    process.exit(1);
  }, 10_000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT',  () => shutdown('SIGINT'));

process.on('uncaughtException', (err) => {
  logger.error('uncaught exception', { message: err.message });
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  logger.error('unhandled rejection', {
    message: reason instanceof Error ? reason.message : String(reason),
  });
  process.exit(1);
});

module.exports = server; // exported for integration tests
