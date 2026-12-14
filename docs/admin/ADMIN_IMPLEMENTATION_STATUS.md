# Admin implementation status

Updated 12 December 2026. `/staff/admin` now has a dedicated guarded layout, dashboard and configured management views. It is separate from `/staff/super-admin` and accepts only a completed session whose active role is `ADMIN`.

| Area | Status | Evidence |
|---|---|---|
| Admin route and active-role isolation | UI_IMPLEMENTED, CONTRACT_TESTED | `AdminGuard`, route tests and browser navigation test |
| Staff login and MFA | API_CLIENT_IMPLEMENTED | Existing login, enrollment and challenge flows reused; live Admin factor not tested |
| Dashboard, navigation and responsive shell | UI_IMPLEMENTED | Desktop, tablet and mobile mocked screenshots; eight tested widths |
| Own notifications, sessions, MFA and roles | API_CLIENT_IMPLEMENTED | Existing account pages and mounted methods reused |
| Public categories and health | LIVE_API_VERIFIED for public GET endpoints | Five public HTTP 200 probes; Admin session itself not live verified |
| Permissions and scope | BACKEND_BLOCKED | No mounted Admin permissions or scope endpoint |
| User, team, task, campaign, verification, moderation, support, finance and reporting management | BACKEND_BLOCKED | 36 configurable views, zero management calls |

There are 43 configured destinations, including 36 module configurations and seven direct destinations. Restricted finance links are hidden from Admin navigation until permissions are defined, leaving 39 visible destinations. These counts describe UI configuration, not operational completion. No cross-account CRUD is working.

The [API matrix](ADMIN_API_MATRIX.json) records 19 reused mounted operations and 25 proposed, unmounted Admin operations. See the [final audit](../tracking/admin/FINAL_ADMIN_AUDIT.md) for test evidence and blockers.
