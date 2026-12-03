# DevTrellis deployment (Render + Supabase)

This repository includes a Render Blueprint in `render.yaml`. The web service runs the Express server from `server/`; Supabase remains the managed Auth and PostgreSQL provider.

## 1. Prepare Supabase

1. Confirm migrations 001–007 have been applied to the target project.
2. In Supabase Authentication → URL Configuration, set the Site URL to the final public app URL.
3. Add these redirect URLs:
   - `https://YOUR-APP.onrender.com/auth/callback`
   - `https://YOUR-APP.onrender.com/reset-password`
4. Confirm the Google OAuth provider is enabled and its callback URL remains the Supabase Auth callback URL shown in the Supabase dashboard.

## 2. Create the Render service

1. Push the repository to GitHub and open Render.
2. Choose **New → Blueprint**, connect this repository, and let Render read `render.yaml`.
3. Set the manual environment values in the Render dashboard:
   - `CORS_ORIGINS=https://YOUR-APP.onrender.com`
   - `SUPABASE_URL` — project URL
   - `SUPABASE_SERVICE_ROLE_KEY` — server-only secret key
   - `SUPABASE_PUBLISHABLE_KEY` — public/publishable key
   - `APP_BASE_URL=https://YOUR-APP.onrender.com`
4. Keep `AI_PROVIDER=none` for the no-cost baseline. AI enhancement is optional; never put an AI key in the browser or repository.
5. Deploy and wait for the Render health check.

Do not commit production credentials to GitHub. The service-role key must only exist in the server environment.

## 3. Verify the deployment

- Open `https://YOUR-APP.onrender.com/health`; expect JSON with `status: "ok"` and an ISO timestamp.
- Register a test account and sign in.
- Confirm learning paths load, enrolment works, and a challenge submission returns a diagnostic result.
- Confirm the debugging workspace, code review, diagnostic history, progress and analytics pages load.
- Test Google OAuth and password recovery using the deployed redirect URLs.
- Check a narrow mobile viewport and verify there is no horizontal page overflow.

The health endpoint verifies the HTTP process only. It does not prove database connectivity or every authenticated workflow; perform the checks above before presenting the deployment as production-ready.

## 4. Flutter API base URL

The Android emulator cannot reach the host machine through `localhost`; use `http://10.0.2.2:3000` for a local emulator. A physical phone should use the laptop's LAN IP while both devices share a network. For a release build, configure the deployed HTTPS origin as the API base URL and use HTTPS only.
