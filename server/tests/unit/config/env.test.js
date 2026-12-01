'use strict';

/**
 * env.test.js — Unit tests for src/config/env.js
 *
 * Tests:
 *  - Valid env parses correctly
 *  - Missing required vars throw with field names (not values)
 *  - Malformed PORT is rejected
 *  - Malformed SUPABASE_URL is rejected
 *  - Invalid AI_PROVIDER value is rejected
 *  - Defaults are applied for optional vars
 *  - Error messages do not contain secret values
 */

const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Load env.js with a custom process.env, isolated from the real environment.
 * We manipulate process.env directly (the simplest approach with CJS modules)
 * and use delete require.cache to force a fresh module load each time.
 *
 * env.js no longer calls dotenv.config() — that lives in index.js only —
 * so process.env here is exactly what the test sets.
 */
function loadEnvModule(overrides = {}) {
  // Clear the require cache for env.js so each call is a fresh parse
  const envPath = require.resolve('../../../src/config/env.js');
  delete require.cache[envPath];

  const saved = { ...process.env };

  // Minimal valid baseline
  const baseline = {
    NODE_ENV: 'test',
    PORT: '3001',
    CORS_ORIGINS: 'http://localhost:3001',
    SUPABASE_URL: 'https://example.supabase.co',
    SUPABASE_SERVICE_ROLE_KEY: 'test-service-role-key',
    AI_PROVIDER: 'none',
    RATE_LIMIT_WINDOW_MS: '900000',
    RATE_LIMIT_MAX: '100',
    RATE_LIMIT_AUTH_MAX: '10',
  };

  // Clear any pre-existing values for baseline keys so defaults aren't
  // inherited from the outer process (e.g. a real .env loaded by index.js)
  for (const key of Object.keys(baseline)) {
    delete process.env[key];
  }

  // Set baseline, then apply overrides
  Object.assign(process.env, baseline);
  for (const [key, value] of Object.entries(overrides)) {
    if (value === null) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }

  let result;
  let error;
  try {
    result = require('../../../src/config/env.js');
  } catch (err) {
    error = err;
  }

  // Restore original process.env exactly
  for (const key of Object.keys(baseline)) {
    delete process.env[key];
  }
  Object.assign(process.env, saved);

  // Clear cache so the next call gets a fresh load
  delete require.cache[envPath];

  return { result, error };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('src/config/env.js', () => {

  describe('valid configuration', () => {
    it('should parse a complete valid environment', () => {
      const { result, error } = loadEnvModule();
      assert.equal(error, undefined, `Unexpected error: ${error?.message}`);
      assert.equal(result.PORT, 3001);
      assert.equal(result.NODE_ENV, 'test');
      assert.equal(result.SUPABASE_URL, 'https://example.supabase.co');
      assert.equal(result.AI_PROVIDER, 'none');
      assert.equal(result.RATE_LIMIT_WINDOW_MS, 900000);
      assert.equal(result.RATE_LIMIT_MAX, 100);
      assert.equal(result.RATE_LIMIT_AUTH_MAX, 10);
    });

    it('should apply default PORT of 3000 when PORT is not set', () => {
      const { result, error } = loadEnvModule({ PORT: null });
      assert.equal(error, undefined, `Unexpected error: ${error?.message}`);
      assert.equal(result.PORT, 3000);
    });

    it('should apply default AI_PROVIDER of none when AI_PROVIDER is not set', () => {
      const { result, error } = loadEnvModule({ AI_PROVIDER: null });
      assert.equal(error, undefined, `Unexpected error: ${error?.message}`);
      assert.equal(result.AI_PROVIDER, 'none');
    });

    it('should accept openai as a valid AI_PROVIDER', () => {
      const { result, error } = loadEnvModule({ AI_PROVIDER: 'openai' });
      assert.equal(error, undefined, `Unexpected error: ${error?.message}`);
      assert.equal(result.AI_PROVIDER, 'openai');
    });

    it('should coerce PORT string to a number', () => {
      const { result, error } = loadEnvModule({ PORT: '4000' });
      assert.equal(error, undefined, `Unexpected error: ${error?.message}`);
      assert.equal(typeof result.PORT, 'number');
      assert.equal(result.PORT, 4000);
    });
  });

  describe('missing required variables', () => {
    it('should throw when SUPABASE_URL is missing', () => {
      const { error } = loadEnvModule({ SUPABASE_URL: null });
      assert.ok(error, 'Expected an error');
      assert.match(error.message, /SUPABASE_URL/);
    });

    it('should throw when SUPABASE_SERVICE_ROLE_KEY is missing', () => {
      const { error } = loadEnvModule({ SUPABASE_SERVICE_ROLE_KEY: null });
      assert.ok(error, 'Expected an error');
      assert.match(error.message, /SUPABASE_SERVICE_ROLE_KEY/);
    });

    it('should throw when SUPABASE_URL is an empty string', () => {
      const { error } = loadEnvModule({ SUPABASE_URL: '' });
      assert.ok(error, 'Expected an error');
      assert.match(error.message, /SUPABASE_URL/);
    });

    it('should include all failing field names in the error message', () => {
      const { error } = loadEnvModule({
        SUPABASE_URL: null,
        SUPABASE_SERVICE_ROLE_KEY: null,
      });
      assert.ok(error, 'Expected an error');
      assert.match(error.message, /SUPABASE_URL/);
      assert.match(error.message, /SUPABASE_SERVICE_ROLE_KEY/);
    });
  });

  describe('malformed values', () => {
    it('should throw when PORT is not a number string', () => {
      const { error } = loadEnvModule({ PORT: 'not-a-port' });
      assert.ok(error, 'Expected an error');
      assert.match(error.message, /PORT/);
    });

    it('should throw when PORT is 0', () => {
      const { error } = loadEnvModule({ PORT: '0' });
      assert.ok(error, 'Expected an error');
      assert.match(error.message, /PORT/);
    });

    it('should throw when PORT is above 65535', () => {
      const { error } = loadEnvModule({ PORT: '99999' });
      assert.ok(error, 'Expected an error');
      assert.match(error.message, /PORT/);
    });

    it('should throw when SUPABASE_URL is not a valid URL', () => {
      const { error } = loadEnvModule({ SUPABASE_URL: 'not-a-url' });
      assert.ok(error, 'Expected an error');
      assert.match(error.message, /SUPABASE_URL/);
    });

    it('should throw when AI_PROVIDER is an unrecognised value', () => {
      const { error } = loadEnvModule({ AI_PROVIDER: 'chatgpt' });
      assert.ok(error, 'Expected an error');
      assert.match(error.message, /AI_PROVIDER/);
    });
  });

  describe('security — error messages must not expose secret values', () => {
    it('should not include the SUPABASE_SERVICE_ROLE_KEY value in the error message', () => {
      // Even when the key is present but another field is broken,
      // the key value must not appear in the error output.
      const { error } = loadEnvModule({
        SUPABASE_URL: 'not-a-url',
        SUPABASE_SERVICE_ROLE_KEY: 'super-secret-key-value-12345',
      });
      assert.ok(error, 'Expected an error');
      assert.doesNotMatch(
        error.message,
        /super-secret-key-value-12345/,
        'Error message must not contain the service role key value',
      );
    });
  });

});
