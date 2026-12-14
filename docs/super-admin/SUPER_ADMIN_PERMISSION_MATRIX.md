# Super Admin permission boundary

| Surface | Required frontend state | Backend policy |
|---|---|---|
| `/staff/super-admin/*` | Authenticated user with active role `SUPER_ADMIN`; incomplete MFA challenges stay on login | Every data endpoint must still authorize its own request |
| Own sessions, notifications, roles and MFA | Authenticated current account | Existing account-scoped routes; never treated as cross-account admin |
| Health and public categories | Public read contract | Health and catalog reads only |
| Other users, staff and organizations | No enabled action | Requires mounted resource-scoped admin permission |
| MFA recovery approval | Eligible Super Admin with recent MFA, supplied request ID | Existing endpoint enforces eligibility and recency; no listing endpoint |
| Finance, verification, audit and content | No enabled action | Requires restricted service contract and audit policy |

Public roles, `ADMIN`, `TEAM_MANAGER` and `TEAM_MEMBER` cannot enter the Super Admin workspace through the frontend active-role guard. Backend authorization remains mandatory for all future operations.
