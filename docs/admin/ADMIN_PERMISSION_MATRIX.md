# Admin permission boundary

| Resource or action | Current frontend rule | Backend dependency |
|---|---|---|
| Admin workspace | Completed session with active `ADMIN` | `/me` and server-side role authorization |
| Super Admin workspace and MFA recovery approval | Denied to active `ADMIN` | Existing Super Admin role and recent MFA enforcement |
| Own account, notifications and sessions | Existing account APIs | Backend owns record access |
| Public categories and health | Read-only | Existing public APIs |
| Cross-account users and organizations | No data or mutation request | Scoped Admin permission and resource contract |
| Teams, tasks, campaigns, verification, support | No data or mutation request | Assigned-resource scope and audited actions |
| Finance | Hidden from Admin navigation; direct module view has no data/actions | Explicit finance permission and scope |
| Super Admin promotion, global security settings, unrestricted finance | No controls or requests | Outside inferred ADMIN privileges |

The backend must enforce authorization on every request. Frontend role guards do not establish resource-level permission.
