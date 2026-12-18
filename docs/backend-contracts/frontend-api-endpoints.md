# Current frontend API endpoints and request bodies

Verified against the routers mounted by `src/routes/index.ts` and `src/routes/v1.routes.ts` on 11 December 2026. This lists **73 distinct mounted method/path combinations**. A mounted route can still require a role, resource permission, recent authentication, or optional service configuration. It does not mean every workflow has passed full end-to-end acceptance.

The owner subsequently supplied the deployed read-only user directory contract documented below. The count above describes the December 11 baseline.

**Local base URL:** `http://127.0.0.1:3000`. Replace it with the configured API origin in other environments. Paths below already include `/api/v1` where needed.

**Request conventions:** Send `Content-Type: application/json` for JSON bodies. Routes marked **Bearer** need `Authorization: Bearer <accessToken>`. `None` means send no request body. UUID path parameters must be valid UUIDs. Successful responses generally use `{ "data": ... }`; 204 responses have no body. Errors generally contain an `error` code and may include `requestId`. Do not put access or refresh tokens in URL query strings.

## 1. Health (3)

| Method | Path | Auth | Query / path parameters | Request body |
|---|---|---|---|---|
| GET | `/health` | Public | None | None |
| GET | `/health/live` | Public | None | None |
| GET | `/health/ready` | Public | None | None |

`/health/ready` returns 200 when required application/authentication PostgreSQL and Redis checks pass, or 503 when a required dependency is unavailable. `/health/details` is **not mounted**.

## 2. Public catalog (3)

| Method | Path | Auth | Query / path parameters | Request body |
|---|---|---|---|---|
| GET | `/api/v1/categories` | Public | Optional `page` (integer ≥ 1), `pageSize` (1–100); defaults 1 and 50 | None |
| GET | `/api/v1/categories/:categoryId` | Public | `categoryId`: UUID | None |
| GET | `/api/v1/roles/public` | Public | None | None |

The public role codes are `INFLUENCER`, `BRAND`, `COMPANY`, `INFLUENCER_MANAGER`, `BRAND_MANAGER`, and `INDIVIDUAL`. Category writes are not mounted.

## 3. Authentication and account (14)

| Method | Path | Auth | Query / path parameters | Request body |
|---|---|---|---|---|
| POST | `/api/v1/auth/register` | Public | None | `{"email":"user@example.com","password":"at-least-12-characters","displayName":"User Name","roles":["INDIVIDUAL"]}` |
| POST | `/api/v1/auth/login` | Public | None | `{"email":"user@example.com","password":"your-password"}` |
| POST | `/api/v1/auth/refresh` | Refresh credential | None | `{"refreshToken":"<opaque-refresh-token>"}` |
| POST | `/api/v1/auth/reauthenticate` | Bearer | None | `{"password":"your-password"}`; staff also supplies `"code":"123456"` or a recovery code |
| POST | `/api/v1/auth/switch-role` | Bearer | None | `{"role":"INFLUENCER"}`; optional `"organizationId":"<uuid>"` or `null` |
| POST | `/api/v1/auth/logout` | Bearer | None | None |
| GET | `/api/v1/me` | Bearer | None | None |
| POST | `/api/v1/auth/mfa/enrollment/start` | Staff enrollment challenge | None | `{"challengeToken":"<challenge-token>"}` |
| POST | `/api/v1/auth/mfa/enrollment/confirm` | Staff enrollment challenge | None | `{"challengeToken":"<challenge-token>","code":"123456"}` |
| POST | `/api/v1/auth/mfa/challenge/verify` | Staff MFA challenge | None | `{"challengeToken":"<challenge-token>","code":"123456"}`; code may instead be a 32-character lowercase hexadecimal recovery code |
| POST | `/api/v1/auth/mfa/recovery-requests` | Staff primary-auth challenge | None | `{"challengeToken":"<challenge-token>"}` |
| POST | `/api/v1/auth/mfa/recovery-requests/:requestId/approve` | Bearer; eligible Super Admin with recent MFA authentication | `requestId`: UUID | None |
| GET | `/api/v1/auth/mfa/status` | Bearer | None | None |
| POST | `/api/v1/auth/mfa/factor/replace` | Bearer; MFA-verified staff | None | `{"password":"your-password","code":"123456"}`; code may instead be a recovery code |

Registration accepts 1–6 **unique public roles**; it cannot create a staff account. Login returns `data.accessToken` and `data.refreshToken` for a completed public session. Refresh rotates the refresh token. Role switching returns a new access token and invalidates the old access context; replace the token used by the frontend. Staff MFA routes are mounted, but the current local environment lacks `ENCRYPTION_KEY_BASE64`, so staff MFA operations are not locally usable until it is configured.

### Deployed user directory supplement

The owner confirmed `GET /api/v1/admin/users` over HTTPS. This read-only endpoint lists authorized, non-deleted accounts using a Bearer session for active Admin or Super Admin after required MFA. Optional query parameters are `page`, `size`, `role`, `accountType`, and `status`. The `role` filter uses assigned role codes. The supplied account types are `PUBLIC` and `STAFF`.

The supplied response has `data.items`, `data.page`, `data.size`, `data.total`, and `data.hasMore`. Each item includes `id`, `email`, `displayName`, `accountType`, `status`, `emailVerified`, `createdAt`, and `roles`. Live acceptance with approved staff sessions remains pending. See the [EC2 directory evidence](../audit/EC2_API_VERIFICATION.md#owner-supplied-user-directory).

## 4. Sessions and assigned roles (8)

| Method | Path | Auth | Query / path parameters | Request body |
|---|---|---|---|---|
| GET | `/api/v1/sessions` | Bearer | None | None |
| GET | `/api/v1/sessions/current` | Bearer | None | None |
| GET | `/api/v1/sessions/:sessionId` | Bearer | `sessionId`: UUID | None |
| DELETE | `/api/v1/sessions/:sessionId` | Bearer | `sessionId`: UUID | None |
| POST | `/api/v1/sessions/revoke-others` | Bearer | None | None |
| POST | `/api/v1/sessions/revoke-all` | Bearer | None | None |
| GET | `/api/v1/roles/me` | Bearer | None | None |
| GET | `/api/v1/roles/active` | Bearer | None | None |

The two session revoke-all operations return `{ "data": { "revoked": <number> } }`. Revoking one session returns 204. Role assignment/removal routes are **not mounted**.

## 5. Individual profile (4)

All routes in this section require Bearer authentication and active role `INDIVIDUAL`.

| Method | Path | Query / path parameters | Request body |
|---|---|---|---|
| POST | `/api/v1/individuals/me` | None | `{}` or `{"biography":"Short biography"}`; `biography` may be `null` |
| GET | `/api/v1/individuals/me` | None | None |
| PATCH | `/api/v1/individuals/me` | None | `{"biography":"Updated biography"}`; value may be `null` |
| GET | `/api/v1/individuals/me/dashboard` | None | None |

`biography` is limited to 3,000 characters. Profile creation is one-time and returns 201; a duplicate conflicts.

## 6. Influencer profile and portfolio (18)

Private `/me` routes require Bearer authentication and active role `INFLUENCER`. The two public `/:id` reads do not require a token.

| Method | Path | Query / path parameters | Request body |
|---|---|---|---|
| POST | `/api/v1/influencers/me` | None | `{"creatorName":"Creator Name"}`; optional `"bio":"Text"` or `null` |
| GET | `/api/v1/influencers/me` | None | None |
| PATCH | `/api/v1/influencers/me` | None | Any nonempty subset of `{"bio":"Text","headline":"Headline","availableForWork":true,"profileVisibility":"PUBLIC"}`; `bio` and `headline` may be `null`; visibility is `PUBLIC` or `PRIVATE` |
| GET | `/api/v1/influencers/me/categories` | None | None |
| PUT | `/api/v1/influencers/me/categories` | None | `{"categoryIds":["<category-uuid>"]}`; up to 20 unique UUIDs |
| GET | `/api/v1/influencers/me/languages` | None | None |
| PUT | `/api/v1/influencers/me/languages` | None | `{"languageCodes":["en","hi"]}`; up to 20 unique language codes |
| GET | `/api/v1/influencers/me/pricing` | None | None |
| PUT | `/api/v1/influencers/me/pricing` | None | `{"title":"Video post","priceMinor":"10000","currency":"INR"}`; optional `"description":"Text"` or `null` |
| GET | `/api/v1/influencers/me/availability` | None | None |
| PUT | `/api/v1/influencers/me/availability` | None | `{"startAt":"2027-01-10T09:00:00+05:30","endAt":"2027-01-10T10:00:00+05:30","available":true}` |
| GET | `/api/v1/influencers/me/dashboard` | None | None |
| GET | `/api/v1/influencers/me/portfolio` | None | None |
| POST | `/api/v1/influencers/me/portfolio` | None | `{"title":"Campaign video","contentUrl":"https://example.com/video","public":false}`; optional `description`; supply `contentUrl` or an existing clean `fileKey` |
| PATCH | `/api/v1/influencers/me/portfolio/:itemId` | `itemId`: UUID | Any nonempty subset of `{"title":"New title","description":"Text","public":true}` |
| DELETE | `/api/v1/influencers/me/portfolio/:itemId` | `itemId`: UUID | None |
| GET | `/api/v1/influencers/:id` | `id`: UUID | None |
| GET | `/api/v1/influencers/:id/portfolio` | `id`: UUID | None |

`priceMinor` must be a decimal **string** of minor currency units; never send a floating-point price. Availability timestamps require an offset, and `startAt` must be in the future. Public portfolio `contentUrl` must be a safe public HTTPS URL. The upload endpoint needed to create new `fileKey` values is not mounted.

## 7. Organizations (10)

All routes require Bearer authentication. The current active role, selected organization, and permission rules determine access. Ownership transfer also requires recent authentication.

| Method | Path | Query / path parameters | Request body |
|---|---|---|---|
| POST | `/api/v1/organizations` | None | `{"name":"Example Brand","slug":"example-brand","type":"BRAND"}`; use `BRAND` or `COMPANY` for the current repository |
| GET | `/api/v1/organizations` | None | None |
| GET | `/api/v1/organizations/:id` | `id`: UUID | None |
| PATCH | `/api/v1/organizations/:id` | `id`: UUID | `{"name":"New name"}` |
| GET | `/api/v1/organizations/:id/members` | `id`: UUID | None |
| POST | `/api/v1/organizations/invitations/accept` | None | `{"token":"<invitation-token>"}` |
| POST | `/api/v1/organizations/:id/invitations` | `id`: UUID | `{"email":"recipient@example.com","role":"EDITOR"}`; role `EDITOR` or `VIEWER` |
| DELETE | `/api/v1/organizations/:id/invitations/:invitationId` | `id`, `invitationId`: UUIDs | None |
| POST | `/api/v1/organizations/:id/ownership-transfers` | `id`: UUID | `{"recipientId":"<user-uuid>"}` |
| POST | `/api/v1/organizations/:id/ownership-transfers/:transferId/accept` | `id`, `transferId`: UUIDs | None |

Organization `slug` uses lowercase letters, digits, and internal hyphens. Although the validation schema mentions `AGENCY`, the currently mounted repository rejects it; build the create form for `BRAND` and `COMPANY`. Invitation creation is mounted but returns **503 `DELIVERY_UNAVAILABLE` in the current development environment** because configured delivery is absent. Invitation acceptance requires the recipient's authenticated account and a valid invitation token.

## 8. Notifications (7)

All routes require Bearer authentication and access only the current user's notifications.

| Method | Path | Query / path parameters | Request body |
|---|---|---|---|
| GET | `/api/v1/notifications` | Optional `page` (integer ≥ 1), `size` (1–50); defaults 1 and 20 | None |
| GET | `/api/v1/notifications/unread-count` | None | None |
| GET | `/api/v1/notifications/:id` | `id`: UUID | None |
| POST | `/api/v1/notifications/:id/read` | `id`: UUID | None |
| POST | `/api/v1/notifications/read-all` | None | None |
| GET | `/api/v1/notifications/preferences` | None | None |
| PATCH | `/api/v1/notifications/preferences` | None | `{"category":"TRANSACTIONAL","channel":"IN_APP","enabled":true}` |

Preference `category` is `SECURITY`, `TRANSACTIONAL`, or `MARKETING`; `channel` is `IN_APP`, `EMAIL`, or `SMS`. Required security notifications cannot be disabled. Read operations return 204.

## 9. Onboarding and privacy (6)

All routes require Bearer authentication. Onboarding changes are checked against actual persisted requirements; the client cannot mark arbitrary steps complete.

| Method | Path | Query / path parameters | Request body |
|---|---|---|---|
| GET | `/api/v1/onboarding` | None | None |
| GET | `/api/v1/onboarding/progress` | None | None |
| GET | `/api/v1/onboarding/:role` | `role`: assigned public role code | None |
| POST | `/api/v1/onboarding/steps` | None | `{"role":"INFLUENCER","step":"PROFILE_CREATED"}` |
| GET | `/api/v1/privacy/preferences` | None | None |
| GET | `/api/v1/privacy/consents` | None | None |

Possible onboarding step codes are `EMAIL_VERIFIED`, `PROFILE_CREATED`, `ORGANIZATION_CREATED`, `MANAGER_PROFILE_CREATED`, and `PHONE_VERIFIED`. Privacy consent writes, exports, and deletion requests are **not mounted**.

## Conditional server-to-server endpoint

`POST /api/v1/webhooks/razorpay` is mounted only when the application has `RAZORPAY_WEBHOOK_SECRET`, `DATABASE_FINANCE_URL`, a valid 32-byte `ENCRYPTION_KEY_BASE64`, and a nonproduction environment. **It is not mounted in the current local configuration and is not a frontend endpoint.** Its request body is the provider's raw JSON bytes (`Content-Type: application/json`, maximum 256 KB), with `X-Razorpay-Signature` and `X-Razorpay-Event-Id` headers. Do not construct or call it from the browser.

## Frontend implementation boundary

The current central router does **not** mount campaigns, applications, collaborations, payments, refunds, payouts, subscriptions, social OAuth or analytics, uploads, verification, support, internal teams, super-admin operations, messaging, or Socket.IO. Do not infer availability from other route factory files. Use the [completion tracker](final-backend-completion-tracker.md) before enabling those frontend screens.

Source of truth: `src/routes/index.ts`, `src/routes/api.routes.ts`, `src/routes/v1.routes.ts`, the specific mounted `*.routes.ts` files, and their current Zod validation schemas. Automatic HEAD/OPTIONS handling is not counted among the 73 endpoint definitions.
