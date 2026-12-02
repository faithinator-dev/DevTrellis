'use strict';

/**
 * env.js — Environment variable validation.
 *
 * Validates process.env with Zod and exports the parsed, typed config object.
 * Does NOT call dotenv.config() — that is the responsibility of the entry
 * point (src/index.js) so that unit tests can control process.env directly
 * without .env file interference.
 *
 * SECURITY: This module must never log secret values.
 * Callers must never pass the returned config object to HTTP responses.
 */

const { z } = require('zod');

// ---------------------------------------------------------------------------
// Schema
// ---------------------------------------------------------------------------

const envSchema = z.object({
  // Server
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce
    .number({ invalid_type_error: 'PORT must be a positive integer' })
    .int('PORT must be a positive integer')
    .min(1, 'PORT must be between 1 and 65535')
    .max(65535, 'PORT must be between 1 and 65535')
    .default(3000),

  // CORS — comma-separated list of allowed origins
  CORS_ORIGINS: z.string().min(1, 'CORS_ORIGINS is required').default('http://localhost:3000'),

  // Supabase — both required; no defaults
  SUPABASE_URL: z
    .string()
    .min(1, 'SUPABASE_URL is required')
    .url('SUPABASE_URL must be a valid URL'),
  SUPABASE_SERVICE_ROLE_KEY: z
    .string()
    .min(1, 'SUPABASE_SERVICE_ROLE_KEY is required'),

  // Safe for browser exposure. Never place the service-role key here.
  SUPABASE_PUBLISHABLE_KEY: z.string().optional().default(''),
  APP_BASE_URL: z.string().url('APP_BASE_URL must be a valid URL').default('http://localhost:3000'),

  // AI Provider — optional; defaults to 'none'
  AI_PROVIDER: z
    .enum(['openai', 'none'])
    .default('none'),
  AI_API_KEY: z.string().optional().default(''),
  AI_MODEL:   z.string().optional().default(''),

  // Rate limiting
  RATE_LIMIT_WINDOW_MS: z.coerce
    .number({ invalid_type_error: 'RATE_LIMIT_WINDOW_MS must be a positive integer' })
    .int()
    .min(1)
    .default(900000),
  RATE_LIMIT_MAX: z.coerce
    .number({ invalid_type_error: 'RATE_LIMIT_MAX must be a positive integer' })
    .int()
    .min(1)
    .default(100),
  RATE_LIMIT_AUTH_MAX: z.coerce
    .number({ invalid_type_error: 'RATE_LIMIT_AUTH_MAX must be a positive integer' })
    .int()
    .min(1)
    .default(10),
});

// ---------------------------------------------------------------------------
// Parse and export
// ---------------------------------------------------------------------------

const _result = envSchema.safeParse(process.env);

if (!_result.success) {
  const flat = _result.error.flatten();
  const messages = Object.entries(flat.fieldErrors)
    .map(([field, errors]) => `  ${field}: ${errors.join(', ')}`)
    .join('\n');

  // Log field names only — NEVER log values that might be secrets
  throw new Error(
    `Server configuration error — fix the following environment variables:\n${messages}`,
  );
}

module.exports = _result.data;
