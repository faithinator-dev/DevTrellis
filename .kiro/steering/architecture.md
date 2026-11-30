# DevTrellis — Architecture Steering
_Kiroween 2026_

## Stack
- **Server:** Node.js, Express 5, EJS, CommonJS modules
- **Mobile:** Flutter, Dart
- **Database:** Supabase PostgreSQL, Supabase Auth
- **Validation:** Zod
- **Security:** Helmet, express-rate-limit, CORS origin allowlist
- **Testing:** Node.js built-in `node:test`, Flutter `flutter_test`

## Module Structure
Every domain lives in `server/src/modules/<domain>/` and exports: `router.js`, `controller.js`, `service.js`, `schema.js`. Modules do not import each other's internals.

Shared services live in `server/src/services/`: `aiProvider.js`, `diagnosticsEngine.js`, `logger.js`.

## API Contract
- Base path: `/api/v1/`
- All protected routes require `Authorization: Bearer <supabase_access_token>`
- Success envelopes: `{ data }` or `{ data, meta }` for lists
- Error envelopes: `{ error: { code, message, details } }`
- Pagination: `?page=1&limit=20`

## Security Rules (non-negotiable)
1. Never execute submitted source code on the server.
2. Never expose `SUPABASE_SERVICE_ROLE_KEY` or `AI_API_KEY` in any HTTP response or EJS template.
3. Every protected route calls `authMiddleware` and every service query filters by `user_id = req.user.id`.
4. All inputs validated with Zod before any business logic.
5. Use `<%= %>` (HTML-escaped) for all user content in EJS. Never use `<%-` for user data.
6. Supabase RLS policies must mirror server-side ownership checks.

## Diagnostics Engine Contract
- Stage order: rule matching → stack parse → rule explanation → AI enhancement (optional) → merge.
- Always returns a result. Never throws to the caller.
- `confidence` field: `"rule"` if AI was not used or failed, `"ai"` if AI enhanced the result.
- AI call timeout: 10 seconds. On timeout, return rule result.

## AI Provider
- Interface: `async complete(prompt, options) → { text, model, tokens }`
- Provider selected by `AI_PROVIDER` env var: `openai`, `anthropic`, `gemini`, or `none`.
- `AIUnavailableError` is caught by callers; never propagates as a 5xx to the client.

## Database Rules
- UUID primary keys everywhere.
- All foreign keys have explicit `REFERENCES` with `ON DELETE` behaviour.
- RLS enabled on all user-data tables.
- Use Supabase JS client parameterised queries. No string-interpolated SQL.
