# DevTrellis — Refined Requirements
_Version 1.2 — Kiroween 2026_

---

## 1. Actors

| Actor | Description |
|-------|-------------|
| **Guest** | Unauthenticated visitor. May view public marketing/landing page only. |
| **Developer** | Authenticated user. Full access to learning, debugging, submission and analytics features. |
| **System** | Background processes: diagnostics engine, skill-score updater, recommendation engine. |

---

## 2. Functional Requirements

### 2.1 Authentication & Profile (AUTH)

| ID | Requirement |
|----|-------------|
| AUTH-01 | A guest can register with email and password via Supabase Auth. |
| AUTH-02 | A guest can log in with email and password and receive a JWT session. |
| AUTH-03 | Authenticated requests must carry a valid Supabase JWT in the `Authorization: Bearer` header. |
| AUTH-04 | On first login a profile record is created automatically (database trigger or server hook). |
| AUTH-05 | A developer can read and update their own profile (username, display_name, skill_level, preferred_languages). |
| AUTH-06 | Logout invalidates the client-side session token; the server is stateless. |
| AUTH-07 | Password reset is handled entirely by Supabase Auth email flow; the server does not manage reset tokens. |

### 2.2 Learning Engine (LEARN)

| ID | Requirement |
|----|-------------|
| LEARN-01 | The system provides a catalogue of learning paths, each associated with a technology and difficulty. |
| LEARN-02 | A developer can browse learning paths filtered by technology and/or difficulty. |
| LEARN-03 | A developer can enrol in a learning path; enrolment is recorded per user. |
| LEARN-04 | Each learning path contains an ordered list of challenges. |
| LEARN-05 | The system recommends the next challenge based on the developer's current progress within an enrolled path. |
| LEARN-06 | Learning path content (titles, descriptions, objectives) is seeded at deploy time; updates require a migration. |

### 2.3 Challenge Studio (CHALLENGE)

| ID | Requirement |
|----|-------------|
| CHALLENGE-01 | A developer can list challenges, optionally filtered by learning_path_id, difficulty or technology. |
| CHALLENGE-02 | A developer can retrieve a single challenge including requirements, example inputs and expected outputs. |
| CHALLENGE-03 | A developer can submit source code against a challenge. |
| CHALLENGE-04 | Submissions carry two independent status fields. `diagnostic_status` reflects the analysis result: `clean`, `issues_found`, or `analysis_failed`. `challenge_status` reflects the developer's self-reported or manually confirmed completion: `needs_improvement` or `completed`. |
| CHALLENGE-05 | The server never executes submitted source code. Static analysis only. |
| CHALLENGE-06 | `diagnostic_status = clean` does not imply code correctness. The absence of matched error rules means no known error patterns were detected, not that the code is functionally correct. The API response must include a `diagnosticLimitation` field explaining this clearly. |
| CHALLENGE-07 | `challenge_status = completed` is set only when the developer explicitly marks a challenge as complete, after reviewing their diagnostic results. The system does not set it automatically. |
| CHALLENGE-08 | A developer can retrieve paginated submission history for their own submissions. |
| CHALLENGE-09 | A developer can retrieve a single submission (ownership enforced). |
| CHALLENGE-10 | Each submission triggers diagnostic analysis synchronously within the POST request. The response includes the analysis result or an `analysis_failed` status if the engine cannot complete. |

### 2.4 Debugging Workspace (DEBUG)

| ID | Requirement |
|----|-------------|
| DEBUG-01 | A developer can submit a free-form diagnostic request containing: code snippet (optional), error message (optional), stack trace (optional), language. At least one of code snippet or error message must be present. |
| DEBUG-02 | The server returns a diagnostic result containing: error_category, severity, explanation, suggested_fix, corrective_example, confidence (rule-based or AI). |
| DEBUG-03 | Diagnostic requests are always processed server-side; never on the client. |
| DEBUG-04 | The diagnostic engine runs deterministic rules first; AI assistance is optional and additive. |
| DEBUG-05 | Diagnostic results are persisted and linked to the requesting developer. |
| DEBUG-06 | A developer can retrieve paginated diagnostic history. |
| DEBUG-07 | A standalone diagnostic (not linked to a submission) has `submission_id = null`. |

### 2.5 Code Review Assistant (REVIEW)

| ID | Requirement |
|----|-------------|
| REVIEW-01 | A developer can request a code review for a code snippet with a declared language. |
| REVIEW-02 | The server returns: readability notes, detected patterns, maintainability observations, security warnings. |
| REVIEW-03 | Reviews are stored and retrievable per user. |
| REVIEW-04 | The review engine applies static rule-based checks; AI enhancement is optional. |

### 2.6 Developer Growth Analytics (ANALYTICS)

| ID | Requirement |
|----|-------------|
| ANALYTICS-01 | A developer can retrieve an overview: total challenges completed, current streak, estimated skill-progress indicators by skill_name. |
| ANALYTICS-02 | A developer can view their full progress list (challenge completions with timestamps). |
| ANALYTICS-03 | A developer can view repeated error categories aggregated over their diagnostic history. |
| ANALYTICS-04 | Skill records are updated when a submission or diagnostic is analysed. |
| ANALYTICS-05 | The system recommends the next learning resource based on the most frequent error category in the last 30 days. |
| ANALYTICS-06 | Skill scores are labelled as estimated skill-progress indicators in all API responses and UI copy. They must not be presented as definitive measurements of programming ability. |

---

## 3. Non-Functional Requirements

### 3.1 Security

| ID | Requirement |
|----|-------------|
| SEC-01 | All API inputs are validated with Zod schemas before any business logic executes. |
| SEC-02 | Every protected route verifies the Supabase JWT and extracts the authenticated user ID. |
| SEC-03 | Every resource read/write enforces ownership: `user_id = req.user.id` derived from the verified JWT. Client-supplied user IDs are never trusted for ownership decisions. |
| SEC-04 | Supabase Row Level Security policies mirror server-side ownership checks (defence in depth). RLS remains enabled even though the service-role key bypasses it at the database layer; this ensures direct database access is also protected. |
| SEC-05 | The `SUPABASE_SERVICE_ROLE_KEY` and any AI provider API keys are stored in server environment variables only. They must never appear in any HTTP response, EJS template, client-side script, or log line. |
| SEC-06 | Rate limiting applied globally (100 req/15 min per IP) and tighter on auth endpoints (10 req/15 min). |
| SEC-07 | Helmet.js HTTP security headers applied on all responses. |
| SEC-08 | Submitted code is treated as a plain text string; it is never `eval`-ed, `exec`-ed, spawned in a child process, or written to disk for execution. |
| SEC-09 | User-supplied content rendered in EJS views is HTML-escaped using `<%= %>` only. |
| SEC-10 | CORS allows only the configured origin list (env var); `*` is disallowed in production. |
| SEC-11 | Ownership is validated before every read, update, and delete of a user-owned resource. A missing ownership check is a security defect, not a minor omission. |
| SEC-12 | Integration tests must include at least one cross-user access attempt for every ownership-enforced endpoint, asserting a 403 response. |

### 3.2 Reliability

| ID | Requirement |
|----|-------------|
| REL-01 | Centralised Express error handler returns structured JSON `{ error: { code, message } }`. |
| REL-02 | AI provider calls are wrapped with a catch: on any failure or timeout the system returns the rule-based result without propagating an error to the client. |
| REL-03 | All database interactions use parameterised queries via the Supabase JS client; no raw string interpolation. |
| REL-04 | List endpoints return paginated responses (`{ data, meta: { total, page, limit, hasNext } }`). |
| REL-05 | Logs are structured JSON (timestamp, level, requestId, userId, message, context). |
| REL-06 | Submission POST requests apply a request-level timeout of 15 seconds. If the diagnostics engine does not complete within that window, the submission is saved with `diagnostic_status = analysis_failed` and a clear explanation is returned to the client. |
| REL-07 | Every diagnostic response includes `diagnostic_status` (`clean`, `issues_found`, `analysis_failed`) and a `diagnosticLimitation` message explaining what static analysis can and cannot determine. |
| REL-08 | A `diagnostic_status = clean` result must never be presented to the user as confirmation that their code is correct. |

### 3.3 Performance

| ID | Requirement |
|----|-------------|
| PERF-01 | List endpoints support `page` and `limit` query parameters (default limit 20, max 100). |
| PERF-02 | Database indexes are defined on all foreign-key columns and high-cardinality filter columns. |
| PERF-03 | The diagnostics engine must return a rule-based result within 500 ms without an AI call. |

---

## 4. Ambiguities Resolved

| Ambiguity | Decision |
|-----------|----------|
| How is a submission "passed" or "failed"? | Removed. Submissions no longer carry a single pass/fail status. They carry two independent fields: `diagnostic_status` (what the analysis found) and `challenge_status` (developer-confirmed completion). Static analysis finding no issues does not mean the code is correct. |
| What does `diagnostic_status = clean` mean? | No known error patterns were detected in the submitted text. It does not assert functional correctness. All responses include a `diagnosticLimitation` field stating this explicitly. |
| Who sets `challenge_status = completed`? | The developer, explicitly, after reviewing their results. The system never auto-completes a challenge. |
| Does the Flutter client authenticate independently? | Yes. Flutter calls the same REST API with the same JWT scheme. No separate mobile auth flow. |
| Is there a code execution sandbox? | No. Explicitly excluded from MVP per PRD §6 and §14. |
| How are skill records updated? | Exponential moving average: `new_score = old_score * 0.8 + result_score * 0.2`. Baseline 0.5. `result_score` is 1.0 if `diagnostic_status = clean`, 0.0 if `issues_found`, 0.5 if `analysis_failed` (neutral, no penalty for engine failure). Scores are labelled as estimated skill-progress indicators. |
| Are learning path contents editable by users? | No. Content is admin-seeded only. Users interact via enrolment and submission. |
| What constitutes a "streak"? | Consecutive UTC calendar days with at least one submission. |
| Is code review a separate submission type? | Yes. Reviews use their own `code_reviews` table and endpoint, not the submissions table. |
| How is "language" handled? | Language is a free-form string normalised to lowercase at input (e.g. `javascript`, `python`, `dart`). Rule sets are keyed by language. |
| What Flutter SDK version? | Latest stable Flutter 3.x SDK. Beta SDK must not be used unless a specific dependency requires it and the requirement is documented. |
| Can the app run without a paid AI key? | Yes. `AI_PROVIDER=none` is the default. All features function fully with rule-based diagnostics only. |

---

## 5. Out of Scope (MVP)

- Code execution sandbox
- GitHub/repository integration
- Pull request review
- Team workspaces
- Voice debugging
- Collaborative features
- Admin content management UI
- Payment or subscription
- Email notifications beyond Supabase password reset
