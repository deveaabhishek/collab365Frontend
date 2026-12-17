# Public IP API — production endpoint reference

**Base URLs:** `http://13.210.128.182:5000` and `https://13-210-128-182.sslip.io`  
**API prefix:** `/api/v1`  
**Authentication:** `Authorization: Bearer <accessToken>` unless marked public  
**Source of truth:** `src/routes/v1.routes.ts` and the router it mounts. This table describes the deployed production build, not every class or route factory in the repository.

Route status terms: **live** means mounted with its required local dependencies; **mounted, blocked** means the URL exists but a provider or prerequisite is missing; **not mounted** means the production router does not install it. Only the subset listed in the [handoff](PUBLIC-IP-API-FRONTEND-HANDOFF.md#2-current-deployment-and-verified-behavior) was exercised on the EC2 instance.

## Health and public catalogue

| Method | Path | Body / query | Status |
|---|---|---|---|
| GET | `/health`, `/health/live` | None | Public liveness; `200`. |
| GET | `/health/ready` | None | Public readiness; `200` when app/auth databases and Redis pass, otherwise `503`. |
| GET | `/api/v1/roles/public` | None | Public; six self-registration role records. |
| GET | `/api/v1/categories` | `page` default 1, `pageSize` default 50 | Public; active categories only. Currently empty seed catalogue. |
| GET | `/api/v1/categories/:categoryId` | Category ID in path | Public; `404` if absent or inactive. |

## Accounts, authentication and roles

| Method | Path | Body / purpose | Status |
|---|---|---|---|
| POST | `/api/v1/auth/register` | `{ email, password, displayName, roles }` | Public; `201`. `roles` is a nonempty array of distinct public role codes. Password 12–128 characters. |
| POST | `/api/v1/auth/login` | `{ email, password }` | Public; public accounts receive `data.accessToken` and `data.refreshToken`. Staff may receive an MFA challenge instead. |
| POST | `/api/v1/auth/refresh` | `{ refreshToken }` | Public endpoint with a valid rotating refresh credential; replace both returned tokens. |
| POST | `/api/v1/auth/reauthenticate` | `{ password, code? }` | Bearer session; staff require a current factor code. Provides recent authentication for sensitive actions. |
| POST | `/api/v1/auth/switch-role` | `{ role, organizationId? }` | Bearer session; `role` must be assigned to the user. `organizationId` is UUID or `null`. Response contains a new access token; keep the existing refresh token. |
| POST | `/api/v1/auth/logout` | No body | Bearer session; `204`. Revokes current session. |
| GET | `/api/v1/me` | None | Bearer session; ID, email, display name, active role and assigned roles. |
| GET | `/api/v1/roles/me` | None | Bearer session; assigned role records. |
| GET | `/api/v1/roles/active` | None | Bearer session; current active role record. |

The following staff MFA endpoints are mounted, but staff accounts must be separately provisioned and the live EC2 smoke test did not exercise them. A challenge token is not a normal Bearer token.

| Method | Path | Body / access |
|---|---|---|
| POST | `/api/v1/auth/mfa/enrollment/start` | `{ challengeToken }`; staff enrollment challenge. |
| POST | `/api/v1/auth/mfa/enrollment/confirm` | `{ challengeToken, code }`; six-digit TOTP. |
| POST | `/api/v1/auth/mfa/challenge/verify` | `{ challengeToken, code }`; TOTP or recovery code. |
| GET | `/api/v1/auth/mfa/status` | Bearer staff session; factor status. |
| POST | `/api/v1/auth/mfa/recovery-requests` | `{ challengeToken }`; starts controlled lost-factor recovery. |
| POST | `/api/v1/auth/mfa/recovery-requests/:requestId/approve` | Bearer authorized Super Admin with required assurance. |
| POST | `/api/v1/auth/mfa/factor/replace` | `{ password, code }`; Bearer staff session. |

## Sessions

All routes require a Bearer session. Session IDs are UUIDs. Revocation of the current session invalidates its access token.

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/v1/sessions` | List own sessions. |
| GET | `/api/v1/sessions/current` | Read current session. |
| GET | `/api/v1/sessions/:sessionId` | Read one own session. |
| DELETE | `/api/v1/sessions/:sessionId` | Revoke an own session; `204`. |
| POST | `/api/v1/sessions/revoke-others` | Revoke other sessions; returns `{ data: { revoked } }`. |
| POST | `/api/v1/sessions/revoke-all` | Revoke all sessions; returns `{ data: { revoked } }`. |

## Individual profile

These require an authenticated `INDIVIDUAL` active role.

| Method | Path | Body / purpose |
|---|---|---|
| POST | `/api/v1/individuals/me` | Create once; `{ biography?: string \| null }`, max 3000 characters; `{}` is valid. Returns `201`, then `409` on duplicate. |
| GET | `/api/v1/individuals/me` | Own profile; may be `null` before creation. |
| PATCH | `/api/v1/individuals/me` | `{ biography: string \| null }`; requires existing profile. |
| GET | `/api/v1/individuals/me/dashboard` | Own persisted dashboard counts. |

## Influencer profile

Self routes require an authenticated `INFLUENCER` active role. Public profile and portfolio reads do not require login. These routes are mounted but were not all exercised on this EC2 deployment.

| Method | Path | Body / purpose |
|---|---|---|
| POST | `/api/v1/influencers/me` | Create once with `{ creatorName, bio? }`; `creatorName` 2–160 characters, `bio` up to 5000 or `null`; `201`. |
| GET | `/api/v1/influencers/me` | Own profile. |
| PATCH | `/api/v1/influencers/me` | One or more of `bio`, `headline`, `availableForWork`, `profileVisibility` (`PUBLIC`/`PRIVATE`). |
| GET | `/api/v1/influencers/me/categories` | Read own category IDs. Catalogue is currently empty. |
| PUT | `/api/v1/influencers/me/categories` | Replace with `{ categoryIds: string[] }` (unique UUIDs, max 20). |
| GET | `/api/v1/influencers/me/languages` | Read own language tags. |
| PUT | `/api/v1/influencers/me/languages` | Replace with `{ languageCodes: string[] }` (unique tags such as `en` or `en-US`, max 20). |
| GET | `/api/v1/influencers/me/pricing` | Read own price versions. |
| PUT | `/api/v1/influencers/me/pricing` | Create a price version with `{ title, description?, priceMinor, currency: "INR" }`. `priceMinor` is a decimal string of minor units. |
| GET | `/api/v1/influencers/me/availability` | Read own availability. |
| PUT | `/api/v1/influencers/me/availability` | Reserve availability with `{ startAt, endAt, available }`; timestamps need timezone offsets and the range must be future and increasing. Returns `201`. |
| GET | `/api/v1/influencers/me/dashboard` | Own dashboard. |
| GET | `/api/v1/influencers/me/portfolio` | Own portfolio list. |
| POST | `/api/v1/influencers/me/portfolio` | `{ title, description?, fileKey?, contentUrl?, public? }`; requires `fileKey` or HTTPS `contentUrl`. File upload is unavailable in production. |
| PATCH | `/api/v1/influencers/me/portfolio/:itemId` | One or more of `title`, `description`, `public`. |
| DELETE | `/api/v1/influencers/me/portfolio/:itemId` | Archive own item; `204`. |
| GET | `/api/v1/influencers/:id` | Public visible profile by UUID; `404` if hidden/absent. |
| GET | `/api/v1/influencers/:id/portfolio` | Public visible portfolio by profile UUID. |

## Organizations

All routes require a Bearer session. Organization creation requires the active platform role to match `type` and currently supports `BRAND` and `COMPANY`. Reads and mutations are scoped to membership, ownership or permissions. Organization invitations need provider delivery and currently return `503` when requested.

| Method | Path | Body / purpose | Current availability |
|---|---|---|---|
| POST | `/api/v1/organizations` | `{ name, slug, type }`; `type` is `BRAND` or `COMPANY`, slug lowercase hyphenated. | Mounted; not live smoke tested. |
| GET | `/api/v1/organizations` | List own memberships. | Mounted. |
| GET | `/api/v1/organizations/:id` | Own organization detail. | Mounted. |
| PATCH | `/api/v1/organizations/:id` | `{ name }`; owner update. | Mounted. |
| GET | `/api/v1/organizations/:id/members` | Scoped member list. | Mounted. |
| POST | `/api/v1/organizations/invitations/accept` | `{ token }`; intended recipient and email binding. | Mounted; requires a real invitation. |
| POST | `/api/v1/organizations/:id/invitations` | `{ email, role }`, where role is `EDITOR` or `VIEWER`. | Mounted, **blocked** by missing SES/operations setup; returns `503 DELIVERY_UNAVAILABLE`. |
| DELETE | `/api/v1/organizations/:id/invitations/:invitationId` | Revoke an invitation when authorized; `204`. | Mounted; no new invitations can currently be delivered. |
| POST | `/api/v1/organizations/:id/ownership-transfers` | `{ recipientId }`; selected organization and recent authentication required; `201`. | Mounted; not live smoke tested. |
| POST | `/api/v1/organizations/:id/ownership-transfers/:transferId/accept` | Selected organization and recent authentication required. | Mounted; not live smoke tested. |

## Notifications, onboarding, privacy

All routes require a Bearer session. Lists are user-scoped; new accounts may return empty arrays.

| Method | Path | Body / query / purpose |
|---|---|---|
| GET | `/api/v1/notifications` | `page` default 1, `size` default 20, maximum 50. |
| GET | `/api/v1/notifications/unread-count` | `{ data: { count } }`. |
| GET | `/api/v1/notifications/preferences` | Own delivery preferences. |
| PATCH | `/api/v1/notifications/preferences` | `{ category, channel, enabled }`; category `SECURITY`/`TRANSACTIONAL`/`MARKETING`, channel `IN_APP`/`EMAIL`/`SMS`. Required security notices cannot be disabled. |
| GET | `/api/v1/notifications/:id` | Own notification by UUID. |
| POST | `/api/v1/notifications/:id/read` | Mark one read; `204`. |
| POST | `/api/v1/notifications/read-all` | Mark all own notifications read; `204`. |
| GET | `/api/v1/onboarding`, `/api/v1/onboarding/progress` | Progress for assigned public roles. |
| GET | `/api/v1/onboarding/:role` | Progress for one assigned public role. |
| POST | `/api/v1/onboarding/steps` | `{ role, step }`; step is `EMAIL_VERIFIED`, `PROFILE_CREATED`, `ORGANIZATION_CREATED`, `MANAGER_PROFILE_CREATED` or `PHONE_VERIFIED`. The server verifies each prerequisite; it cannot be self-declared. |
| GET | `/api/v1/privacy/preferences` | Own privacy preferences. |
| GET | `/api/v1/privacy/consents` | Own consent history. |

## Customer Support

Bearer session and owner scope required. These customer routes are live; staff assignment is not mounted in production.

| Method | Path | Body / query / purpose |
|---|---|---|
| POST | `/api/v1/support/tickets` | `{ subject, description }`; subject 3–240, description 10–10000 characters; `201`. |
| GET | `/api/v1/support/tickets` | `page` default 1, `size` default 20, maximum 100. |
| GET | `/api/v1/support/tickets/:id` | Own ticket by UUID. |
| POST | `/api/v1/support/tickets/:id/messages` | `{ body }` of 1–10000 characters; `201`. |
| GET | `/api/v1/support/tickets/:id/messages` | Own conversation history; `page`, `size`. |

## Customer Verification

Bearer session required. The read routes are mounted and the list route was live smoke tested. Submission requires already scanned clean private files; production upload/scanning is unavailable, so a new frontend cannot complete this workflow here.

| Method | Path | Body / query / purpose |
|---|---|---|
| GET | `/api/v1/verification` | `page` default 1, `size` default 20, maximum 100; own requests. |
| GET | `/api/v1/verification/:id` | Own request by UUID. |
| POST | `/api/v1/verification` | Identity: `{ type: "IDENTITY", fileIds: [uuid] }` (1–3). Business: `{ type: "BUSINESS", organizationId, fileIds: [uuid] }` (1–5). `201` only when valid clean files exist. |
| POST | `/api/v1/verification/:id/resubmit` | `{ fileIds: [uuid] }` (1–5 unique); requires an eligible existing request and clean files. |

## Production exclusions

The following source groups are **not mounted** in this production process: `/api/v1/uploads`, `/api/v1/verification/staff`, `/api/v1/support/staff`, `/api/v1/teams`, `/api/v1/super-admin`. Routes for privacy export/deletion, category mutation, role self-assignment and broad organization member management exist in other router factories but are not mounted here. Socket.IO is disabled. Razorpay webhooks are not mounted because provider credentials are absent. SES invitation dispatch, Meta/LinkedIn OAuth, S3 storage, payment settlement and specialist workers are not configured as usable production workflows.
