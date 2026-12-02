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
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) return callback(null, true);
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

  app.use(helmet({ contentSecurityPolicy: { directives: { scriptSrc: ["'self'", 'https://cdn.jsdelivr.net'], connectSrc: ["'self'", 'https://*.supabase.co', 'wss://*.supabase.co'] } } }));
  app.use(cors(corsOptions));
  app.options('*splat', cors(corsOptions));

  app.use(express.json({ limit: '512kb' }));
  app.use(express.urlencoded({ extended: false, limit: '512kb' }));
  app.use(express.static(path.join(__dirname, '..', 'public')));

  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, '..', 'views'));

  app.use(requestLogger);
  app.use(globalLimiter);

  app.get('/health', (_req, res) => {
    res.status(200).json({
      status: 'ok',
      timestamp: new Date().toISOString(),
    });
  });

  // Server-rendered web pages are registered before the JSON 404 handler.
  app.use('/', require('./routes/views'));

  app.use('/api/v1', require('./modules/auth/router'));
  app.use('/api/v1', require('./modules/learning/router'));
  app.use('/api/v1', require('./modules/challenges/router'));
  app.use('/api/v1', require('./modules/diagnostics/router'));
  app.use('/api/v1', require('./modules/reviews/router'));
  app.use('/api/v1', require('./modules/analytics/router'));

  app.use((_req, res) => {
    res.status(404).json({
      error: { code: 'NOT_FOUND', message: 'The requested route does not exist.' },
    });
  });

  app.use(errorHandler);
  return app;
}

module.exports = createApp;
