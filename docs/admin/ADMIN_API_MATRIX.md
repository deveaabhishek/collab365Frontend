# Admin API matrix

The authoritative operation list is [ADMIN_API_MATRIX.json](ADMIN_API_MATRIX.json). Its 19 `reusedMountedOperations` are existing public or current-account endpoints. They are not cross-account Admin authority. The 25 `proposedAdminOperations` come from the development brief and are **unmounted proposals**. No proposed path was added to the live API client.

| Capability | Current status | Frontend behavior |
|---|---|---|
| Completed login, staff MFA, role and account session | DOCUMENTED | Existing auth flow and account pages reused |
| Notifications and own sessions | DOCUMENTED | Existing account pages reused |
| Categories, public roles and health | LIVE_PUBLIC_GET_200 | Read-only views and health cards |
| Admin permissions and resource scope | BACKEND_BLOCKED | My permissions page fails closed |
| Admin dashboard metrics and activity | BACKEND_BLOCKED | No invented counts or charts |
| User, team, task, campaign, verification, moderation, support, finance and reports | BACKEND_BLOCKED | View schemas and planned controls shown without data or requests |

See [backend requirements](ADMIN_BACKEND_REQUIREMENTS.md) before enabling a management action.
