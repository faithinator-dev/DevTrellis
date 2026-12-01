'use strict';

/**
 * app.js — Express application factory.
 *
 * Creates and configures the Express app but does NOT start a network
 * listener. The listener is started in src/index.js only.
 *
 * This separation allows the app to be imported in tests without binding
 * a port, keeping test suites independent and parallelisable.
 */

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const path = require('path');

const env = require('./config/env');
const requestLogger = require('./middleware/requestLogger');
const { globalLimiter } = require('./middleware/rateLimiter');
const errorHandler = require('./middleware/errorHandler');

// ---------------------------------------------------------------------------
// CORS configuration
// ---------------------------------------------------------------------------

const allowedOrigins = env.CORS_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean);

const corsOptions = {
  origin(origin, callback) {
    // Allow requests with no Origin header — browsers always set Origin for
    // cross-origin requests, so this only applies to same-origin browser
    // requests and non-browser tools (curl, server-to-server). Safe to allow.
    if (!origin) return callback(null, true);

    if (allowedOrigins.includes(origin)) return callback(null, true);

    // Pass false (not an Error) so the cors package calls next() without an
    // error. The ACAO header is omitted and the browser enforces the block.
    // Passing new Error() would cause cors to call next(err), which routes
    // through errorHandler and returns a misleading 500 to the client.
    return callback(null, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

// ---------------------------------------------------------------------------
// App factory
// ---------------------------------------------------------------------------

function createApp() {
  const app = express();

  // ------------------------------------------------------------------
  // Security headers
  // ------------------------------------------------------------------
  app.use(helmet());

  // ------------------------------------------------------------------
  // CORS
  // ------------------------------------------------------------------
  app.use(cors(corsOptions));
  app.options('*splat', cors(corsOptions)); // pre-flight for all routes (Express 5 wildcard)

  // ------------------------------------------------------------------
  // Body parsing
  // ------------------------------------------------------------------
  app.use(express.json({ limit: '512kb' }));
  app.use(express.urlencoded({ extended: false, limit: '512kb' }));

  // ------------------------------------------------------------------
  // Static assets
  // ------------------------------------------------------------------
  app.use(express.static(path.join(__dirname, '..', 'public')));

  // ------------------------------------------------------------------
  // EJS views
  // ------------------------------------------------------------------
  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, '..', 'views'));

  // ------------------------------------------------------------------
  // Request logging and global rate limiting
  // ------------------------------------------------------------------
  app.use(requestLogger);
  app.use(globalLimiter);

  // ------------------------------------------------------------------
  // Health check — does not require Supabase connectivity
  // ------------------------------------------------------------------
  app.get('/health', (_req, res) => {
    res.status(200).json({
      status: 'ok',
      timestamp: new Date().toISOString(),
    });
  });

  // ------------------------------------------------------------------
  // API routes — will be mounted here as modules are built
  // ------------------------------------------------------------------
  app.use('/api/v1', require('./modules/auth/router'));
  app.use('/api/v1', require('./modules/learning/router'));
  app.use('/api/v1', require('./modules/challenges/router'));

  // ------------------------------------------------------------------
  // 404 handler for unmatched routes
  // ------------------------------------------------------------------
  app.use((_req, res) => {
    res.status(404).json({
      error: { code: 'NOT_FOUND', message: 'The requested route does not exist.' },
    });
  });

  // ------------------------------------------------------------------
  // Centralised error handler — must be last
  // ------------------------------------------------------------------
  app.use(errorHandler);

  return app;
}

module.exports = createApp;
