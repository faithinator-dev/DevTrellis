# Kiroween 2026 — DevTrellis submission checklist

Use this before pressing Submit on Devpost. Do not mark an item complete until it has been verified.

## Repository and project

- [ ] Repository visibility is Public.
- [ ] The .kiro directory and the approved product, architecture, coding standards and implementation specs are committed.
- [ ] README describes the problem, solution, architecture, setup and demo.
- [ ] MIT license is present.
- [ ] No .env files, Supabase service-role key, AI key, access token or personal data are committed.
- [ ] Main branch contains the final reviewed pull requests.

## Product verification

- [ ] Sign-up, email confirmation and sign-in work on the deployed URL.
- [ ] Google sign-in and password recovery use the deployed Supabase redirect URLs.
- [ ] Learning path enrolment and withdrawal work.
- [ ] Challenge submission returns a diagnostic result and displays the diagnostic limitation.
- [ ] Challenge completion is an explicit user action.
- [ ] Standalone debugging saves diagnostic history.
- [ ] Code review returns structured findings.
- [ ] Progress and analytics show real authenticated user data.
- [ ] Responsive web layout is checked at 375px, 768px and 1280px.
- [ ] Flutter analyze and flutter test pass.
- [ ] Android app is built and the essential flows are checked on a physical device.

## Demo assets

- [ ] Public deployment URL is working.
- [ ] Capture clean desktop and mobile screenshots of the dashboard, learning path, diagnostic result, debug workspace and analytics.
- [ ] Record the demo using docs/demo-script.md.
- [ ] Upload the video to an accessible public or unlisted video URL.
- [ ] Confirm the video link opens without requiring private account access.

## Devpost form

- [ ] Project title: DevTrellis.
- [ ] Short description explains the learning-to-debugging feedback loop.
- [ ] Explain how Kiro was used: requirements, architecture, database schema, API contracts, implementation tasks and iterative implementation.
- [ ] Add the public GitHub repository URL.
- [ ] Add the deployed application URL.
- [ ] Add the demo video URL.
- [ ] Add screenshots and the technologies used.
- [ ] Re-read the event-specific eligibility, category and submission requirements before final submission.

## Final release gate

Do not describe the product as fully deployed or fully verified until the public URL, browser workflow, Flutter build and demo recording have all been checked. Rule-based diagnostics are heuristic feedback, not proof that code is correct or secure.
