# DevTrellis — REST API Contracts
_Version 1.2 — Kiroween 2026_

Base URL: `https://<host>/api/v1`

**All protected endpoints** require: `Authorization: Bearer <supabase_access_token>`

**Pagination** query parameters (list endpoints): `?page=1&limit=20`

**Standard success envelope** (single resource):
```json
{ "data": { … } }
```

**Standard success envelope** (list):
```json
{
  "data": [ … ],
  "meta": { "total": 42, "page": 1, "limit": 20, "hasNext": true }
}
```

**Standard error envelope**:
```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable description",
    "details": [ { "field": "fieldName", "message": "…" } ]
  }
}
```

---

## 1. Auth & Profile

### POST /api/v1/auth/register
_Public_

Register a new account via Supabase Auth.

**Request body:**
```json
{
  "email": "dev@example.com",
  "password": "MinLength8!"
}
```

**Validation:**
- `email`: valid email format
- `password`: min 8 chars

**Responses:**
| Status | Description |
|--------|-------------|
| 201 | Account created |
| 400 | Validation error |
| 409 | Email already registered |

**201 body:**
```json
{
  "data": {
    "message": "Account created. Please check your email to confirm.",
    "user": { "id": "uuid", "email": "dev@example.com" }
  }
}
```

---

### POST /api/v1/auth/login
_Public_ · Rate limit: 10 req / 15 min per IP

**Request body:**
```json
{
  "email": "dev@example.com",
  "password": "MinLength8!"
}
```

**200 body:**
```json
{
  "data": {
    "token": "supabase_access_token",
    "refreshToken": "supabase_refresh_token",
    "expiresAt": 1700000000,
    "user": {
      "id": "uuid",
      "email": "dev@example.com"
    }
  }
}
```

| Status | Description |
|--------|-------------|
| 200 | Login success |
| 400 | Validation error |
| 401 | Invalid credentials |

---

### GET /api/v1/profile
_Protected_

Retrieve the authenticated developer's profile.

**200 body:**
```json
{
  "data": {
    "id": "uuid",
    "username": "jsmith_a1b2c3",
    "displayName": "Jane Smith",
    "skillLevel": "beginner",
    "preferredLanguages": ["javascript", "python"],
    "bio": "",
    "avatarUrl": null,
    "createdAt": "2026-10-01T00:00:00Z"
  }
}
```

---

### PATCH /api/v1/profile
_Protected_

Update the authenticated developer's profile. All fields optional.

**Request body:**
```json
{
  "displayName": "Jane Smith",
  "username": "janesmith",
  "skillLevel": "intermediate",
  "preferredLanguages": ["javascript"],
  "bio": "Learning JavaScript.",
  "avatarUrl": "https://…"
}
```

**Validation:**
- `username`: 3–30 chars, alphanumeric + underscore, unique
- `skillLevel`: enum `beginner | intermediate | advanced`
- `preferredLanguages`: array of strings, max 10
- `bio`: max 500 chars
- `avatarUrl`: valid URL or null

**200 body:** same shape as GET /api/v1/profile

---

## 2. Learning

### GET /api/v1/learning-paths
_Protected_

**Query params:** `?technology=javascript&difficulty=beginner&page=1&limit=20`

**200 body:**
```json
{
  "data": [
    {
      "id": "uuid",
      "title": "JavaScript Fundamentals",
      "description": "…",
      "technology": "javascript",
      "difficulty": "beginner",
      "objectives": ["Understand variables", "Write functions"],
      "challengeCount": 10,
      "enrolled": false
    }
  ],
  "meta": { "total": 5, "page": 1, "limit": 20, "hasNext": false }
}
```

---

### GET /api/v1/learning-paths/:id
_Protected_

**200 body:**
```json
{
  "data": {
    "id": "uuid",
    "title": "JavaScript Fundamentals",
    "description": "…",
    "technology": "javascript",
    "difficulty": "beginner",
    "objectives": ["…"],
    "challengeCount": 10,
    "enrolled": true,
    "challenges": [
      { "id": "uuid", "title": "Hello World", "difficulty": "beginner", "orderIndex": 1 }
    ]
  }
}
```

---

### POST /api/v1/learning-paths/:id/enrol
_Protected_

Enrol the authenticated developer in a learning path.

**201 body:**
```json
{
  "data": {
    "enrolmentId": "uuid",
    "learningPathId": "uuid",
    "enrolledAt": "2026-10-01T00:00:00Z"
  }
}
```

| Status | Description |
|--------|-------------|
| 201 | Enrolled |
| 404 | Path not found |
| 409 | Already enrolled |

---

### DELETE /api/v1/learning-paths/:id/enrol
_Protected_

Withdraw from a learning path.

**204** No content on success.

---

## 3. Challenges

### GET /api/v1/challenges
_Protected_

**Query params:** `?learningPathId=uuid&difficulty=beginner&technology=javascript&page=1&limit=20`

**200 body:**
```json
{
  "data": [
    {
      "id": "uuid",
      "learningPathId": "uuid",
      "title": "Variables and Scope",
      "difficulty": "beginner",
      "technology": "javascript",
      "orderIndex": 2,
      "completionStatus": "needs_improvement"
    }
  ],
  "meta": { "total": 10, "page": 1, "limit": 20, "hasNext": false }
}
```

---

### GET /api/v1/challenges/:id
_Protected_

**200 body:**
```json
{
  "data": {
    "id": "uuid",
    "learningPathId": "uuid",
    "title": "Variables and Scope",
    "description": "Explain and demonstrate variable scoping in JavaScript.",
    "difficulty": "beginner",
    "technology": "javascript",
    "requirements": [
      { "text": "Declare variables using let, const, and var." }
    ],
    "exampleInputs": [
      { "label": "Input 1", "value": "let x = 5;" }
    ],
    "expectedOutputs": [
      { "label": "Expected", "value": "5" }
    ],
    "hints": [
      { "text": "Consider block scope vs. function scope." }
    ],
    "orderIndex": 2,
    "completionStatus": "needs_improvement"
  }
}
```

---

## 4. Submissions

### POST /api/v1/submissions
_Protected_

Submit code for a challenge. Diagnostic analysis runs synchronously within this request.

**Request body:**
```json
{
  "challengeId": "uuid",
  "sourceCode": "const x = 5; console.log(x);",
  "language": "javascript"
}
```

**Validation:**
- `challengeId`: valid UUID, challenge must exist
- `sourceCode`: 1–50,000 chars (plain text; never executed)
- `language`: 1–50 chars

**201 body:**
```json
{
  "data": {
    "id": "uuid",
    "challengeId": "uuid",
    "language": "javascript",
    "diagnosticStatus": "clean",
    "challengeStatus": "needs_improvement",
    "diagnostic": {
      "id": "uuid",
      "errorCategory": "none",
      "severity": "info",
      "explanation": "No known error patterns were detected in the submitted code.",
      "suggestedFix": "",
      "correctiveExample": null,
      "matchedRules": [],
      "parsedFrames": [],
      "confidence": "rule",
      "diagnosticLimitation": "This analysis detects known error patterns in the submitted text. It does not execute your code or verify that it produces correct results."
    },
    "createdAt": "2026-10-01T00:00:00Z"
  }
}
```

`diagnosticStatus` values:

| Value | Meaning |
|-------|---------|
| `clean` | No known error patterns matched. Does not assert correctness. |
| `issues_found` | One or more rules matched; see `diagnostic.matchedRules`. |
| `analysis_failed` | Engine did not complete; partial or no diagnostic available. |

`challengeStatus` values:

| Value | Meaning |
|-------|---------|
| `needs_improvement` | Default. Developer has not marked this challenge as complete. |
| `completed` | Developer explicitly marked complete via PATCH. |

Note: `diagnosticStatus = clean` does not mean the code is correct. The `diagnosticLimitation` field in every response explains this.

---

### GET /api/v1/submissions
_Protected_

**Query params:** `?challengeId=uuid&diagnosticStatus=clean&challengeStatus=needs_improvement&page=1&limit=20`

**200 body:**
```json
{
  "data": [
    {
      "id": "uuid",
      "challengeId": "uuid",
      "challengeTitle": "Variables and Scope",
      "language": "javascript",
      "diagnosticStatus": "clean",
      "challengeStatus": "needs_improvement",
      "createdAt": "2026-10-01T00:00:00Z"
    }
  ],
  "meta": { "total": 7, "page": 1, "limit": 20, "hasNext": false }
}
```

---

### GET /api/v1/submissions/:id
_Protected · Ownership enforced_

**200 body:**
```json
{
  "data": {
    "id": "uuid",
    "challengeId": "uuid",
    "challengeTitle": "Variables and Scope",
    "sourceCode": "const x = 5;",
    "language": "javascript",
    "diagnosticStatus": "clean",
    "challengeStatus": "needs_improvement",
    "diagnostic": {
      "id": "uuid",
      "errorCategory": "none",
      "severity": "info",
      "explanation": "No known error patterns were detected in the submitted code.",
      "suggestedFix": "",
      "correctiveExample": null,
      "matchedRules": [],
      "parsedFrames": [],
      "confidence": "rule",
      "diagnosticLimitation": "This analysis detects known error patterns in the submitted text. It does not execute your code or verify that it produces correct results."
    },
    "createdAt": "2026-10-01T00:00:00Z"
  }
}
```

---

### PATCH /api/v1/submissions/:id/complete
_Protected · Ownership enforced_

Developer explicitly marks a challenge as complete after reviewing their results. This is the only way `challengeStatus` becomes `completed`.

**201 body:**
```json
{
  "data": {
    "id": "uuid",
    "challengeStatus": "completed",
    "updatedAt": "2026-10-01T00:00:00Z"
  }
}
```

| Status | Description |
|--------|-------------|
| 200 | Updated |
| 403 | Not the owner |
| 404 | Submission not found |
```

---

## 5. Diagnostics

### POST /api/v1/diagnostics/analyze
_Protected_

Submit a standalone debug request (not linked to a challenge submission).

**Request body:**
```json
{
  "code": "async function fetchData() { data = await fetch(url); }",
  "errorMessage": "ReferenceError: url is not defined",
  "stackTrace": "at fetchData (<anonymous>:1:46)\n    at <anonymous>:1:1",
  "language": "javascript"
}
```

**Validation:**
- At least one of `code` or `errorMessage` must be non-empty.
- `language`: 1–50 chars; defaults to `generic` if omitted.
- `code`: max 50,000 chars.
- `errorMessage`: max 2,000 chars.
- `stackTrace`: max 5,000 chars.

**200 body:**
```json
{
  "data": {
    "id": "uuid",
    "diagnosticStatus": "issues_found",
    "errorCategory": "ReferenceError",
    "severity": "error",
    "explanation": "The variable 'url' is used but was never declared or is out of scope.",
    "suggestedFix": "Declare and assign 'url' before passing it to fetch().",
    "correctiveExample": "const url = 'https://api.example.com/data';\nconst data = await fetch(url);",
    "matchedRules": [
      { "ruleId": "JS_REFERENCE_ERROR", "category": "ReferenceError" }
    ],
    "parsedFrames": [
      { "fn": "fetchData", "file": "<anonymous>", "line": 1 }
    ],
    "confidence": "rule",
    "diagnosticLimitation": "This analysis detects known error patterns in the submitted text. It does not execute your code or verify that it produces correct results.",
    "createdAt": "2026-10-01T00:00:00Z"
  }
}
```

---

### GET /api/v1/diagnostics/history
_Protected_

**Query params:** `?language=javascript&errorCategory=TypeError&page=1&limit=20`

**200 body:**
```json
{
  "data": [
    {
      "id": "uuid",
      "submissionId": null,
      "language": "javascript",
      "errorCategory": "ReferenceError",
      "severity": "error",
      "explanation": "…",
      "confidence": "rule",
      "createdAt": "2026-10-01T00:00:00Z"
    }
  ],
  "meta": { "total": 14, "page": 1, "limit": 20, "hasNext": false }
}
```

---

## 6. Code Reviews

### POST /api/v1/reviews
_Protected_

**Request body:**
```json
{
  "sourceCode": "function add(a,b){return a+b}",
  "language": "javascript"
}
```

**Validation:**
- `sourceCode`: 1–50,000 chars.
- `language`: 1–50 chars.

**200 body:**
```json
{
  "data": {
    "id": "uuid",
    "language": "javascript",
    "readabilityNotes": [
      { "message": "Function is missing a space before the opening brace." }
    ],
    "detectedPatterns": [
      { "pattern": "MISSING_SEMICOLONS", "description": "No semicolons detected at statement ends." }
    ],
    "maintainabilityNotes": [
      { "message": "Consider adding JSDoc to document the function signature." }
    ],
    "securityWarnings": [],
    "improvementSuggestions": [
      { "message": "Add parameter type checks or use TypeScript." }
    ],
    "confidence": "rule",
    "createdAt": "2026-10-01T00:00:00Z"
  }
}
```

---

### GET /api/v1/reviews
_Protected_

**Query params:** `?language=javascript&page=1&limit=20`

**200 body:** paginated list of review summaries (without full code for brevity).

---

### GET /api/v1/reviews/:id
_Protected · Ownership enforced_

Returns full review including source code.

---

## 7. Progress & Analytics

### GET /api/v1/progress
_Protected_

**Query params:** `?status=completed&page=1&limit=20`

**200 body:**
```json
{
  "data": [
    {
      "id": "uuid",
      "challengeId": "uuid",
      "challengeTitle": "Variables and Scope",
      "technology": "javascript",
      "completionStatus": "completed",
      "completedAt": "2026-10-01T00:00:00Z"
    }
  ],
  "meta": { "total": 5, "page": 1, "limit": 20, "hasNext": false }
}
```

Note: `completionStatus` values are `needs_improvement` and `completed`. The `completed` state is set only by an explicit developer action via `PATCH /api/v1/submissions/:id/complete`.
```

---

### GET /api/v1/analytics/overview
_Protected_

**200 body:**
```json
{
  "data": {
    "totalChallengesCompleted": 12,
    "currentStreak": 4,
    "skillProgress": [
      {
        "skillName": "javascript",
        "estimatedProgress": 0.72,
        "sampleCount": 15,
        "label": "Estimated skill-progress indicator based on 15 submissions. Not a definitive measure of ability."
      },
      {
        "skillName": "async-programming",
        "estimatedProgress": 0.45,
        "sampleCount": 6,
        "label": "Estimated skill-progress indicator based on 6 submissions. Not a definitive measure of ability."
      }
    ],
    "topErrorCategories": [
      { "category": "TypeError", "count": 8 },
      { "category": "ReferenceError", "count": 5 }
    ],
    "recommendation": {
      "type": "challenge",
      "id": "uuid",
      "title": "Promises and Async/Await",
      "reason": "You frequently encounter TypeError. This challenge addresses async patterns."
    }
  }
}
```

---

## 8. HTTP Status Code Summary

| Situation | Status |
|-----------|--------|
| Success, resource created | 201 |
| Success, no body | 204 |
| Success, body returned | 200 |
| Input validation failed | 400 |
| Missing or invalid JWT | 401 |
| Valid JWT but wrong owner | 403 |
| Resource not found | 404 |
| Unique constraint violated | 409 |
| Rate limit exceeded | 429 |
| Unexpected server error | 500 |

---

## 9. Flutter API Contract Notes

The Flutter client consumes this same API without modification. There is no separate Flutter backend.

- Token storage: use `flutter_secure_storage` for the access token and refresh token. Never `SharedPreferences`.
- Refresh: on a 401, attempt one silent refresh using the refresh token before retrying; on second 401, redirect to login.
- Interceptors: a central `ApiClient` class in `mobile/lib/core/api/` handles base URL, auth headers, error parsing, and retry logic.
- Model classes: each response shape maps to a Dart class in `mobile/lib/core/models/`. The `skillProgress` field (not `skillScores`) must be reflected in the `AnalyticsOverview` model with the `estimatedProgress` and `label` fields.
- Flutter SDK: latest stable Flutter 3.x. No beta SDK unless a dependency requires it and the reason is documented in `pubspec.yaml`.
- Essential mobile flows: login, register, view learning paths, enrol, view a challenge, submit code, view diagnostic result (including `diagnosticLimitation`), mark challenge complete, view analytics overview.
- The `diagnosticLimitation` text must be visible to the user on any screen that displays a diagnostic result.
