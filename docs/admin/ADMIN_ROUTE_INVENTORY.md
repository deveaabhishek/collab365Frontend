# Admin route inventory

All paths below are nested under `AuthGuard` and `AdminGuard` in `src/app/App.tsx`. The latter requires active role `ADMIN` from the completed `/me` session. A URL alone never grants a role.

| Path | Page | Data boundary |
|---|---|---|
| `/staff/admin` | Operations dashboard | Current account, role, MFA, session and public health only |
| `/staff/admin/activity` | My activity | Backend pending |
| `/staff/admin/permissions` | My permissions | Current roles; action permissions and scope pending |
| `/staff/admin/modules/:slug` | 36 configured management views | Backend pending; no Admin requests |
| `/staff/admin/categories` | Read-only catalog | Public categories API |
| `/staff/admin/health` | System status | Three public health APIs |
| `/staff/admin/notifications` | My notifications | Current-account notifications API |
| `/staff/admin/settings` | Account and sessions | Current-account settings, sessions and MFA API |

The catch-all redirects only within the guarded Admin subtree. Restricted finance destinations are not listed in navigation while the backend lacks a permission and scope contract.
