# DevTrellis — Implementation Tasks
_Version 1.2 — Kiroween 2026_

Tasks are ordered for execution. Each task has a clear definition of done. Do not begin implementation without human review of the architecture documents.

---

## Phase 0 — Foundation

### TASK-001: Repository & Environment Setup
**Priority:** Critical  
**Depends on:** None

- Create `.gitignore` covering `node_modules/`, `.env`, `*.log`, Flutter build artifacts.
- Create `server/.env.example` with all required env vars documented.
- Add `LICENSE` (MIT).
- Add root `README.md` with project description and local dev instructions.
- Create `database/migrations/` directory.
- Create `docs/api/` directory.

**Definition of done:** `git status` shows a clean, well-structured repository skeleton with no secrets.

---

### TASK-002: Server Project Configuration
**Priority:** Critical  
**Depends on:** TASK-001

- Add `start`, `dev` (nodemon), and `test` scripts to `server/package.json`.
- Create `server/src/config/env.js`: reads and validates all required env vars at startup; throws if any are missing.
- Create `server/src/config/supabase.js`: exports a single Supabase service-role client.
- Create `server/src/services/logger.js`: structured JSON logger.
- Create `server/src/app.js`: Express app factory with helmet, cors, json parser, requestLogger, rateLimiters.
- Create `server/index.js`: imports app, starts server, logs port.

**Definition of done:** `npm run dev` starts without errors; `GET /health` returns `{ status: 'ok' }`.

---

### TASK-003: Database Migrations
**Priority:** Critical  
**Depends on:** TASK-001

- Write `database/migrations/001_initial_schema.sql` (all tables, indexes, triggers per schema doc).
- Write `database/migrations/002_rls_policies.sql` (all RLS policies per schema doc).
- Write `database/migrations/003_seed_learning_paths.sql` (at least 3 learning paths, 2 technologies).
- Write `database/migrations/004_seed_challenges.sql` (at least 5 challenges per path).
- Document migration execution instructions in `docs/database-setup.md`.

**Definition of done:** Migrations run successfully against a fresh Supabase project; all tables visible in Supabase dashboard with correct columns and policies.

---

## Phase 1 — Auth & Profile

### TASK-004: Auth Middleware
**Priority:** Critical  
**Depends on:** TASK-002, TASK-003

- Create `server/src/middleware/auth.js`: extracts Bearer token, calls `supabase.auth.getUser()`, attaches `req.user`, returns 401 on failure.
- Create `server/src/middleware/validate.js`: factory function wrapping Zod `safeParse`; returns 400 with field details on failure.
- Create `server/src/middleware/rateLimiter.js`: exports `globalLimiter` and `authLimiter`.
- Create `server/src/middleware/errorHandler.js`: centralised Express error handler mapping errors to standard envelope.

**Definition of done:** Auth middleware unit test: valid token passes, missing token returns 401, expired token returns 401.

---

### TASK-005: Auth & Profile Module
**Priority:** Critical  
**Depends on:** TASK-004

- Create `server/src/modules/auth/schema.js`: Zod schemas for register and login bodies.
- Create `server/src/modules/auth/service.js`: `register()`, `login()`, `getProfile()`, `updateProfile()`.
- Create `server/src/modules/auth/controller.js`: thin HTTP handlers calling service.
- Create `server/src/modules/auth/router.js`: mounts POST `/register`, POST `/login`, GET `/profile` (protected), PATCH `/profile` (protected).

**Definition of done:**  
- POST `/api/v1/auth/register` creates a Supabase user and profile row.  
- POST `/api/v1/auth/login` returns a valid JWT.  
- GET `/api/v1/profile` returns the authenticated user's profile.  
- PATCH `/api/v1/profile` updates and returns the updated profile.

---

## Phase 2 — Learning & Challenges

### TASK-006: Learning Module
**Priority:** High  
**Depends on:** TASK-005

- Implement `learning` module (router, controller, service, schema).
- Endpoints: GET `/learning-paths`, GET `/learning-paths/:id`, POST `/learning-paths/:id/enrol`, DELETE `/learning-paths/:id/enrol`.
- Service joins `enrolments` to report `enrolled: true/false` for the authenticated user.
- Challenge list within a path is ordered by `order_index`.

**Definition of done:**  
- Learning paths list returns seeded data with correct `enrolled` flag.  
- Enrolment creates a row; duplicate enrolment returns 409.  
- Delete enrolment removes the row.

---

### TASK-007: Challenges Module
**Priority:** High  
**Depends on:** TASK-006

- Implement `challenges` module.
- Endpoints: GET `/challenges`, GET `/challenges/:id`.
- Service joins `progress` to report `completionStatus` per challenge for the authenticated user.
- Support query filters: `learningPathId`, `difficulty`, `technology`.

**Definition of done:**  
- Challenge list returns seeded data with correct pagination and filters.  
- Challenge detail includes requirements, example inputs, expected outputs, hints.

---

### TASK-008: Submissions Module
**Priority:** High  
**Depends on:** TASK-007

- Implement submission routes within the `challenges` module.
- Endpoints: POST `/submissions`, GET `/submissions`, GET `/submissions/:id`, PATCH `/submissions/:id/complete`.
- POST creates the submission record and immediately calls `diagnosticsEngine.analyze()` synchronously within the request. Apply a 15-second overall timeout via `Promise.race`. On timeout or engine error, save the submission with `diagnostic_status = 'analysis_failed'` and return the partial result with an `analysis_failed` indicator — do not return a 500.
- POST response always includes both `diagnosticStatus` and `challengeStatus` fields plus the `diagnostic` object with `diagnosticLimitation`.
- `diagnostic_status` is set by the engine result only. It is never inferred from business logic.
- `challenge_status` defaults to `needs_improvement`. Only the developer can change it to `completed` via PATCH `/submissions/:id/complete`.
- After analysis, upsert the `progress` record with the latest `diagnostic_status` and update skill records.
- Source code is stored as plain text — never executed.

**Definition of done:**
- POST `/submissions` returns 201 with `diagnosticStatus` and full `diagnostic` object.
- A submission with no matched error rules returns `diagnosticStatus = clean`, not `passed`.
- A submission timeout returns `diagnosticStatus = analysis_failed` with a 201, not a 500.
- PATCH `/submissions/:id/complete` sets `challengeStatus = completed`; re-applying it returns 200 (idempotent).
- GET `/submissions/:id` for another user's submission returns 403.
- No path in the codebase calls `eval`, `exec`, `spawn`, or `vm` on submitted source code.

---

## Phase 3 — Diagnostics Engine

### TASK-009: Rule Sets
**Priority:** High  
**Depends on:** TASK-002

- Create `server/src/modules/diagnostics/rules/generic.js`: 10+ rules for common patterns (null reference, syntax error patterns, undefined variable patterns).
- Create `server/src/modules/diagnostics/rules/javascript.js`: 15+ JS-specific rules (TypeError patterns, ReferenceError, Promise/async misuse, `eval` usage, `==` vs `===`).
- Create `server/src/modules/diagnostics/rules/python.js`: 10+ Python-specific rules (IndentationError, AttributeError, ImportError, etc.).
- Create `server/src/modules/diagnostics/rules/dart.js`: 10+ Dart-specific rules (null safety, type mismatches, Future/async patterns).
- Each rule object: `{ id, category, severity, match(input), explanation, suggestedFix, correctiveExample }`.

**Definition of done:** Each rule file exports an array; `match()` functions are pure and covered by unit tests.

---

### TASK-010: Diagnostics Engine Service
**Priority:** High  
**Depends on:** TASK-009

- Create `server/src/services/diagnosticsEngine.js` implementing the 5-stage pipeline described in architecture §7.
- Stage 1: load rules for given language + generic; run `match()` against input.
- Stage 2: parse stack trace frames with regex.
- Stage 3: build `RuleResult` from matched rules (highest severity first). If no rules match, `diagnostic_status = 'clean'`.
- Stage 4: if `AI_PROVIDER` is configured, call `aiProvider.complete()` with structured prompt; on any failure, timeout, or `AIUnavailableError`, skip the stage silently. AI output may only supplement explanation text — it must not alter `diagnostic_status`, `matched_rules`, or `parsedFrames`.
- Stage 5: merge results, set `confidence = 'ai'` if AI succeeded, `'rule'` otherwise.
- Always include `diagnosticLimitation` in the returned object.
- Exported function: `async analyze(input) → DiagnosticResult`. Must never throw to the caller; wrap the entire pipeline in try/catch and return `diagnostic_status = 'analysis_failed'` on unexpected error.

**Definition of done:**
- `analyze()` with no AI provider configured returns a rule-based result in < 500 ms.
- `analyze()` with unknown language falls back to generic rules.
- `analyze()` on internal exception returns `{ diagnostic_status: 'analysis_failed', … }` without throwing.
- AI stage failure does not alter `diagnostic_status`; only the rule engine sets that field.
- `diagnosticLimitation` is present on every returned object.
- Unit tests cover: rule match, no-match (clean), stack parse, AI skip on unavailable, exception path.

---

### TASK-011: Diagnostics Module
**Priority:** High  
**Depends on:** TASK-010

- Implement `diagnostics` module (router, controller, service, schema).
- Endpoints: POST `/diagnostics/analyze`, GET `/diagnostics/history`.
- POST calls `diagnosticsEngine.analyze()`, persists result to `diagnostics` table.
- Skill records updated via `skillService.updateScore(userId, language, resultScore)`.

**Definition of done:**  
- POST `/diagnostics/analyze` returns a valid DiagnosticResult within 1 second (no AI).  
- GET `/diagnostics/history` returns paginated results for the authenticated user only.

---

### TASK-012: AI Provider Abstraction
**Priority:** Medium  
**Depends on:** TASK-010

- Create `server/src/services/aiProvider.js` with the `complete(prompt, options)` interface.
- Implement `none` mode (throws `AIUnavailableError`). This is the default when `AI_PROVIDER` is unset.
- Implement `openai` mode using native `fetch` to the Chat Completions API (no SDK dependency).
- 10-second timeout on AI calls; on timeout throw `AIUnavailableError`.
- Structure prompts for diagnostics: include language, error message, code (truncated to 2,000 chars), matched rules → request a JSON object with `enhancedExplanation` and `additionalSuggestion` fields only.
- Document how to add a new provider in a code comment at the top of the file.
- The application must function fully and correctly when `AI_PROVIDER` is unset or set to `none`. No feature should degrade beyond the AI enhancement itself.

**Definition of done:**
- With `AI_PROVIDER` unset, the entire application starts and all endpoints respond correctly.
- With `AI_PROVIDER=none`, `complete()` throws `AIUnavailableError`; diagnostics engine returns a rule result with `confidence = 'rule'`.
- AI failure never produces a 5xx response; the client always receives a valid diagnostic result.
- Manual test with `AI_PROVIDER=openai` and a valid key returns an enriched explanation (no CI key required).

---

## Phase 4 — Code Review

### TASK-013: Code Review Module
**Priority:** Medium  
**Depends on:** TASK-010

- Create review rule sets in `server/src/modules/reviews/rules/`.
- Implement `reviews` module (router, controller, service, schema).
- Endpoints: POST `/reviews`, GET `/reviews`, GET `/reviews/:id`.
- POST applies review rules (readability, patterns, maintainability, security), optionally enhances with AI.
- Persist to `code_reviews` table.

**Definition of done:**  
- POST `/reviews` returns structured review output.  
- GET `/reviews/:id` for another user's review returns 403.

---

## Phase 5 — Analytics

### TASK-014: Analytics & Progress Module
**Priority:** Medium  
**Depends on:** TASK-011

- Create `server/src/modules/analytics/categorySkillMap.js`: maps error categories to skill names.
- Implement skill score upsert logic in `server/src/services/skillService.js`. Use `diagnostic_status` as the input signal, not a pass/fail flag. Neutral score (0.5) is applied for `analysis_failed`.
- Implement `analytics` module (router, controller, service).
- Endpoints: GET `/progress`, GET `/analytics/overview`.
- Overview computes: total completed challenges, streak, skill progress estimates, top error categories, recommendation.
- In all responses, skill data is returned under `skillProgress` with an `estimatedProgress` numeric field and a `label` string. The `label` must state that the value is an estimate, not a measurement.
- Streak: count consecutive UTC calendar days with at least one submission.

**Definition of done:**
- GET `/analytics/overview` returns all required fields including `skillProgress` with per-entry `label`.
- Skill score is 0.5 (neutral) after one `analysis_failed` submission from a 0.5 baseline.
- Skill score updates after each submission and diagnostic (integration test).
- GET `/progress` returns `needs_improvement` and `completed` values, never `in_progress` or `passed`.

---

## Phase 6 — Web Interface

### TASK-015: EJS Layout System & Design Tokens
**Priority:** High  
**Depends on:** TASK-005

- Create `server/views/layouts/main.ejs`: base HTML shell with nav, footer.
- Create `server/views/partials/`: nav, flash messages, loading spinner.
- Create `server/public/css/tokens.css`: design tokens (charcoal backgrounds, electric violet, cyan, Inter, spacing scale).
- Create `server/public/css/base.css`: reset, typography, utility classes.
- Create `server/public/css/components.css`: button, card, badge, form, table, modal components.
- All EJS templates use `<%= %>` for user content (HTML-escaped).

**Definition of done:** Visual inspection of base layout in browser; passes WCAG AA contrast check on primary text.

---

### TASK-016: Auth Web Pages
**Priority:** High  
**Depends on:** TASK-015

- Create `server/views/pages/login.ejs` and `register.ejs`.
- Create `server/routes/views.js`: mounts SSR page routes.
- Browser-side `server/public/js/auth.js`: handles form submit → POST to `/api/v1/auth/login` → stores token in `localStorage` → redirects to dashboard.
- Implement guest-only middleware for login/register pages (redirect to dashboard if already authenticated).

**Definition of done:** A user can register and log in from the browser; session persists on refresh.

---

### TASK-017: Dashboard & Profile Web Pages
**Priority:** High  
**Depends on:** TASK-016

- `views/pages/dashboard.ejs`: overview cards, skill scores, top error categories, recommendation.
- `views/pages/profile.ejs`: display and edit profile form.
- Browser-side JS fetches `/api/v1/analytics/overview` and renders into template.

**Definition of done:** Dashboard loads and displays real data after login.

---

### TASK-018: Learning Paths & Challenge Web Pages
**Priority:** High  
**Depends on:** TASK-017

- `views/pages/learning-paths.ejs`: grid of paths with enrol/withdraw.
- `views/pages/learning-path-detail.ejs`: challenge list with progress indicators using `needs_improvement` / `completed` labels.
- `views/pages/challenge-detail.ejs`: full challenge view with code editor (CodeMirror or plain `<textarea>`).
- `views/pages/submission-result.ejs`: display `diagnosticStatus`, explanation, suggested fix. Always render `diagnosticLimitation` as a clearly labelled disclaimer box. Provide a "Mark as Complete" button that calls PATCH `/submissions/:id/complete` — do not auto-complete on `clean` status.

**Definition of done:** Full challenge submission workflow works end-to-end in browser. `diagnosticLimitation` disclaimer is always visible on the result page. "Mark as Complete" updates the UI without a page reload.

---

### TASK-019: Debugging Workspace & Code Review Web Pages
**Priority:** Medium  
**Depends on:** TASK-017

- `views/pages/debug.ejs`: code + error input form → POST `/api/v1/diagnostics/analyze` → display result.
- `views/pages/diagnostic-history.ejs`: paginated diagnostic history.
- `views/pages/review.ejs`: code review submission and result.

**Definition of done:** Standalone debug workflow and code review work end-to-end in browser.

---

### TASK-020: Progress & Analytics Web Pages
**Priority:** Medium  
**Depends on:** TASK-019

- `views/pages/progress.ejs`: table of completed challenges.
- `views/pages/analytics.ejs`: skill score chart (HTML Canvas or CSS bars), error category breakdown, streak display.

**Definition of done:** Analytics page renders with real user data.

---

## Phase 7 — Flutter Client

### TASK-021: Flutter Project Configuration
**Priority:** High  
**Depends on:** TASK-005

- Update `pubspec.yaml`: set app name to `devtrellis`, update description, set SDK constraint to latest stable Flutter 3.x (not beta).
- Add dependencies: `http`, `flutter_secure_storage`, `provider` (or `riverpod`), `go_router`.
- Create `mobile/lib/core/api/api_client.dart`: base URL config, auth header injection, 401 → silent refresh → retry once → redirect to login, structured error parsing.
- Create `mobile/lib/core/auth/auth_provider.dart`: holds auth state, exposes `login`, `logout`, `refresh`.
- Create `mobile/lib/core/models/`: Dart model classes for `Profile`, `LearningPath`, `Challenge`, `Submission` (with `diagnosticStatus`, `challengeStatus`, `diagnostic.diagnosticLimitation`), `DiagnosticResult`, `AnalyticsOverview` (with `skillProgress` list using `estimatedProgress` and `label`).
- `ApiClient` is the only class that makes HTTP calls. All other code calls `ApiClient`.

**Definition of done:** `flutter pub get` succeeds with stable SDK; `ApiClient` and all model classes compile; widget test for model parsing passes.

---

### TASK-022: Flutter Auth Screens
**Priority:** High  
**Depends on:** TASK-021

- Login screen: email + password → `POST /api/v1/auth/login` → store tokens securely → navigate to home.
- Register screen: email + password → `POST /api/v1/auth/register`.
- Route guard: unauthenticated users redirected to login.

**Definition of done:** Login and register work on Android or iOS emulator against the running server.

---

### TASK-023: Flutter Core Screens
**Priority:** High  
**Depends on:** TASK-022

- Home/dashboard screen: analytics overview with `skillProgress` shown as "Estimated progress" bars and `label` text beneath each bar.
- Learning paths screen: list with enrol button.
- Challenge detail screen: view challenge with requirements, example inputs, expected outputs, hints + code text field + submit button.
- Submission result screen: display `diagnosticStatus`, `diagnostic.explanation`, `diagnostic.suggestedFix`, and `diagnostic.diagnosticLimitation` as a clearly labelled disclaimer. Include a "Mark as Complete" button that calls PATCH `/submissions/:id/complete`.
- Diagnostic history screen: paginated list showing `diagnosticStatus` for each entry.

**Definition of done:**
- All essential mobile workflows complete end-to-end against the running server.
- `diagnosticLimitation` text is visible on the submission result screen.
- "Mark as Complete" calls the endpoint and updates the UI; `clean` status alone does not trigger it automatically.

---

## Phase 8 — Testing

### TASK-024: Server Unit Tests
**Priority:** High  
**Depends on:** TASK-011

- Use Node.js built-in `node:test` runner.
- Tests for: auth middleware, Zod validation schemas, diagnostics engine rule matching, stack trace parser, skill score formula, pagination helper.
- Target: > 80% coverage of `src/services/` and `src/middleware/`.

**Definition of done:** `npm test` passes with no failures; coverage report generated.

---

### TASK-025: API Integration Tests
**Priority:** Medium  
**Depends on:** TASK-024

- Integration tests for each API endpoint: success path, validation failure, auth failure, ownership failure.
- Use a test Supabase project or mock the Supabase client.
- **Every ownership-enforced endpoint must have a cross-user access test asserting a 403 response.** This is a security requirement (SEC-12), not optional.
- Test the submission timeout path: mock the diagnostics engine to exceed 15 seconds; assert 201 with `diagnosticStatus = 'analysis_failed'`.
- Test that `AI_PROVIDER=none` produces a valid diagnostic result on every analysis endpoint.
- Test file: `server/tests/integration/`.

**Definition of done:** All endpoints have happy-path, validation-failure, auth-failure, and cross-user 403 tests. `AI_PROVIDER` unset is covered. `npm test` passes.

---

### TASK-026: Flutter Widget Tests
**Priority:** Medium  
**Depends on:** TASK-023

- Widget tests for: login form validation, challenge detail render, diagnostic result render.
- Mock `ApiClient` to avoid network calls.

**Definition of done:** `flutter test` passes with no failures.

---

## Phase 9 — Polish & Deployment

### TASK-027: Responsive Design Review
**Priority:** Medium  
**Depends on:** TASK-020

- Test all web pages at 375px, 768px, 1280px breakpoints.
- Fix layout issues: navigation collapse, card grids, code editor overflow.
- Verify keyboard accessibility: tab order, focus rings, form labels.

**Definition of done:** No horizontal scroll at 375px; primary interactive elements reachable by keyboard.

---

### TASK-028: Deployment Configuration
**Priority:** High  
**Depends on:** TASK-025

- Create `server/Procfile` or `fly.toml` for deployment target (Fly.io or Render).
- Document all required environment variables in `docs/deployment.md`.
- Confirm CORS origin list matches the deployed domain.
- Confirm Supabase Auth `Site URL` and redirect URLs match the deployed domain.

**Definition of done:** Application deploys and is accessible at a public URL.

---

### TASK-029: Demonstration Video Script
**Priority:** Medium  
**Depends on:** TASK-028

- Write a demonstration script covering:
  1. Register and log in.
  2. Select a learning path and enrol.
  3. Open a challenge and submit code.
  4. View diagnostic result and improvement recommendation.
  5. Use the debugging workspace for a standalone error.
  6. View the analytics dashboard.
  7. Demonstrate the same workflow from the Flutter client.
- Note: recording is out of scope for Kiro; script only.

**Definition of done:** Script reviewed; all 7 demonstration steps are achievable with the implemented features.

---

## Task Dependency Graph

```
TASK-001 ──► TASK-002 ──► TASK-004 ──► TASK-005
          └► TASK-003               │
                                    ├► TASK-006 ──► TASK-007 ──► TASK-008
                                    │
                                    └► TASK-015 ──► TASK-016 ──► TASK-017
                                                               ├► TASK-018
                                                               └► TASK-019 ──► TASK-020

TASK-002 ──► TASK-009 ──► TASK-010 ──► TASK-011 ──► TASK-014
                                    └► TASK-012
                                    └► TASK-013

TASK-005 ──► TASK-021 ──► TASK-022 ──► TASK-023

TASK-011 ──► TASK-024 ──► TASK-025
TASK-023 ──► TASK-026

TASK-020 ──► TASK-027
TASK-025 ──► TASK-028 ──► TASK-029
```
