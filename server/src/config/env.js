'use strict';

const { z } = require('zod');

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  CORS_ORIGINS: z.string().min(1).default('http://localhost:3000'),
  SUPABASE_URL: z.string().min(1).url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  // Publishable key is safe for browser use; the service-role key never is.
  SUPABASE_PUBLISHABLE_KEY: z.string().optional().default(''),
  APP_BASE_URL: z.string().url().default('http://localhost:3000'),
  AI_PROVIDER: z.enum(['openai', 'none']).default('none'),
  AI_API_KEY: z.string().optional().default(''),
  AI_MODEL: z.string().optional().default(''),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().min(1).default(900000),
  RATE_LIMIT_MAX: z.coerce.number().int().min(1).default(100),
  RATE_LIMIT_AUTH_MAX: z.coerce.number().int().min(1).default(10),
});

const result = envSchema.safeParse(process.env);
if (!result.success) {
  const messages = Object.entries(result.error.flatten().fieldErrors)
    .map(([field, errors]) => `  ${field}: ${errors.join(', ')}`).join('\n');
  throw new Error(`Server configuration error — fix the following environment variables:\n${messages}`);
}
module.exports = result.data;
