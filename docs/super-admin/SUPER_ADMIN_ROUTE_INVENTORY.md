# Super Admin route inventory

All routes below are children of the existing `AuthGuard` and dedicated `SuperAdminGuard`.

| Route | View | API |
|---|---|---|
| `/staff/super-admin` | Control center | Own account checks and `/health/ready` |
| `/staff/super-admin/modules/:slug` | 34 configured management views | No admin API requests; actions disabled |
| `/staff/super-admin/roles` | Ten documented roles and own role status | `/roles/me`, `/roles/active` |
| `/staff/super-admin/categories` | Read-only public categories | `/categories` |
| `/staff/super-admin/health` | Three live health checks | `/health`, `/health/live`, `/health/ready` |
| `/staff/super-admin/notifications` | Own notifications | Existing notifications APIs |
| `/staff/super-admin/settings` | Own sessions, privacy and MFA | Existing account APIs |

Unknown module slugs show an unavailable message. Unknown child routes redirect inside the protected Super Admin tree. The other nine dashboard route trees retain their existing layout and guards.
