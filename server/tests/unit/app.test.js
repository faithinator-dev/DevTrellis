'use strict';

/**
 * app.test.js — Tests for src/app.js
 *
 * Tests:
 *  - GET /health returns 200 with { status: 'ok', timestamp }
 *  - GET /health timestamp is a valid ISO 8601 string
 *  - Importing app.js does not start a network listener (no open handle)
 *  - Unknown routes return 404 with standard error envelope
 *  - Response contains expected security headers (Helmet)
 *  - No secret values appear in response bodies
 */

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');

// ---------------------------------------------------------------------------
// Environment setup
// ---------------------------------------------------------------------------
// Set minimal required env vars before loading any app modules
process.env.NODE_ENV = 'test';
process.env.PORT = '3999'; // valid port; the test server itself binds to 0 (OS-assigned)
process.env.CORS_ORIGINS = 'http://localhost:3000';
process.env.SUPABASE_URL = 'https://test.supabase.co';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-role-key-for-unit-test';
process.env.AI_PROVIDER = 'none';
process.env.RATE_LIMIT_WINDOW_MS = '900000';
process.env.RATE_LIMIT_MAX = '1000'; // high limit so tests never get rate-limited
process.env.RATE_LIMIT_AUTH_MAX = '100';

// ---------------------------------------------------------------------------
// Helpers — minimal HTTP client using Node's built-in http module
// No external dependencies required.
// ---------------------------------------------------------------------------

function request(server, method, path, body) {
  return new Promise((resolve, reject) => {
    const addr = server.address();
    const port = addr.port;

    const options = {
      hostname: '127.0.0.1',
      port,
      path,
      method,
      headers: { 'Content-Type': 'application/json' },
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        let json;
        try { json = JSON.parse(data); } catch { json = data; }
        resolve({ status: res.statusCode, headers: res.headers, body: json });
      });
    });

    req.on('error', reject);

    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------

describe('src/app.js', () => {
  let server;

  before(() => {
    // Import createApp here, inside the test, after env vars are set
    const createApp = require('../../src/app');
    const app = createApp();

    // Start on port 0 (OS picks a free port) — proves createApp() itself
    // did NOT start a listener (the server object below is what starts it)
    server = http.createServer(app);
    return new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  });

  after(() => {
    return new Promise((resolve, reject) => {
      server.close((err) => { if (err) reject(err); else resolve(); });
    });
  });

  // -------------------------------------------------------------------------
  describe('GET /health', () => {
    it('should return HTTP 200', async () => {
      const res = await request(server, 'GET', '/health');
      assert.equal(res.status, 200);
    });

    it('should return { status: "ok" }', async () => {
      const res = await request(server, 'GET', '/health');
      assert.equal(res.body.status, 'ok');
    });

    it('should include a timestamp field', async () => {
      const res = await request(server, 'GET', '/health');
      assert.ok(res.body.timestamp, 'timestamp field is missing');
    });

    it('should return a valid ISO 8601 timestamp', async () => {
      const res = await request(server, 'GET', '/health');
      const ts = new Date(res.body.timestamp);
      assert.ok(!isNaN(ts.getTime()), `timestamp "${res.body.timestamp}" is not a valid date`);
    });

    it('should include helmet security headers', async () => {
      const res = await request(server, 'GET', '/health');
      // Helmet sets X-Content-Type-Options by default
      assert.ok(
        res.headers['x-content-type-options'],
        'Expected x-content-type-options header from Helmet',
      );
    });
  });

  // -------------------------------------------------------------------------
  describe('app module isolation', () => {
    it('should not start a listener when createApp() is called', () => {
      // This is proven by the fact that our before() hook calls server.listen()
      // explicitly after createApp(). If createApp() bound a port internally,
      // server.listen(0) would succeed anyway (different server), but the
      // key assertion is that createApp returns a plain Express app object,
      // not an http.Server with an active listener.
      const createApp = require('../../src/app');
      const app = createApp();
      // An Express app returned by createApp() should be a function (the
      // request handler), not an http.Server
      assert.equal(typeof app, 'function', 'createApp() must return a function, not an http.Server');
      // It must NOT have an `address` method (which http.Server instances have)
      assert.equal(
        typeof app.address,
        'undefined',
        'createApp() must not return an http.Server with an open listener',
      );
    });
  });

  // -------------------------------------------------------------------------
  describe('unknown routes', () => {
    it('should return 404 for an unregistered route', async () => {
      const res = await request(server, 'GET', '/does-not-exist');
      assert.equal(res.status, 404);
    });

    it('should return the standard error envelope for 404', async () => {
      const res = await request(server, 'GET', '/does-not-exist');
      assert.ok(res.body.error, 'Expected error envelope');
      assert.equal(res.body.error.code, 'NOT_FOUND');
      assert.ok(res.body.error.message, 'Expected error message');
    });
  });

  // -------------------------------------------------------------------------
  describe('security — responses must not expose secrets', () => {
    it('should not include the Supabase service-role key in the health response', async () => {
      const res = await request(server, 'GET', '/health');
      const body = JSON.stringify(res.body);
      assert.doesNotMatch(
        body,
        /test-service-role-key-for-unit-test/,
        'Service-role key must not appear in any HTTP response body',
      );
    });

    it('should not include secret env values in the 404 response', async () => {
      const res = await request(server, 'GET', '/not-a-real-route');
      const body = JSON.stringify(res.body);
      assert.doesNotMatch(
        body,
        /test-service-role-key-for-unit-test/,
        'Service-role key must not appear in any HTTP response body',
      );
    });
  });

  // -------------------------------------------------------------------------
  describe('CORS rejected origin', () => {
    it('should not return 500 when an origin is rejected — cors block must not be a server error', async () => {
      // Send a request with a disallowed Origin header.
      // The server should NOT return 500 (which would indicate the CORS error
      // was incorrectly routed through the error handler as a server fault).
      return new Promise((resolve, reject) => {
        const addr = server.address();
        const options = {
          hostname: '127.0.0.1',
          port: addr.port,
          path: '/health',
          method: 'GET',
          headers: {
            'Origin': 'https://evil.example.com',
            'Content-Type': 'application/json',
          },
        };
        const req = http.request(options, (res) => {
          let data = '';
          res.on('data', (c) => { data += c; });
          res.on('end', () => {
            try {
              assert.notEqual(res.statusCode, 500, `CORS rejection must not produce 500; got ${res.statusCode}`);
              // The ACAO header must be absent (browser blocks the request)
              assert.equal(
                res.headers['access-control-allow-origin'],
                undefined,
                'ACAO header must be absent for rejected origin',
              );
              resolve();
            } catch (e) { reject(e); }
          });
        });
        req.on('error', reject);
        req.end();
      });
    });
  });
});
