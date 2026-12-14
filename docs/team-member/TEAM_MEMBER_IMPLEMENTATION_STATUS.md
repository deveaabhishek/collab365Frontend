# Team Member implementation status

Updated 12 December 2026. `/staff/team-member` has a dedicated guarded layout, dashboard, today, activity and permissions pages, and 31 configured work modules. It accepts only a completed session whose active role is `TEAM_MEMBER`. Admin, Super Admin and Team Manager boundaries remain separate.

| Area | Status | Evidence |
|---|---|---|
| Route and active-role isolation | UI_IMPLEMENTED, CONTRACT_TESTED | Unit tests across ten roles and browser navigation test |
| Staff login and MFA | API_CLIENT_IMPLEMENTED | Existing flow reused; live Team Member factor not tested |
| Dashboard and responsive navigation | UI_IMPLEMENTED | Mock desktop, tablet and mobile captures; eight widths tested |
| Own notifications, sessions, MFA and roles | API_CLIENT_IMPLEMENTED | Existing account pages and mounted methods reused |
| Assigned team, tasks, transitions, submissions and reporting | BACKEND_BLOCKED | No mounted member-scoped staff contracts |
| Shared task board/status and submission preview | UI_IMPLEMENTED | Proposal-only stages; disabled submission, no task data |

There are seven protected route definitions plus a guarded catch-all, and 37 configured destinations (31 modules and six direct destinations). These are UI configuration counts. Working task, submission and communication operations: zero.

Verification and moderation links are hidden from visible navigation while their permission contracts are unknown, leaving 35 visible destinations.

The [API matrix](TEAM_MEMBER_API_MATRIX.json) lists 15 relevant existing public/current-account operations and 12 proposed, unmounted shared staff operations. See the [final audit](../tracking/team-member/FINAL_TEAM_MEMBER_AUDIT.md).
