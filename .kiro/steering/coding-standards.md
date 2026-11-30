# DevTrellis — Coding Standards
_Kiroween 2026_

## JavaScript / Node.js

- CommonJS (`require`/`module.exports`) throughout the server (package.json `"type": "commonjs"`).
- Async/await over raw Promise chains.
- No `var`. Use `const` by default, `let` when reassignment is needed.
- Explicit error handling: `try/catch` in all async service functions; re-throw typed errors.
- Zod schemas defined in the domain's `schema.js`, not inline in controllers.
- Controllers are thin: validate → call service → respond. No business logic in controllers.
- Services are pure of HTTP: they receive plain arguments and return plain objects or throw.

### Error Classes
Create named error subclasses for domain errors:
```js
class NotFoundError extends Error { constructor(msg) { super(msg); this.name = 'NotFoundError'; } }
class ForbiddenError extends Error { ... }
class ConflictError extends Error { ... }
class AIUnavailableError extends Error { ... }
```
Map in `errorHandler.js`.

### Naming Conventions
- Files: `camelCase.js`
- Variables/functions: `camelCase`
- Classes: `PascalCase`
- Constants: `UPPER_SNAKE_CASE`
- Database columns: `snake_case`
- API JSON keys: `camelCase`

## EJS Templates
- One layout file. Pages `extend` via `include`.
- Use `<%= value %>` for all user-supplied or database-originated strings.
- Use `<%- content %>` only for pre-rendered HTML from trusted system sources (e.g., compiled markdown from seed data).
- No inline `<script>` blocks with user data interpolated.

## CSS
- Design tokens in `tokens.css` as CSS custom properties.
- BEM-lite naming: `.component`, `.component__element`, `.component--modifier`.
- Mobile-first media queries.
- No `!important` except in utility overrides.

## Flutter / Dart
- Follow official Dart style guide.
- Use `const` constructors wherever possible.
- One widget per file; file name matches widget class in `snake_case`.
- `ApiClient` is the only class that makes HTTP calls.
- Use `flutter_secure_storage` for token persistence. Never `SharedPreferences` for tokens.
- Handle errors at the UI layer with user-visible messages; never swallow errors silently.

## Testing
- Test file mirrors source structure: `tests/unit/services/diagnosticsEngine.test.js`.
- Each test file covers one module.
- Test descriptions: `'should return a ReferenceError result when errorMessage contains "is not defined"'`.
- No test should touch the network or the real database. Mock `supabaseClient` and `aiProvider`.
- Flutter tests mock `ApiClient` using an interface/abstract class pattern.

## Git
- Commit messages: `type(scope): description` — e.g. `feat(diagnostics): add JS rule set`, `fix(auth): handle expired token`.
- One logical change per commit.
- Include the `.kiro/` directory in the repository (required for Kiroween submission).
- Never commit `.env` files.
