# DevTrellis UI overview

## Visual direction

- **Theme:** dark developer workspace with high-contrast surfaces.
- **Primary accent:** violet for the brand and primary actions.
- **Secondary accent:** cyan for progress, focus states and informational feedback.
- **Typography:** bold, compact page headings; readable body copy; monospace for code and diagnostic examples.
- **Surfaces:** charcoal page background, raised cards, subtle borders and generous spacing.
- **Accessibility:** semantic headings, visible form labels, keyboard focus, status announcements, clear empty/loading/error states and touch-sized controls.

## Web information architecture

1. **Dashboard** — progress summary, estimated skill signals and next-step recommendation.
2. **Learning Paths** — technology/difficulty filters, enrolment and challenge cards.
3. **Challenge Detail** — objectives, requirements, examples, hints and code submission.
4. **Submission Result** — diagnostic status, explanation, suggested fix, corrective example, explicit completion action and diagnostic limitation.
5. **Debug Workspace** — language selector, code/error/stack-trace inputs and analysis output.
6. **Diagnostic History** — filterable, paginated prior analyses.
7. **Code Review** — structured readability, maintainability, pattern and security feedback.
8. **Progress and Analytics** — challenge status, streak, estimated skills and repeated error categories.
9. **Authentication** — sign-in, registration, Google OAuth callback and password recovery.

On desktop, the web app uses the full navigation and multi-column card layouts. On narrow screens, navigation collapses to the mobile menu, form grids become one column, cards stack and code fields remain horizontally scrollable within their own bounds.

## Flutter information architecture

The Android companion uses a four-destination bottom navigation:

- **Overview:** completion/submission/streak metrics, estimated skill progress and recommendation.
- **Learn:** learning path cards, enrol/withdraw, path objectives and challenge list.
- **Debug:** code, error and stack-trace inputs with a diagnostic result.
- **Progress:** per-challenge completion state.

The top-right menu exposes Analytics, Code Review and Diagnostic History. Challenge screens show requirements and examples, then open a submission result with a deliberate Mark as complete action.

## End-to-end user journey

Sign in → choose a learning path → enrol → open a challenge → submit code → read the diagnostic → decide whether to mark the challenge complete → review progress and analytics → use standalone debugging or code review for additional practice.

## Product truth and limitations

Diagnostics use known rule patterns and optional AI enhancement. A clean result means no known pattern matched; it is not proof of correctness or security. Submitted source is stored and analysed as text, never executed. Skill progress is an estimate derived from activity, not a formal assessment.
