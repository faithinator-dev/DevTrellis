# DevTrellis — Architecture Design
_Version 1.2 — Kiroween 2026_

---

## 1. System Overview

DevTrellis is a **modular monolith**. All server-side logic lives in a single Node.js/Express process partitioned into self-contained domain modules. This avoids distributed-systems complexity while keeping the codebase navigable. Modules are separated by directory, have explicit public interfaces, and do not import each other's internals.

```
┌────────────────────────────────────────────────────────────────┐
│  Clients                                                       │
│  ┌─────────────────────┐  ┌──────────────────────────────────┐ │
│  │  Web (EJS + JS/CSS) │  │  Flutter Companion App           │ │
│  │  Express SSR views  │  │  Dart HTTP client                │ │
│  └────────┬────────────┘  └──────────────┬───────────────────┘ │
└───────────┼──────────────────────────────┼─────────────────────┘
            │  HTTPS + JWT                 │  HTTPS + JWT
            ▼                              ▼
┌────────────────────────────────────────────────────────────────┐
│  Express Application  (server/)                                │
│                                                                │
│  ┌──────────────┐  ┌──────────────┐  ┌────────────────────┐  │
│  │  Middleware  │  │  API Router  │  │  View Router (EJS) │  │
│  │  helmet cors │  │  /api/v1/…   │  │  /  /dashboard …   │  │
│  │  rate-limit  │  └──────┬───────┘  └────────────────────┘  │
│  │  auth-verify │         │                                    │
│  └──────────────┘         ▼                                    │
│                   ┌───────────────────────────────────────┐   │
│                   │  Domain Modules                        │   │
│                   │  auth │ learning │ challenges │        │   │
│                   │  diagnostics │ reviews │ analytics     │   │
│                   └───────────────────────────────────────┘   │
│                                   │                            │
│                   ┌───────────────▼───────────────────────┐   │
│                   │  Shared Services                       │   │
│                   │  supabaseClient │ aiProvider │         │   │
│                   │  diagnosticsEngine │ logger            │   │
│                   └───────────────────────────────────────┘   │
└──────────────────────────────┬─────────────────────────────────┘
                               │  Supabase JS SDK
                               ▼
┌──────────────────────────────────────────────────────────────┐
│  Supabase (hosted)                                           │
│  PostgreSQL  │  Auth (JWT)  │  Row Level Security            │
└──────────────────────────────────────────────────────────────┘
                               │  optional HTTPS
                               ▼
┌──────────────────────────────────────────────────────────────┐
│  External AI Provider  (OpenAI / Anthropic / Gemini / none)  │
│  Server-side only. Key never leaves the server process.      │
└──────────────────────────────────────────────────────────────┘
```

---

## 2. Domain Boundaries

Each domain module lives under `server/src/modules/<domain>/` and exports exactly:

```
<domain>/
  router.js       — Express Router; mounts HTTP handlers
  controller.js   — Thin HTTP layer: validate req → call service → send res
  service.js      — Business logic; calls supabaseClient and shared services
  schema.js       — Zod validation schemas for this domain's inputs
  (rules.js)      — Diagnostic/review rule sets where applicable
```

Modules **never import from each other's service or schema layers**. Cross-domain data needs go through the shared `supabaseClient` or are passed as arguments from a coordinating controller.

| Module | Responsibility |
|--------|----------------|
| `auth` | Profile read/update. JWT verification middleware lives in `middleware/auth.js`. |
| `learning` | Learning path catalogue, enrolment, next-challenge recommendation. |
| `challenges` | Challenge CRUD (read), submission creation, submission history. |
| `diagnostics` | Standalone debug analysis, analysis triggered by submissions, diagnostic history. |
| `reviews` | Code review requests and history. |
| `analytics` | Progress overview, skill scores, error-category aggregation, recommendations. |

---

## 3. Request Lifecycle

```
Incoming request
  │
  ├─► helmet() → sets security headers
  ├─► cors() → enforces origin allowlist
  ├─► express.json() → parses body
  ├─► requestLogger() → assigns requestId, logs entry
  ├─► globalRateLimiter() → 100 req / 15 min per IP
  │
  ├─► [protected routes only]
  │     └─► authMiddleware() → verifies JWT → attaches req.user
  │
  ├─► domainRouter → controller
  │     ├─► zodValidate(schema) → 400 on failure
  │     ├─► service call
  │     │     ├─► supabaseClient query
  │     │     └─► [optional] aiProvider call with fallback
  │     └─► res.json(payload)
  │
  └─► errorHandler() → structured JSON error
```

---

## 4. Shared Services

### 4.1 `supabaseClient`
A single Supabase JS client instance initialised with `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. Service-role key bypasses RLS for server-to-server operations (the server enforces ownership itself). **Never exposed to clients.**

### 4.2 `aiProvider`
An abstraction layer with a single async interface:

```js
// services/aiProvider.js
async function complete(prompt, options = {}) → { text, model, tokens }
```

Internally checks `AI_PROVIDER` env var:
- `openai` → OpenAI Chat Completions
- `anthropic` → Anthropic Messages
- `gemini` → Google Gemini
- `none` / unset → throws `AIUnavailableError`

The diagnostics engine and review engine catch `AIUnavailableError` and return rule-based results.

### 4.3 `diagnosticsEngine`
Deterministic first, AI second. See §7.

### 4.4 `logger`
Thin wrapper around `console` writing JSON lines to stdout:

```json
{ "ts": "ISO8601", "level": "info", "requestId": "uuid", "userId": "uuid|null", "msg": "...", "ctx": {} }
```

---

## 5. Authentication Flow

```
Client                     Server                        Supabase Auth
  │                           │                               │
  │── POST /api/v1/auth/login ─►                              │
  │   { email, password }     │── signInWithPassword ────────►│
  │                           │◄── { session: { access_token, │
  │                           │      refresh_token, user } } ─│
  │◄── 200 { token, user } ───│                               │
  │                           │                               │
  │── GET /api/v1/profile ────►                               │
  │   Authorization: Bearer   │── auth.getUser(token) ───────►│
  │                           │◄── { user } ──────────────────│
  │                           │── SELECT profiles WHERE id=…  │
  │◄── 200 { profile } ───────│                               │
```

**JWT verification** in `authMiddleware`:
1. Extract `Bearer <token>` from `Authorization` header.
2. Call `supabase.auth.getUser(token)` — Supabase validates the JWT signature.
3. Attach `req.user = { id, email }`.
4. Any failure → `401 Unauthorized`.

The server **never** signs its own JWTs. Supabase Auth is the sole identity provider.

---

## 6. Web vs. Flutter Routing

| Route type | Web (EJS SSR) | Flutter |
|------------|---------------|---------|
| Landing / marketing | `GET /` | N/A |
| Auth pages | `GET /login`, `GET /register` | Native Flutter screens |
| App pages | `GET /dashboard`, `/challenges`, etc. | Native Flutter screens |
| Data | `GET /api/v1/…` | `GET /api/v1/…` |

The EJS views are thin shells: they render an authenticated page frame and delegate data loading to the same `/api/v1/` endpoints via browser `fetch`. This keeps the API as the single source of truth for both clients.

---

## 7. Diagnostics Engine Design

The engine never executes code. It applies a pipeline of static text analyses.

```
Input: { code?, errorMessage?, stackTrace?, language }
         │
         ▼
┌─────────────────────────────────────────────────────┐
│  Stage 1 — Error Pattern Matching                   │
│  Regex/string rules keyed by language               │
│  Returns: [{ ruleId, category, severity, match }]   │
└─────────────────────────────┬───────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────┐
│  Stage 2 — Stack Trace Parser                       │
│  Extracts: file, line, function from trace          │
│  Returns: [{ frame }]                               │
└─────────────────────────────┬───────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────┐
│  Stage 3 — Rule-Based Explanation Builder           │
│  Maps matched rules → human explanation + fix hint  │
│  Returns: RuleResult (always present)               │
└─────────────────────────────┬───────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────┐
│  Stage 4 — AI Enhancement (optional)                │
│  Wraps RuleResult + raw input → prompt → AI call    │
│  On AIUnavailableError or timeout → skip stage      │
│  AI supplements explanation only; never replaces    │
│  or suppresses the rule result                      │
│  Returns: AIResult | null                           │
└─────────────────────────────┬───────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────┐
│  Stage 5 — Result Merger                            │
│  AI result supplements (not replaces) rule result   │
│  confidence = "ai" if AI succeeded, "rule" if not   │
│  diagnostic_status always set by rule engine        │
└─────────────────────────────────────────────────────┘

Output: DiagnosticResult {
  diagnostic_status,       -- 'clean' | 'issues_found' | 'analysis_failed'
  error_category,
  severity,
  explanation,
  suggested_fix,
  corrective_example,
  diagnostic_limitation,   -- plain-language statement of what static analysis cannot determine
  confidence,              -- 'rule' | 'ai'
  matched_rules[],
  parsed_frames[]
}
```

`diagnostic_status` values:

| Value | Meaning |
|-------|---------|
| `clean` | No known error patterns matched. Does not assert correctness. |
| `issues_found` | One or more rules matched; details in `matched_rules`. |
| `analysis_failed` | The engine could not complete (timeout, internal error). Result is partial. |

`diagnosticLimitation` is always present. Example text:
> "This analysis detects known error patterns in the submitted text. It does not execute your code or verify that it produces correct results."

**Rule sets** live in `modules/diagnostics/rules/` as individual JS files per language:
- `javascript.js`, `python.js`, `dart.js`, `generic.js`

Each rule file exports an array of rule objects:

```js
{
  id: 'JS_UNDEFINED_IS_NOT_A_FUNCTION',
  category: 'TypeError',
  severity: 'error',
  match: (input) => /is not a function/i.test(input.errorMessage),
  explanation: 'You are calling a value that is not a function …',
  suggestedFix: 'Check that the variable holds a function …',
  correctiveExample: 'const fn = () => {}; fn();'
}
```

The engine is **synchronous for rule stages** (guaranteed < 500 ms) and **async for AI stage** (bounded by a 10-second timeout). The submission POST handler applies a 15-second overall timeout; if exceeded, `diagnostic_status = analysis_failed` is returned.

---

## 8. Skill Score Update Model

Triggered after every analysed submission or standalone diagnostic. Scores are stored as estimated skill-progress indicators and must not be presented as definitive measurements of programming ability. All API responses and UI copy use this label.

```
skill_name    = derived from challenge.technology or detected language
result_score  = 1.0 if diagnostic_status = 'clean'
              = 0.0 if diagnostic_status = 'issues_found'
              = 0.5 if diagnostic_status = 'analysis_failed'  (neutral; no penalty for engine failure)

new_score = ROUND(old_score * 0.8 + result_score * 0.2, 4)
```

An upsert is performed on `skill_records (user_id, skill_name)`. On first record, `old_score = 0.5` (neutral baseline). `sample_count` increments by 1 on each update so the UI can communicate the sample basis behind the estimate.

---

## 9. Recommendation Logic

Runs in `analytics` service, called when fetching the overview or progress endpoints.

```
1. Aggregate diagnostic history (last 30 days) → top error_category by count.
2. Map error_category → skill_name (lookup table in analytics/categorySkillMap.js).
3. Find learning paths tagged with that skill_name.
4. Among enrolled paths: recommend the first incomplete challenge.
5. Among un-enrolled paths: recommend the highest-rated path for that skill.
6. Fallback: return the globally most-popular challenge by submission count.
```

---

## 10. Security Policies (Implementation Detail)

| Policy | Implementation |
|--------|----------------|
| Input validation | Zod `safeParse` in every controller; return `400` with field errors on failure. |
| Ownership check | Service layer filters all queries with `user_id = req.user.id`. `req.user.id` is always taken from the verified JWT, never from request body or query parameters. |
| Client user ID rejection | Any client-supplied `userId` field in a request body or query param is ignored for ownership decisions. Only `req.user.id` from the JWT is used. |
| Code not executed | Submission `source_code` is stored as text; diagnostics engine reads it as a string only. No `eval`, `exec`, `spawn`, `fork`, or `vm` module usage on submitted content. |
| Secret management | `SUPABASE_SERVICE_ROLE_KEY`, `AI_API_KEY` only in `.env`; never in source, responses, or logs. |
| Rate limiting | `express-rate-limit`: global `WindowMs=15*60*1000, max=100`; auth routes `max=10`. |
| SQL injection | Supabase JS client uses parameterised queries; no `rpc` with raw string interpolation. |
| XSS in EJS | `<%= %>` (escaped) used for all user data; `<%- %>` only for pre-sanitised system content. |
| CORS | `origin` env var list; credentials mode allowed for same-domain fetch. |
| File uploads | No file upload endpoints in MVP. |
| Cross-user access tests | Every ownership-enforced endpoint has an integration test asserting 403 when accessed by a different authenticated user. |

---

## 11. Error Response Contract

All errors from the API follow this envelope:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable description",
    "details": [ { "field": "email", "message": "Invalid email" } ]
  }
}
```

Standard error codes:

| Code | HTTP Status |
|------|-------------|
| `VALIDATION_ERROR` | 400 |
| `UNAUTHORIZED` | 401 |
| `FORBIDDEN` | 403 |
| `NOT_FOUND` | 404 |
| `CONFLICT` | 409 |
| `RATE_LIMITED` | 429 |
| `INTERNAL_ERROR` | 500 |
| `AI_UNAVAILABLE` | 200 (graceful; rule result returned) |

---

## 12. Directory Structure (Target)

```
devtrellis/
├── .kiro/
│   ├── specs/devtrellis/           ← this document
│   └── steering/
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   │   ├── env.js              ← validates required env vars at startup
│   │   │   └── supabase.js         ← single Supabase client instance
│   │   ├── middleware/
│   │   │   ├── auth.js             ← JWT verification
│   │   │   ├── errorHandler.js     ← centralised error handler
│   │   │   ├── rateLimiter.js      ← global + auth limiters
│   │   │   ├── requestLogger.js    ← structured JSON logging
│   │   │   └── validate.js         ← Zod validation factory
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   │   ├── router.js
│   │   │   │   ├── controller.js
│   │   │   │   ├── service.js
│   │   │   │   └── schema.js
│   │   │   ├── learning/
│   │   │   ├── challenges/
│   │   │   ├── diagnostics/
│   │   │   │   └── rules/
│   │   │   │       ├── javascript.js
│   │   │   │       ├── python.js
│   │   │   │       ├── dart.js
│   │   │   │       └── generic.js
│   │   │   ├── reviews/
│   │   │   └── analytics/
│   │   ├── services/
│   │   │   ├── aiProvider.js       ← provider abstraction
│   │   │   ├── diagnosticsEngine.js
│   │   │   └── logger.js
│   │   └── app.js                  ← Express app factory
│   ├── views/                      ← EJS templates
│   │   ├── layouts/
│   │   ├── pages/
│   │   └── partials/
│   ├── public/
│   │   ├── css/
│   │   ├── js/
│   │   └── assets/
│   ├── tests/
│   │   ├── unit/
│   │   └── integration/
│   ├── .env.example
│   └── package.json
│
├── mobile/
│   └── lib/
│       ├── main.dart
│       ├── core/
│       │   ├── api/                ← HTTP client, interceptors
│       │   ├── auth/               ← auth state, token storage
│       │   └── models/             ← shared Dart model classes
│       ├── features/
│       │   ├── auth/
│       │   ├── learning/
│       │   ├── challenges/
│       │   ├── diagnostics/
│       │   └── analytics/
│       └── shared/
│           ├── widgets/
│           └── theme/
│
├── database/
│   └── migrations/
│       ├── 001_initial_schema.sql
│       ├── 002_rls_policies.sql
│       └── 003_seed_learning_paths.sql
│
└── docs/
    └── api/                        ← generated API reference
```
