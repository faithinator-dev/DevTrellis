# DevTrellis — Product Steering
_Kiroween 2026_

## Product Identity
DevTrellis is an AI-assisted developer learning and debugging platform. Its core purpose is to close the gap between consuming programming tutorials and understanding real coding errors. The platform connects learning paths, challenge submissions, code diagnostics and growth analytics into one continuous feedback loop.

**Tagline:** Learn by building. Grow by understanding.

## Primary Audience
Beginner and intermediate developers, coding bootcamp learners, and self-taught developers.

## North Star
A developer can register, choose a learning path, complete a challenge, submit code, receive diagnostics and track progress — with the same workflows available on mobile.

## MVP Boundaries
- Web application is the primary experience; Flutter is the companion.
- No code execution on the server. Static analysis only.
- AI enhancement is optional. Rule-based fallback always works.
- No separate backend for mobile. One REST API serves both.
- No microservices. Modular monolith only.

## Design Language
- Dark-first interface.
- Background: deep charcoal (`#1a1a2e` / `#16213e`).
- Primary accent: electric violet (`#7c3aed`).
- Secondary accent: cyan (`#06b6d4`).
- Typography: Inter.
- Consistent 4px spacing scale.
- WCAG AA accessible contrast.
- Mobile-first responsive layout.

## Navigation Structure
1. Overview (Dashboard)
2. Learning Paths
3. Challenge Studio
4. Debugging Workspace
5. Code Reviews
6. My Progress
7. Settings
