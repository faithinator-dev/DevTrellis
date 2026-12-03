# Devpost submission draft — DevTrellis

> Replace every bracketed placeholder with a verified URL or recording before submission.

## Project title

DevTrellis

## Tagline

Turn coding practice into clearer debugging and measurable learning progress.

## Short description

DevTrellis is a developer learning and debugging platform that connects structured learning paths, hands-on coding challenges, explainable diagnostics and progress analytics in one feedback loop.

## The problem

New and growing developers often learn syntax and concepts from tutorials but struggle when real code produces errors. Learning resources, debugging tools and progress tracking are usually disconnected. A learner may fix an error without understanding why it happened, or complete exercises without knowing which skills need more practice.

## The solution

DevTrellis gives learners a structured path from practice to understanding. A learner chooses a learning path, attempts a challenge, submits code for diagnostic analysis, reads an explanation and suggested fix, and then deliberately marks the challenge complete. Standalone debugging and code review provide additional feedback. Analytics summarize activity and highlight recurring error categories.

## Core features

- Learning paths organised by technology and difficulty.
- Challenge requirements, examples, expected outputs and hints.
- Authenticated code submissions with rule-based diagnostics.
- Diagnostic history with filters and pagination.
- Standalone debugging from code, an error message or a stack trace.
- Structured code review for readability, maintainability, detected patterns and security concerns.
- Explicit challenge completion and per-user progress tracking.
- Analytics for submissions, completed challenges, streaks and estimated skill progress.
- Responsive web interface and Flutter Android companion.

## How it works

1. Supabase Auth authenticates the learner.
2. The web or Flutter client calls the shared Node/Express REST API.
3. The modular monolith validates requests and applies user ownership checks.
4. Supabase Postgres stores learning paths, challenges, submissions, diagnostics, reviews and progress under row-level security.
5. The diagnostics engine matches known patterns and creates explanations. Optional AI enhancement can add wording but cannot override the deterministic diagnostic status.
6. The analytics service summarizes the learner's stored activity.

## Technology

- Web: EJS, HTML, CSS and browser JavaScript.
- Mobile: Flutter and Dart.
- Backend: Node.js and Express.
- Data and authentication: Supabase Auth and PostgreSQL with RLS.
- Testing: Node.js test runner and Flutter widget/model tests.
- Delivery: GitHub Actions and Render Blueprint configuration.

## Responsible diagnostics

Submitted source code is stored and analysed as text; it is never executed by the server. A clean result means no known pattern matched, not that the code is correct or secure. Challenge completion is an explicit learner action. Skill progress is labelled as an estimate rather than a formal assessment.

## How Kiro supported development

Kiro was used to structure the project before implementation: refine requirements, define module boundaries and request lifecycles, design the database schema and RLS policies, specify API contracts, and sequence implementation tasks with definitions of done. The resulting specifications guided a modular-monolith architecture and incremental implementation.

## Links to provide

- GitHub repository: https://github.com/faithinator-dev/DevTrellis
- Live application: [ADD VERIFIED DEPLOYED URL]
- Demo video: [ADD PUBLIC OR UNLISTED VIDEO URL]
- Screenshots: [UPLOAD VERIFIED DESKTOP AND MOBILE SCREENSHOTS]

## Final verification statement

Only describe the application as deployed and working after the live URL, authentication, learning-to-submission workflow, responsive web layout and Android build have been tested. Do not claim a demo video or physical-device test exists until it has actually been recorded and checked.
