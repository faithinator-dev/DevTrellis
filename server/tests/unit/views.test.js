'use strict';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

process.env.NODE_ENV = 'test';
process.env.PORT = '3998';
process.env.CORS_ORIGINS = 'http://localhost:3000';
process.env.SUPABASE_URL = 'https://test.supabase.co';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-role-key-for-view-tests';
process.env.SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_test_key';
process.env.APP_BASE_URL = 'http://localhost:3000';
process.env.AI_PROVIDER = 'none';
process.env.RATE_LIMIT_WINDOW_MS = '900000';
process.env.RATE_LIMIT_MAX = '1000';
process.env.RATE_LIMIT_AUTH_MAX = '100';

function get(server, pathname) {
  return new Promise((resolve, reject) => {
    const req = http.get({ hostname: '127.0.0.1', port: server.address().port, path: pathname }, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => { body += chunk; });
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body }));
    });
    req.on('error', reject);
  });
}

describe('web layout', () => {
  let server;

  before(() => {
    const app = require('../../src/app')();
    server = http.createServer(app);
    return new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  });

  after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));

  it('renders the landing page with accessible layout landmarks', async () => {
    const response = await get(server, '/');
    assert.equal(response.status, 200);
    assert.match(response.headers['content-type'], /text\/html/);
    assert.match(response.body, /<html lang="en">/);
    assert.match(response.body, /Skip to main content/);
    assert.match(response.body, /<main id="main-content"/);
    assert.match(response.body, /aria-label="Main navigation"/);
    assert.match(response.body, /aria-controls="mobile-navigation"/);
    assert.match(response.body, /aria-expanded="false"/);
    assert.match(response.body, /role="dialog"/);
    assert.match(response.body, /DevTrellis — Grow as a developer/);
    assert.equal(response.body.includes('\\n'), false, 'Rendered HTML must not contain escaped newline artifacts');
  });

  it('serves the design system stylesheets and mobile navigation script', async () => {
    for (const asset of ['/css/tokens.css', '/css/base.css', '/css/components.css', '/css/layout.css']) {
      const response = await get(server, asset);
      assert.equal(response.status, 200, 'Expected ' + asset + ' to be served');
      assert.match(response.headers['content-type'], /text\/css/);
    }

    const script = await get(server, '/js/mobile-nav.js');
    assert.equal(script.status, 200);
    assert.match(script.headers['content-type'], /javascript/);
    assert.match(script.body, /aria-expanded/);
    assert.match(script.body, /Escape/);
  });

  it('renders login and registration pages with accessible auth forms', async () => {
    const login = await get(server, '/login');
    assert.equal(login.status, 200);
    assert.match(login.body, /data-auth-form="login"/);
    assert.match(login.body, /data-google-login/);
    assert.match(login.body, /forgot-password/);
    assert.match(login.body, /autocomplete="email"/);
    assert.match(login.body, /autocomplete="current-password"/);
    assert.match(login.body, /aria-live="polite"/);

    const register = await get(server, '/register');
    assert.equal(register.status, 200);
    assert.match(register.body, /data-auth-form="register"/);
    assert.match(register.body, /data-google-login/);
    assert.match(register.body, /minlength="8"/);
    assert.match(register.body, /autocomplete="new-password"/);
  });

  it('serves authentication styles and browser authentication logic', async () => {
    const styles = await get(server, '/css/auth.css');
    assert.equal(styles.status, 200);
    assert.match(styles.headers['content-type'], /text\/css/);
    assert.match(styles.body, /@media\(max-width:760px\)/);

    const script = await get(server, '/js/auth.js');
    assert.equal(script.status, 200);
    assert.match(script.headers['content-type'], /javascript/);
    assert.match(script.body, /localStorage\.setItem/);
    assert.match(script.body, /api\/v1\/auth/);
    assert.match(script.body, /textContent/);
    assert.match(script.body, /signInWithOAuth/);
    assert.match(script.body, /resetPasswordForEmail/);
    assert.match(script.body, /updateUser/);
  });

  it('renders password recovery and OAuth callback pages', async () => {
    const forgot = await get(server, '/forgot-password');
    assert.equal(forgot.status, 200);
    assert.match(forgot.body, /data-forgot-form/);
    const reset = await get(server, '/reset-password');
    assert.equal(reset.status, 200);
    assert.match(reset.body, /data-reset-form/);
    const callback = await get(server, '/auth/callback');
    assert.equal(callback.status, 200);
    assert.match(callback.body, /data-auth-callback/);
  });

  it('exposes only the public Supabase configuration to the browser', async () => {
    const response = await get(server, '/api/v1/auth/config');
    assert.equal(response.status, 200);
    assert.match(response.body, /sb_publishable_test_key/);
    assert.ok(response.body.includes('http://localhost:3000'));
    assert.equal(response.body.includes('test-service-role-key-for-view-tests'), false);
  });

  it('renders the authenticated dashboard and profile pages', async () => {
    const dashboard = await get(server, '/dashboard');
    assert.equal(dashboard.status, 200);
    assert.match(dashboard.body, /data-dashboard/);
    assert.match(dashboard.body, /Estimated skill progress/);
    assert.match(dashboard.body, /data-auth-logout/);

    const profile = await get(server, '/profile');
    assert.equal(profile.status, 200);
    assert.match(profile.body, /data-profile-form/);
    assert.match(profile.body, /name="displayName"/);
    assert.match(profile.body, /name="preferredLanguages"/);
  });

  it('serves dashboard and profile assets', async () => {
    for (const asset of ['/css/workspace.css', '/js/dashboard.js', '/js/profile.js']) {
      const response = await get(server, asset);
      assert.equal(response.status, 200, 'Expected ' + asset + ' to be served');
    }
  });


  it('renders learning paths, challenge, and submission result pages with workflow assets', async () => {
    const routes = [
      ['/learning-paths', /data-learning-page="paths"/],
      ['/learning-paths/11111111-1111-4111-8111-111111111111', /data-learning-page="path-detail"/],
      ['/challenges/22222222-2222-4222-8222-222222222222', /data-learning-page="challenge"/],
      ['/submission-result?submissionId=33333333-3333-4333-8333-333333333333', /data-learning-page="result"/],
    ];
    for (const [path, marker] of routes) {
      const response = await get(server, path);
      assert.equal(response.status, 200, 'Expected ' + path + ' to render');
      assert.match(response.body, marker);
      assert.match(response.body, /\/js\/learning.js/);
      assert.match(response.body, /\/css\/learning.css/);
    }
    const script = await get(server, '/js/learning.js');
    assert.equal(script.status, 200);
    assert.match(script.body, /diagnosticLimitation/);
    assert.match(script.body, /Mark as complete/);
    assert.match(script.body, /api\/v1\/submissions/);
    const styles = await get(server, '/css/learning.css');
    assert.equal(styles.status, 200);
    assert.match(styles.body, /@media \(max-width: 640px\)/);
  });

  it('renders debugging, review, progress and analytics pages with their assets', async () => {
    const routes = [
      ['/debug', /data-workspace-page="debug"/],
      ['/diagnostic-history', /data-workspace-page="history"/],
      ['/review', /data-workspace-page="review"/],
      ['/progress', /data-workspace-page="progress"/],
      ['/analytics', /data-workspace-page="analytics"/],
    ];
    for (const [path, marker] of routes) {
      const response = await get(server, path);
      assert.equal(response.status, 200, 'Expected ' + path + ' to render');
      assert.match(response.body, marker);
      assert.match(response.body, /workspace-tools\.css/);
      assert.match(response.body, /workspace-tools\.js/);
    }
    const script = await get(server, '/js/workspace-tools.js');
    assert.equal(script.status, 200);
    assert.match(script.body, /diagnostics\/analyze/);
    assert.match(script.body, /api\/v1\/reviews/);
    assert.match(script.body, /diagnosticLimitation/);
    const styles = await get(server, '/css/workspace-tools.css');
    assert.equal(styles.status, 200);
    assert.match(styles.body, /diagnostic-disclaimer/);
  });

  it('renders debugging, review, progress and analytics pages with their assets', async () => {
    const routes = [
      ['/debug', /data-workspace-page="debug"/],
      ['/diagnostic-history', /data-workspace-page="history"/],
      ['/review', /data-workspace-page="review"/],
      ['/progress', /data-workspace-page="progress"/],
      ['/analytics', /data-workspace-page="analytics"/],
    ];
    for (const [path, marker] of routes) {
      const response = await get(server, path);
      assert.equal(response.status, 200, 'Expected ' + path + ' to render');
      assert.match(response.body, marker);
      assert.match(response.body, /workspace-tools\.css/);
      assert.match(response.body, /workspace-tools\.js/);
    }
    const script = await get(server, '/js/workspace-tools.js');
    assert.equal(script.status, 200);
    assert.match(script.body, /diagnostics\/analyze/);
    assert.match(script.body, /api\/v1\/reviews/);
    assert.match(script.body, /diagnosticLimitation/);
    const styles = await get(server, '/css/workspace-tools.css');
    assert.equal(styles.status, 200);
    assert.match(styles.body, /diagnostic-disclaimer/);
  });

  it('offers common and custom languages in the debugging workspace', async () => {
    const page = await get(server, '/debug');
    assert.equal(page.status, 200);
    for (const language of ['javascript', 'typescript', 'python', 'java', 'cpp', 'csharp', 'go', 'rust', 'php', 'ruby', 'swift', 'kotlin', 'dart', 'sql', 'bash', 'powershell', 'solidity']) {
      assert.match(page.body, new RegExp('value="' + language + '"'));
    }
    assert.match(page.body, /value="other"/);
    assert.match(page.body, /name="otherLanguage"/);

    const script = await get(server, '/js/workspace-tools.js');
    assert.match(script.body, /body\.otherLanguage/);
    assert.match(script.body, /Enter the programming language you want to use/);
  });

  it('preserves the JSON 404 contract for unknown routes', async () => {
    const response = await get(server, '/this-route-does-not-exist');
    assert.equal(response.status, 404);
    assert.match(response.headers['content-type'], /application\/json/);
    assert.match(response.body, /NOT_FOUND/);
  });
});
