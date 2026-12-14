# Team Member route inventory

All routes are inside `AuthGuard` and `TeamMemberGuard` in `src/app/App.tsx`. A URL or assigned role list alone never grants workspace access.

| Route | Page | Data boundary |
|---|---|---|
| `/staff/team-member` | My work dashboard | Current-account, MFA, role, session and public readiness only |
| `/staff/team-member/today` | Today's work | Backend pending |
| `/staff/team-member/activity` | My activity | Backend pending |
| `/staff/team-member/permissions` | My permissions | Current roles; work scope and action grants pending |
| `/staff/team-member/modules/:slug` | 31 configured modules | Backend pending; no staff task requests |
| `/staff/team-member/notifications` | My notifications | Current-account API |
| `/staff/team-member/settings` | Account and sessions | Current-account API |

The catch-all redirects only within the guarded Team Member subtree.
