'use strict';

/**
 * supabase.js — Single Supabase service-role client instance.
 *
 * SECURITY RULES — enforced here:
 *   1. The service-role key is read from env only. It is NEVER logged or
 *      included in any HTTP response.
 *   2. This client bypasses Row Level Security (service-role privilege).
 *      Every caller MUST enforce ownership in application code
 *      using the authenticated user's ID from req.user.id (not from the
 *      request body or query parameters).
 *   3. This module must never be imported by any client-facing bundle.
 */

const { createClient } = require('@supabase/supabase-js');
const env = require('./env');

const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: {
    // Disable auto-refresh and session persistence — the server is stateless.
    autoRefreshToken: false,
    persistSession: false,
    detectSessionInUrl: false,
  },
});

module.exports = supabase;
