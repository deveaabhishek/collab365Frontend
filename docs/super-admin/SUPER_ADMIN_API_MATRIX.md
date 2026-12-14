# Super Admin API matrix

The [machine-readable matrix](SUPER_ADMIN_API_MATRIX.json) records **31 documented mounted operations relevant to the control panel and its existing auth/account flow**, and **64 proposed admin operations** copied from the supplied requirements. Proposed URLs are documentation only and are not registered in `src/api/endpoints.ts`.

| Area | Current contract | Frontend state |
|---|---|---|
| Health | Three public health reads | Wired on System health; local HTTP 200 for each on 12 December 2026 |
| Authentication and staff MFA | Existing login, MFA, refresh, logout, reauthentication and own MFA status/replace flows | Reused; live staff factor enrollment remains with the account holder |
| Own sessions | Six current-account session operations | Reused from Account settings |
| Own roles | Assigned and active role reads | Reused; no role assignment inferred |
| Own notifications | Seven current-account operations | Reused from Notifications |
| Categories | Public GET categories | Read-only admin presentation; writes disabled |
| Cross-account user and staff administration | No mounted endpoint | 34 module views remain disabled |
| Platform-wide dashboards, finance, audit, teams and business modules | No mounted authorized endpoint | No counts, charts, fake records or management requests |

`DOCUMENTED_MOUNTED` means the route appears in the mounted endpoint guide. It does not imply the current user is authorized or that live staff acceptance passed. `PROPOSED_NOT_MOUNTED` is a backend requirement, not a usable endpoint.
