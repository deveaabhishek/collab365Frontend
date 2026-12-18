# EC2 API connection verification

17 December 2026 · Collabs Moves 365 · AA100X TECH PVT LTD

## Owner-supplied user directory

| HTTPS request | Observed result | Coverage |
|---|---|---|
| `GET /health/ready` | `200`, JSON content type | HTTPS API readiness |
| `OPTIONS /api/v1/admin/users` from `http://localhost:3000`, requesting `GET` and `Authorization` | `204`; exact localhost origin, `GET` and `Authorization` allowed | CORS only. A shared CORS handler can return this response for an unmounted route. |
| `GET /api/v1/admin/users?page=1&size=20` without a session | `401` | HTTPS unauthenticated denial. The follow-up preflight returned `204` and allowed the localhost origin and Authorization header. |
| Authenticated `GET /api/v1/admin/users` | Owner supplied a successful sample. Independent live test pending. | Verify active Admin and Super Admin grants, combined filters, and page limits using approved staff sessions. |

The owner supplied the request contract and a successful response with `data.items`, `page`, `size`, `total`, and `hasMore`. Each account has an ID, email, display name, account type, status, email-verification flag, creation timestamp, and its complete roles array. Synthetic fixtures exercise this shape over HTTPS, including role and account-type filters, errors and pagination. The live follow-up used no credentials. [Mounted contract supplement](../backend-contracts/frontend-api-endpoints.md#deployed-user-directory-supplement) · [Endpoint inventory](../api/API_INTEGRATION_MATRIX.md)

## Staff workspace and MFA follow-up

An additional credential-free HTTPS pass returned `200` for `/health/live`, `/health/ready`, `/api/v1/roles/public`, and `/api/v1/categories`. Unauthenticated `GET /api/v1/me` returned `401`. The JSON login preflight returned `204` with the exact `http://localhost:3000` origin and allowed `Content-Type` and `Authorization`. These checks establish connectivity and unauthenticated denial. Authenticated staff access and permission enforcement still require isolated test identities.

The documented production router excludes the administrative directory and team operations. The enrollment confirmation endpoint is documented as mounted. Its response fields were omitted from the handoff, and deployed recovery-code issuance remains unverified. The frontend handles the existing `data.recoveryCodes` integration with a user-initiated local text download and an acknowledgment step. Synthetic responses verify the file and the missing-code case. Typecheck, lint, production build, 49 unit/integration tests and 45 Chrome tests passed in this follow-up. [Production readiness](PRODUCTION_API_READINESS.md#staff-workspace-and-mfa-follow-up) · [Required staff contracts](REMAINING_WORK_BACKLOG.md#staff-contracts-required-before-connecting-the-ui)

## Prior December 17 connection evidence

**Decision** · The frontend is configured for EC2 and public reads pass from the documented local origin. Complete production acceptance remains pending. No hosted frontend origin or deployment workflow was identified, and this pass had no authorized EC2 or staging test identities.

## Connection and build

| Check | Result |
|---|---|
| HTTPS API | `https://13-210-128-182.sslip.io`, prefix `/api/v1`. Health routes are unversioned. |
| Diagnostic HTTP | `http://13.210.128.182:5000`. No requests were sent to this address in this pass. |
| DNS / TCP / TLS | Windows DNS returned A record `13.210.128.182`. Initial sandbox egress and some early connection attempts failed or timed out. An authorized retry completed in Chrome with DNS, TCP and certificate validation enabled. Diagnostic curl probes also passed with the hostname mapped to its verified A record and the TLS hostname preserved. |
| Reverse proxy / dependencies | HTTPS returned JSON from Nginx. All health probes returned 200 and readiness reported `HEALTHY`. App/auth database and Redis readiness are represented by the backend's readiness check. |
| CORS | Actual browser origin `http://localhost:3000`. Direct browser GETs received exact `Access-Control-Allow-Origin`. OPTIONS for JSON login, bearer `GET /me`, and bearer plus JSON `PATCH /individuals/me` returned 204. The methods list included GET, HEAD, POST, PUT, PATCH, DELETE and OPTIONS. The headers list included Authorization, Content-Type, X-CSRF-Token and Idempotency-Key. `X-Request-Id` was exposed. No login POST was sent. |
| Frontend configuration | `src/config/api-config.ts` selects `VITE_API_BASE_URL` for development, `VITE_STAGING_API_BASE_URL` for staging or `VITE_PRODUCTION_API_BASE_URL` for production. `.env.example` supplies the EC2 HTTPS origin for development and production. Staging requires its own explicit setting. |
| Hosted deployment | The repository has no tracked deployment workflow. GitHub returned an empty homepage, no visible Pages site and no visible deployment records. A hosted origin and its CORS policy could not be verified. The production bundle was rebuilt locally. |

Chrome also loaded the production bundle from the local test origin and made real EC2 requests. An intermittent browser DNS/network failure cleared on a retry using the verified A record for the API hostname. TLS validation stayed enabled. Bundle inspection found the configured HTTPS origin and `/api/v1` prefix. No deployment was performed.

### Public read evidence

All successful requests below had JSON responses and no redirects. Chrome loaded the registration and category pages against EC2 from the local frontend.

| Request | HTTP | JSON shape or UI result | Request ID |
|---|---:|---|---|
| `GET /health` | 200 | `{"status":"ok","state":"HEALTHY"}` | `827c4cb4-d509-4121-af95-f0a4d2a1e7fc` |
| `GET /health/live` | 200 | `{"status":"ok","state":"HEALTHY"}` | `f82cd67d-f192-465b-a55b-4959315a04f8` |
| `GET /health/ready` | 200 | `{"status":"ok","state":"HEALTHY"}` | `e7d4d3be-d8f9-48b3-82c7-dc5bae1e72f4` |
| `GET /api/v1/roles/public` | 200 | `data` contains six role records, rendered as six registration choices | `b10ca93b-196c-4677-bf32-a403a32aa91c` |
| `GET /api/v1/categories?page=1` | 200 | `{"data":{"items":[],"total":0}}`, rendered as an empty catalogue | `8aad6a78-1f55-4d7d-936d-625c38d1f7d9` |
| `GET /api/v1/me` without a token | 401 | `error: UNAUTHORIZED` and matching request ID | `bec9a239-7e1f-4573-90fc-f553407a99e8` |

## Customer integrations

| Area | Frontend integration | Backend evidence and remaining acceptance |
|---|---|---|
| Registration and login | Six public roles, 12–128-character registration password, confirmation and sign-in. Login uses the authenticated pair and verifies `/me`. | Backend smoke reported registration, login and `/me`. Fixture tests cover sign-in and routing. Current authenticated EC2 acceptance pending. |
| Refresh, logout, sessions and roles | Single-flight refresh replaces both tokens and replays only safe reads. Role switch keeps the refresh token. Logout clears the active workspace and cache. Session and role views use account APIs. | Backend smoke reported refresh, logout, revoked-session denial, and role/session reads. Role switching and revocation variants require authorized runtime tests. |
| Staff MFA | One login flow for TOTP enrollment, challenge and recovery. Factor replacement uses the existing staff session controls. | Mounted; handoff did not exercise MFA. Separately provisioned staff and authorized Super Admin assurance are required to test enrollment, recovery approval and replacement. |
| Individual | Profile create, read and biography update, profile initialization state, persisted dashboard counts. | Backend smoke reported create, read and dashboard. Current authenticated EC2 profile writes pending. |
| Influencer and public profile | Profile edits and visibility, categories, languages, INR minor-unit pricing, future availability, portfolio HTTPS links and public profile/portfolio. | Mounted. Full EC2 acceptance, public/private UUIDs, category seeds and allowed file-free portfolio flows remain unverified. |
| Organizations | Brand and Company creation, membership-scoped list/detail, rename, member reads, invitation lifecycle and eligible ownership transfers. Brand Manager can open authorized memberships. | Core operations are mounted and await scoped account testing. New invitation delivery returns 503 until SES is configured. |
| Notifications | Preview, unread badge, inbox, detail, mark one/all read and preference read/write. | Backend smoke reported reads. 204 and badge updates are covered in fixtures. Delivery and mutations need authorized acceptance. |
| Onboarding and privacy | Overview, active-role checklist, progress, prerequisite checks, preferences and consent reads. | Backend smoke reported reads. Server-verified completion and consent data need scoped account tests. Privacy modification/export is excluded. |
| Customer Support | Ticket list and pagination, create, detail, conversation history and replies. | Backend smoke reported representative create/list/detail/reply. Fixture covers history and conflict recovery. Current owner/foreign-owner acceptance is pending. |
| Customer Verification | Paginated history and details with persisted type and status. | Backend smoke reported list. Detail is mounted. Submission and resubmission require clean private file IDs and remain unavailable on this frontend. |

The December 11 inventory did not include customer Support and Verification. The December 17 reference adds five ticket/message operations and four verification operations, including two mounted writes blocked by file prerequisites. The December 11 tracker records eight nonproduction upload operations. EC2 excludes them. [December 17 deployed routes](../backend-contracts/public-api-endpoints.md) · [Backend-reported smoke](../backend-contracts/PUBLIC-IP-API-FRONTEND-HANDOFF.md) · [Operation matrix](../api/API_INTEGRATION_MATRIX.md)

## Dashboard coverage

| Role | Route | Connected scope and remaining dependency |
|---|---|---|
| Super Admin | `/super-admin` | Account and health services and public catalogue reads. Global controls, directory, staff promotion and invitations require the Super Admin API. |
| Admin | `/admin` | Staff account services and mounted public reads. Staff queues, assignments and platform metrics remain unavailable. |
| Team Manager | `/admin` | Restricted Team Manager navigation and account services on the shared layout. Team, task and workload scopes require backend APIs. |
| Team Member | `/team-member` | Account services. Assigned work, submissions and activity feeds require backend APIs. |
| Influencer | `/dashboard/influencer` | Creator profile, categories, languages, pricing, availability and portfolio links. Scoped EC2 acceptance pending. |
| Influencer Manager | `/dashboard/influencer-manager` | Shared marketplace account services. Manager profile and delegated creator actions require contracts. |
| Brand Manager | `/dashboard/brand-manager` | Shared account services and backend-authorized organization memberships. Delegated actions await scope acceptance. |
| Brand | `/dashboard/brand` | Brand organizations and shared account services. Ownership and member permissions require acceptance. |
| Company | `/dashboard/company` | Company organizations and shared account services. Ownership and member permissions require acceptance. |
| Individual | `/dashboard/individual` | Own profile and dashboard, shared account services, Support and Verification history. Authorized live acceptance pending. |

## Production blockers

| Type | Remaining dependency |
|---|---|
| Hosting and CORS | Identify the intended HTTPS frontend origin and deployment workflow. Allow that exact origin, publish the production bundle and check direct browser requests and SPA routes. |
| Test identities and permissions | Provision approved public multi-role, influencer, brand/company owner/member and separate staff/MFA accounts. Verify owner visibility, denied scope, rotation, revoked sessions, factor changes and sensitive action assurance. |
| Routes excluded | Super Admin controls, internal Teams, staff Support assignment, staff Verification review, category mutations, privacy export/deletion and other undocumented commercial and finance workflows. |
| Provider configuration | SES and invitation delivery, Meta/LinkedIn OAuth, Razorpay, specialist workers and Socket.IO. Universal staff and marketplace invitations also require their own authorization and lifecycle contracts. |
| File infrastructure | Private S3 storage, upload and download authorization, quarantine and real scanning. This blocks file-backed portfolio creation and verification submissions. |
| Seed data | Categories live and empty. Industries and subscription plans reported unconfigured by the handoff. Add approved records through the separate backend process. |

The previously supplied phase smoke script creates an account and a Support ticket. This pass used public reads, credential-free preflights and fixture mutations. No production write was submitted. Staging workflows and hosted production acceptance remain pending. [Prioritized backlog](REMAINING_WORK_BACKLOG.md)

## Test evidence

| Level | Result |
|---|---|
| Frontend checks | Typecheck, lint, production build, readiness generation and Git whitespace checks passed. |
| Unit and integration fixtures | 47 passed, including 429 handling, refresh serialization, role switching, MFA states, ownership invitation errors and Influencer/organization method and payload checks. |
| Browser fixtures | 40 passed in Chromium, including responsive and accessibility checks, staff role routing, sidebar accordion, customer Support, Verification and notification preview. |
| Isolated HTTP browser contracts | Two API-origin switch cases passed within the 40 browser tests. Both exercise login, bearer use, role dashboard and a recoverable profile edit. |
| Public EC2 reads | Five public routes passed over validated HTTPS. Unauthenticated `/me` returned 401. Local CORS passed for the Vite application and the production bundle test. |
| Authenticated EC2 / staging / hosted production | Accounts and hosted target were unavailable for this pass. Backend-reported smoke evidence remains recorded by operation. |
