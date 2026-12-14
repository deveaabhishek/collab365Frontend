# Team Member audit — 12 December 2026

| Measure | Verified result |
|---|---:|
| Protected Team Member route definitions | 7, plus guarded catch-all |
| Configured destinations | 37: 31 module configurations and 6 direct destinations |
| Visible navigation destinations | 35; verification and moderation tasks hidden |
| Dedicated Team Member page components | 5 |
| Shared staff components used | 3: shell, pending notice and directory preview |
| Shared task components used | 3: status badge, proposal board and submission preview |
| Confirmed task/submission management APIs | 0 |
| Integrated task/submission management APIs | 0 |
| Relevant reused mounted account/public operations listed | 15 |
| Live public HTTP evidence | 5 GET responses with HTTP 200 |
| Live authenticated Team Member API evidence | 0 |
| Working task operations | 0 |
| Working submission operations | 0 |
| Working communication operations | 0 |
| Backend-pending module configurations | 31 |
| Unmounted proposed shared staff operations relevant to Member | 12, overlapping Team Manager proposals |
| Live Team Member MFA acceptance | Pending intended account holder |
| Unit/integration tests | 19 passed |
| Browser tests | 24 passed |
| Team Member accessibility scan | Passed with mocked account data |
| TypeScript, ESLint and production build | Passed |
| Dependency audit | 0 vulnerabilities reported |

## Implementation and security

Created `TeamMemberGuard`, a dedicated Team Member layout, dashboard, today, activity, permissions and module pages, a 31-module capability registry, and a disabled shared task submission preview. `App.tsx` now routes active `TEAM_MEMBER` sessions to this workspace while preserving all ten role paths and the other three staff workspaces. The shared shell and task board remain presentation code; they confer no Manager, Admin or Super Admin permission. The API client and 73-operation inventory are unchanged.

Browser tests with mocked account responses verified that an incomplete MFA challenge stays at login, active Team Member cannot enter Team Manager, pending task/submission screens make zero staff management requests, the submission button is disabled, all eight widths from 320 to 1920 pixels have no document overflow, and the dashboard has no detected accessibility violations. [Desktop](../../team-member/team-member-mocked-desktop.png), [tablet](../../team-member/team-member-mocked-tablet.png) and [mobile](../../team-member/team-member-mocked-mobile.png) screenshots are sanitized **mock evidence**, not live staff acceptance. Public, Super Admin, Admin and Team Manager regressions passed.

The first six-worker browser run had mobile menu timing failures in two responsive tests. The isolated Team Member suite and the full suite passed with four workers; `playwright.config.ts` now uses four workers by default. Five unauthenticated GET requests to `/health`, `/health/live`, `/health/ready`, `/api/v1/categories` and `/api/v1/roles/public` returned HTTP 200.

No staff credential vault, one-time code, provisioning URI or recovery code was used. Live Team Member MFA, assignment scope, task authorization and submissions remain unverified. The previously reported exposed INFLUENCER test credential remains unresolved until its owner confirms rotation; it is not reproduced here. The mounted guide has no staff task APIs; the 12 [Member-relevant proposals](../../team-member/TEAM_MEMBER_API_MATRIX.json) overlap the Team Manager proposal set and are never called. No newer `(2)` contract or role-account document was separately available in the workspace. No backend, database or reference-site file was changed. Git remains project-local with no initial commit or remote.

## Next checkpoint

The intended account holder completes Team Member MFA in their own browser and reports the outcome without sharing secrets. The backend owner then confirms a shared staff permissions/scope response and assignment-scoped task list/detail, followed by a submission contract with allowed and denied actor tests. Only then should task data or submission actions be enabled. [Shared staff backend requirements](../../staff/STAFF_API_REQUIREMENTS.md) and the [four-workspace audit](../../staff/STAFF_SYSTEM_AUDIT.md) record the handoff.
