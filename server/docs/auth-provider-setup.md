# Google OAuth and password recovery setup

DevTrellis delegates OAuth and password-reset token handling to Supabase Auth. The browser receives only the Supabase publishable key; the service-role key remains server-only.

## 1. Configure server environment

Copy the new values from .env.example into server/.env:

- SUPABASE_PUBLISHABLE_KEY: Supabase Dashboard → Project Settings → API Keys → publishable key (sb_publishable_...).
- APP_BASE_URL: the exact public app origin, e.g. http://localhost:3000.

Never put SUPABASE_SERVICE_ROLE_KEY in browser code or expose it through the public config endpoint.

## 2. Enable Google in Supabase

1. Open Supabase Dashboard → Authentication → Sign In / Providers → Google.
2. Enable Google.
3. Create a Google OAuth 2.0 Web application credential in Google Cloud Console.
4. Set the Google authorized redirect URI to the Supabase callback shown in the Supabase provider panel. It has this form:
   https://<project-ref>.supabase.co/auth/v1/callback
5. Copy the Google client ID and client secret into the Supabase Google provider settings and save.

The Google OAuth client secret belongs in Supabase provider configuration only, never in DevTrellis .env or browser code.

## 3. Allow DevTrellis redirect URLs in Supabase

Open Authentication → URL Configuration. Set Site URL to the deployed APP_BASE_URL, then add these Redirect URLs:

- http://localhost:3000/auth/callback
- http://localhost:3000/reset-password
- Your production APP_BASE_URL/auth/callback
- Your production APP_BASE_URL/reset-password

Use the exact origin and paths that your deployment serves. Remove development URLs from production if your security policy requires it.

## 4. Test the flows

- Google: open /login, choose Continue with Google, complete Google consent, and confirm redirect to /dashboard.
- Recovery: open /login → Forgot password, request a reset email, open it in the same browser, choose a new password, and confirm redirect to /dashboard.
- Expired or reused recovery links must fail and require a fresh email.

## Security notes

- OAuth uses Supabase Auth's PKCE flow.
- Password reset tokens are processed by the Supabase browser client; the application never logs or stores the recovery URL.
- The reset request always displays a generic confirmation to avoid revealing whether an email is registered.
- The public config endpoint returns only the project URL and publishable key. It must never return the service-role key.
- Keep Supabase Auth email rate limits enabled and configure production SMTP before public launch.
