'use strict';

const supabase = require('../../config/supabase');
const {
  AppError,
  UnauthorizedError,
  NotFoundError,
  ConflictError,
} = require('../../middleware/errorHandler');

const PROFILE_COLUMNS = [
  'id',
  'username',
  'display_name',
  'skill_level',
  'preferred_languages',
  'bio',
  'avatar_url',
  'created_at',
].join(', ');

function dependencyError(message) {
  return new AppError(message, 'DEPENDENCY_ERROR', 502);
}

function toProfile(row) {
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    skillLevel: row.skill_level,
    preferredLanguages: row.preferred_languages,
    bio: row.bio,
    avatarUrl: row.avatar_url,
    createdAt: row.created_at,
  };
}

function buildUsername(email, userId) {
  const localPart = email.split('@')[0]
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_')
    .slice(0, 20) || 'developer';
  return `${localPart}_${userId.replace(/-/g, '').slice(0, 6)}`;
}

function createAuthService(client) {
  if (!client?.auth || typeof client.auth.signUp !== 'function'
      || typeof client.auth.signInWithPassword !== 'function'
      || typeof client.from !== 'function') {
    throw new TypeError('A Supabase client with Auth and Database methods is required');
  }

  async function register({ email, password }) {
    const { data, error } = await client.auth.signUp({ email, password });
    if (error) {
      if (error.code === 'user_already_exists' || error.code === 'email_exists'
          || error.status === 409) {
        throw new ConflictError('An account with this email already exists.');
      }
      throw dependencyError('Unable to create the account right now.');
    }

    const user = data?.user;
    if (!user?.id) throw dependencyError('Supabase did not return a registered user.');
    // Supabase may return an obfuscated user with no identities for an
    // already-registered email when email confirmation is enabled.
    if (Array.isArray(user.identities) && user.identities.length === 0) {
      throw new ConflictError('An account with this email already exists.');
    }

    // Migration 001 creates this row through an auth.users trigger. The
    // idempotent upsert is a fallback for projects where the trigger was
    // installed after the user or was temporarily unavailable.
    const { error: profileError } = await client.from('profiles').upsert({
      id: user.id,
      username: buildUsername(email, user.id),
      display_name: email.split('@')[0],
    }, { onConflict: 'id', ignoreDuplicates: true });

    if (profileError) {
      // Do not return a successful registration when its required profile
      // row could not be ensured. Keep database details out of the response.
      throw dependencyError('The account was created, but its profile could not be initialized.');
    }

    return {
      message: 'Account created. Please check your email to confirm.',
      user: { id: user.id, email: user.email || email },
    };
  }

  async function login({ email, password }) {
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error) {
      if (error.code === 'invalid_credentials' || error.code === 'email_not_confirmed'
          || error.status === 400 || error.status === 401) {
        throw new UnauthorizedError('Invalid email or password.');
      }
      throw dependencyError('Unable to sign in right now.');
    }

    const session = data?.session;
    const user = data?.user;
    if (!session?.access_token || !user?.id) {
      throw new UnauthorizedError('Email confirmation may be required before signing in.');
    }

    return {
      token: session.access_token,
      refreshToken: session.refresh_token,
      expiresAt: session.expires_at,
      user: { id: user.id, email: user.email || email },
    };
  }

  async function getProfile(userId) {
    const { data, error } = await client.from('profiles')
      .select(PROFILE_COLUMNS)
      .eq('id', userId)
      .maybeSingle();

    if (error) throw dependencyError('Unable to retrieve the profile right now.');
    if (!data) throw new NotFoundError('Profile not found.');
    return toProfile(data);
  }

  async function updateProfile(userId, changes) {
    const columnMap = {
      displayName: 'display_name',
      username: 'username',
      skillLevel: 'skill_level',
      preferredLanguages: 'preferred_languages',
      bio: 'bio',
      avatarUrl: 'avatar_url',
    };
    const updates = Object.fromEntries(
      Object.entries(changes).map(([key, value]) => [columnMap[key], value]),
    );

    const { data, error } = await client.from('profiles')
      .update(updates)
      .eq('id', userId)
      .select(PROFILE_COLUMNS)
      .single();

    if (error) {
      if (error.code === '23505' || error.code === 'unique_violation') {
        throw new ConflictError('That username is already in use.');
      }
      if (error.code === 'PGRST116') throw new NotFoundError('Profile not found.');
      throw dependencyError('Unable to update the profile right now.');
    }
    return toProfile(data);
  }

  return { register, login, getProfile, updateProfile };
}

const service = createAuthService(supabase);
module.exports = { ...service, createAuthService, toProfile };
