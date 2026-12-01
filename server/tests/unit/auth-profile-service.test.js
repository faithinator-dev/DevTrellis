'use strict';

process.env.NODE_ENV = 'test';
process.env.SUPABASE_URL = 'https://test.supabase.co';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-role-key-for-unit-test';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createAuthService } = require('../../src/modules/auth/service');

function makeClient(overrides = {}) {
  const calls = { signUp: null, signIn: null, upsert: null, select: null, update: null };
  const profile = {
    id: 'user-1',
    username: 'dev_user',
    display_name: 'Dev User',
    skill_level: 'beginner',
    preferred_languages: ['javascript'],
    bio: '',
    avatar_url: null,
    created_at: '2026-01-01T00:00:00Z',
  };

  const client = {
    auth: {
      async signUp(args) {
        calls.signUp = args;
        return overrides.signUp || {
          data: { user: { id: 'user-1', email: args.email }, session: null },
          error: null,
        };
      },
      async signInWithPassword(args) {
        calls.signIn = args;
        return overrides.signIn || {
          data: {
            user: { id: 'user-1', email: args.email },
            session: { access_token: 'access', refresh_token: 'refresh', expires_at: 123 },
          },
          error: null,
        };
      },
    },
    from(table) {
      assert.equal(table, 'profiles');
      return {
        upsert: async (values, options) => {
          calls.upsert = { values, options };
          return overrides.upsert || { error: null };
        },
        select(columns) {
          calls.select = columns;
          return {
            eq(column, value) {
              assert.equal(column, 'id');
              assert.equal(value, 'user-1');
              return {
                maybeSingle: async () => overrides.profileRead || { data: profile, error: null },
              };
            },
          };
        },
        update(values) {
          calls.update = values;
          return {
            eq(column, value) {
              assert.equal(column, 'id');
              assert.equal(value, 'user-1');
              return {
                select: () => ({
                  single: async () => overrides.profileUpdate || { data: profile, error: null },
                }),
              };
            },
          };
        },
      };
    },
  };

  return { client, calls, profile };
}

test('register creates Supabase Auth user and ensures profile row', async () => {
  const { client, calls } = makeClient();
  const service = createAuthService(client);
  const result = await service.register({ email: 'dev@example.com', password: 'password123' });

  assert.equal(result.user.id, 'user-1');
  assert.equal(result.user.email, 'dev@example.com');
  assert.equal(calls.signUp.email, 'dev@example.com');
  assert.equal(calls.upsert.values.id, 'user-1');
  assert.equal(calls.upsert.options.onConflict, 'id');
});

test('register maps an existing email to 409', async () => {
  const { client } = makeClient({
    signUp: { data: { user: null }, error: { code: 'user_already_exists' } },
  });
  const service = createAuthService(client);
  await assert.rejects(service.register({ email: 'dev@example.com', password: 'password123' }),
    (error) => error.statusCode === 409 && error.name === 'ConflictError');
});

test('login returns Supabase session tokens and safe user fields', async () => {
  const { client } = makeClient();
  const service = createAuthService(client);
  const result = await service.login({ email: 'dev@example.com', password: 'password123' });

  assert.equal(result.token, 'access');
  assert.equal(result.refreshToken, 'refresh');
  assert.deepEqual(result.user, { id: 'user-1', email: 'dev@example.com' });
});

test('login rejects invalid credentials with 401', async () => {
  const { client } = makeClient({
    signIn: { data: { user: null, session: null }, error: { code: 'invalid_credentials' } },
  });
  const service = createAuthService(client);
  await assert.rejects(service.login({ email: 'dev@example.com', password: 'bad' }),
    (error) => error.statusCode === 401);
});

test('getProfile maps database fields to the public API shape', async () => {
  const { client } = makeClient();
  const service = createAuthService(client);
  const result = await service.getProfile('user-1');

  assert.equal(result.displayName, 'Dev User');
  assert.equal(result.skillLevel, 'beginner');
  assert.deepEqual(result.preferredLanguages, ['javascript']);
  assert.equal(Object.hasOwn(result, 'password'), false);
});

test('updateProfile maps only approved fields and returns normalized profile', async () => {
  const { client, calls } = makeClient();
  const service = createAuthService(client);
  const result = await service.updateProfile('user-1', { displayName: 'New Name', skillLevel: 'intermediate' });

  assert.deepEqual(calls.update, { display_name: 'New Name', skill_level: 'intermediate' });
  assert.equal(result.displayName, 'Dev User');
});

test('updateProfile maps unique username violation to 409', async () => {
  const { client } = makeClient({
    profileUpdate: { data: null, error: { code: '23505' } },
  });
  const service = createAuthService(client);
  await assert.rejects(service.updateProfile('user-1', { username: 'taken_name' }),
    (error) => error.statusCode === 409);
});

test('profile lookup returns 404 when the row is missing', async () => {
  const { client } = makeClient({ profileRead: { data: null, error: null } });
  const service = createAuthService(client);
  await assert.rejects(service.getProfile('user-1'), (error) => error.statusCode === 404);
});
