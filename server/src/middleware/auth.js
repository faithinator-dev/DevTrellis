'use strict';

/**
 * auth.js — Verifies Supabase access tokens for protected routes.
 *
 * The token is verified remotely with Supabase Auth; this middleware never
 * decodes or trusts an unverified JWT. The service-role client remains
 * server-only. On success, req.user is the Supabase user object.
 */

const supabase = require('../config/supabase');

/**
 * Create an auth middleware around a Supabase-compatible client.
 * Dependency injection keeps the verification boundary unit-testable.
 *
 * @param {{ auth: { getUser: (token: string) => Promise<object> } }} client
 * @returns {import('express').RequestHandler}
 */
function createAuthMiddleware(client) {
  if (!client?.auth || typeof client.auth.getUser !== 'function') {
    throw new TypeError('A Supabase client with auth.getUser() is required');
  }

  return async function authMiddleware(req, res, next) {
    const authorization = req.get('authorization') || '';
    const match = /^Bearer\s+(\S+)$/i.exec(authorization.trim());

    if (!match) {
      return res.status(401).json({
        error: { code: 'UNAUTHORIZED', message: 'A valid Bearer access token is required.' },
      });
    }

    try {
      const { data, error } = await client.auth.getUser(match[1]);
      if (error || !data?.user?.id) {
        return res.status(401).json({
          error: { code: 'UNAUTHORIZED', message: 'The access token is invalid or expired.' },
        });
      }

      req.user = data.user;
      return next();
    } catch (_error) {
      // Authentication must fail closed. Never expose upstream details or
      // include the access token in logs/responses.
      return res.status(401).json({
        error: { code: 'UNAUTHORIZED', message: 'The access token could not be verified.' },
      });
    }
  };
}

const authMiddleware = createAuthMiddleware(supabase);

module.exports = authMiddleware;
module.exports.createAuthMiddleware = createAuthMiddleware;
