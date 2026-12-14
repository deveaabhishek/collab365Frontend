# Team Manager route inventory

All routes are inside `AuthGuard` and `TeamManagerGuard` in `src/app/App.tsx`. The role guard requires the completed `/me` session's active role to be `TEAM_MANAGER`.

| Route | Page | Data boundary |
|---|---|---|
| `/staff/team-manager` | Team operations dashboard | Current-account, MFA, role, session and public readiness only |
| `/staff/team-manager/activity` | My activity | Backend pending |
| `/staff/team-manager/permissions` | My permissions | Current roles; team scope and action grants pending |
| `/staff/team-manager/modules/:slug` | 28 configured modules | Backend pending; no team/task requests |
| `/staff/team-manager/notifications` | My notifications | Current-account API |
| `/staff/team-manager/settings` | Account and sessions | Current-account API |

The catch-all redirects only within the guarded Team Manager subtree. There is no Team Member workspace change in this phase.
