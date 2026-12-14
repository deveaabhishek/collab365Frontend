# Backend dependency requests

These are **requests**, not existing endpoints. The current 73-operation guide does not mount these business APIs.

| Feature / page | Role | Required operation and proposed API contract | Authorization and response requirement | Current blocker / impact | Priority |
|---|---|---|---|---|---|
| Discovery / public search | Public, BRAND | Paginated, filterable public influencer listing; query filters and safe profile summary | Public visibility enforced by backend; stable IDs and pagination | Only profile-by-ID reads exist; no search UI can be connected | High |
| Campaigns / brand workspace | BRAND, COMPANY | Create, list, update and publish campaigns; agreed request schema and lifecycle response | Organization permission and active context | No mounted campaign API; campaign actions disabled | High |
| Applications and collaborations | INFLUENCER, BRAND | Apply, review and track collaboration state | Resource-level authorization and state transitions | No mounted API; workflow unavailable | High |
| Social integration / creator workspace | INFLUENCER | Provider OAuth start/callback and connection status | Server-held credentials, CSRF state, revocation | No mounted OAuth API; no account connection UI | Medium |
| Social analytics / creator workspace | INFLUENCER, BRAND | Authorized metrics reads with provenance and time range | Never return unverified counts as facts | No mounted analytics API; metrics hidden | Medium |
| Payments, wallet and payouts / commercial workspace | Authorized commercial roles | Quoted price, checkout, transaction and payout status APIs | Server-side payment verification, currency minor units, ledger authorization | No mounted finance API; no payment UI | High |
| Messaging / shared workspace | Assigned participants | Thread list, messages and send APIs with paging | Participant authorization and safe content | No mounted messaging or Socket.IO; unavailable state | Medium |
| Verification / account settings | Public roles | Start verification, private upload and status APIs | Identity-document privacy, review permissions | No mounted verification API; no submission form | Medium |
| Uploads / portfolio | INFLUENCER | Updated initiate, binary, complete, scan-status and association contract | Quarantine until genuine clean scan; private object access | Later tracker describes partial local routes, but 73-operation guide is stale | High |
| Support / help | All roles | Create/list/detail support cases | Owner and staff access limits | No mounted support API; unavailable state | Medium |
| Staff and team operations / staff workspace | Staff roles | Scoped assigned-work, team and moderation APIs | Staff MFA, permissions, audit trail | No mounted staff business routes; only shell dashboard | High |
| MFA recovery administration / staff workspace | SUPER_ADMIN | List or locate pending recovery requests with eligible request metadata | Recent MFA authentication and auditable approval | Approval-by-ID exists, but no listing endpoint documented | Medium |
| Persistent browser sessions / auth | All roles | Documented secure refresh cookie flow if desired | HttpOnly, Secure, SameSite, CSRF handling | Current JSON refresh token must be held in memory; reload signs out | Medium |

For each requested contract, the backend developer should provide method, path, request fields, response schema, error codes and authorization rules before the frontend enables the workflow.
