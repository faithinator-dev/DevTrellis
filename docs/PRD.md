# DevTrellis

### Product Requirements Document (PRD) â€” Version 1.0

**Product tagline:** Learn by building. Grow by understanding.

**Hackathon:** Kiroween 2026  
**Category:** Frankenstein  
**Product type:** AI-assisted developer learning and debugging platform  
**Primary audience:** Beginner and intermediate software developers  
**Secondary audience:** Students, coding bootcamp learners and self-taught developers

---

## 1. Product Vision

DevTrellis is a developer learning and debugging workspace that connects practical coding exercises, code analysis, error investigation and personalized learning recommendations.

Instead of treating learning and debugging as separate activities, DevTrellis creates a continuous development feedback loop.

The system learns from a developer's submitted challenges, identified mistakes and progress to recommend relevant exercises and improvement opportunities.

## 2. Problem Statement

Developers frequently experience two connected challenges:

1. They consume programming tutorials without enough practical application.
2. They struggle to understand, investigate and resolve programming errors.

Existing learning platforms and debugging tools often operate independently.

DevTrellis connects these experiences into one structured workflow.

## 3. Core Product Workflow

1. A developer creates an account.
2. The developer selects programming interests and skill level.
3. DevTrellis recommends a learning path.
4. The developer completes a practical coding challenge.
5. The developer submits code or an error report.
6. The analysis engine identifies potential issues.
7. The developer receives explanations and improvement recommendations.
8. The system records progress and recommends the next exercise.

## 4. Core Modules

### A. Learning Engine

- Technology-based learning paths.
- Beginner, intermediate and advanced levels.
- Learning objectives.
- Structured lessons.
- Challenge recommendations.

### B. Challenge Studio

- Coding challenges.
- Requirements and acceptance criteria.
- Example inputs and expected outputs.
- Code submission.
- Submission history.

### C. Debugging Workspace

- Code snippet submission.
- Error message and stack trace input.
- Error classification.
- Potential root-cause explanations.
- Suggested debugging steps.
- Corrective examples.

### D. Code Review Assistant

- Readability analysis.
- Common code-pattern detection.
- Potential maintainability issues.
- Security warnings for known unsafe patterns.
- Improvement suggestions.

### E. Developer Growth Analytics

- Completed challenges.
- Learning progress.
- Skill history.
- Repeated error categories.
- Recommended next steps.

## 5. Primary Differentiator

### Learning-to-Debugging Feedback Loop

DevTrellis uses a developer's challenge history and diagnostic results to identify recurring knowledge gaps.

Example:

A developer repeatedly struggles with JavaScript asynchronous programming.

DevTrellis:

1. Identifies recurring asynchronous programming errors.
2. Records the associated skill gap.
3. Recommends a targeted learning exercise.
4. Evaluates the next submission.
5. Tracks whether the developer improves.

The platform focuses on measurable learning improvement rather than simply generating answers.

## 6. MVP Scope

### Must-have

- Registration and login.
- Developer profile.
- Learning path selection.
- Challenge library.
- Challenge submission.
- Debugging workspace.
- Rule-based code diagnostics.
- Optional AI-assisted explanations.
- Developer dashboard.
- Progress tracking.
- Responsive web interface.
- Flutter companion interface.

### Should-have

- Personalized challenge recommendations.
- Code review feedback.
- Diagnostic history.
- Skill progression visualization.

### Future features

- GitHub repository analysis.
- Pull request review.
- Collaborative learning.
- Advanced code execution sandbox.
- Additional programming languages.
- Team workspaces.
- Voice-based debugging.

## 7. Technical Architecture

### Web client

- HTML5
- CSS3
- JavaScript
- EJS
- Responsive design

### Mobile client

- Flutter
- Dart
- Shared backend API

### Backend

- Node.js
- Express.js
- REST API
- Modular monolith architecture

### Database

- Supabase PostgreSQL
- Supabase Authentication
- Row Level Security

### AI

- Provider-independent AI service.
- Optional external AI provider.
- Rule-based fallback.
- Server-side API key management.

### Testing

- Node.js built-in test runner.
- API integration tests.
- Flutter widget tests.
- Manual responsive testing.

## 8. Initial Database Design

### profiles

- id
- username
- display_name
- skill_level
- preferred_languages
- created_at

### learning_paths

- id
- title
- description
- technology
- difficulty

### challenges

- id
- learning_path_id
- title
- description
- difficulty
- requirements
- expected_output

### submissions

- id
- user_id
- challenge_id
- source_code
- status
- created_at

### diagnostics

- id
- user_id
- submission_id
- error_category
- explanation
- suggested_fix
- created_at

### skill_records

- id
- user_id
- skill_name
- proficiency_score
- updated_at

### progress

- id
- user_id
- challenge_id
- completion_status
- completed_at

Use UUID primary keys, foreign-key constraints, timestamps and appropriate indexes.

## 9. Security Requirements

- Validate all API input.
- Authenticate protected routes.
- Authorize access at resource level.
- Apply Supabase Row Level Security.
- Never expose secret keys in frontend code.
- Use secure environment configuration.
- Apply rate limiting.
- Sanitize rendered user content.
- Restrict file uploads by size and type.
- Never execute untrusted submitted code on the application server.

## 10. Reliability and Performance

- Centralized error handling.
- Structured application logs.
- Pagination for historical submissions.
- Database query optimization.
- Graceful AI provider failure.
- Deterministic fallback diagnostics.
- Clear loading, empty and error states.
- Responsive mobile experience.

## 11. API Design

Initial REST endpoints:

### Authentication/Profile

- GET /api/v1/profile
- PATCH /api/v1/profile

### Learning

- GET /api/v1/learning-paths
- GET /api/v1/challenges
- GET /api/v1/challenges/:id

### Submissions

- POST /api/v1/submissions
- GET /api/v1/submissions
- GET /api/v1/submissions/:id

### Debugging

- POST /api/v1/diagnostics/analyze
- GET /api/v1/diagnostics/history

### Progress

- GET /api/v1/progress
- GET /api/v1/analytics/overview

All protected endpoints must verify authentication and ownership.

## 12. Design System

- Dark-first interface.
- Deep charcoal backgrounds.
- Electric violet primary accent.
- Cyan secondary accent.
- Inter typography.
- Consistent spacing scale.
- Reusable components.
- Accessible contrast.
- Keyboard accessibility.
- Mobile-first responsive layouts.

Primary navigation:

1. Overview
2. Learning Paths
3. Challenge Studio
4. Debugging Workspace
5. Code Reviews
6. My Progress
7. Settings

## 13. Hackathon Success Criteria

The final submission must demonstrate:

1. A functioning end-to-end learning workflow.
2. A functioning debugging workflow.
3. Meaningful integration of multiple technologies.
4. Shared backend functionality across web and Flutter.
5. A polished user experience.
6. Meaningful use of Kiro.
7. Public GitHub source code with the .kiro directory.
8. A deployed application and public demonstration video.

## 14. Scope Control

The web application is the primary experience.

Flutter is a companion client that consumes the same REST API and supports the essential mobile workflows.

Do not build separate backend systems for web and mobile.

Do not execute untrusted code in the initial release.

Do not make external AI services mandatory.

Do not introduce microservices during the MVP.

**Definition of Done:** A developer can register, choose a learning path, complete a challenge, submit code, receive diagnostics, view recommendations and track progress from the web application, with essential workflows available through the Flutter client.
