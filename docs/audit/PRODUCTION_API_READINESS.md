# Collabs Moves 365 production API readiness

## User directory and privileged workflows

Admin and Super Admin share the All Users and role-filtered directory pages. The directory validates the owner-supplied HTTPS response and uses server totals and pagination. View Account shows the fields returned with the directory row. Team Manager and Team Member keep their assigned-work scope. [Route and filter inventory](PROJECT_READINESS_MATRIX.md)

After staff authentication and active-role confirmation, the frontend warms All Users, then the first pages of the six public categories. Super Admin also warms the three staff categories. Admin loads those staff categories on demand, subject to backend authorization. The queue runs at most two background requests at a time. TanStack Query keeps records in memory, marks them stale after 45 seconds, and discards inactive entries after three minutes. Session generation, active role, account ID and filters isolate the cache. Logout, role transition and current-session revocation cancel outstanding warmup work. Completed session changes clear protected queries.

The desired policy is global directory reads for `ADMIN` and `SUPER_ADMIN`, delegated routine writes and privileged change requests for `ADMIN`, and final approval and staff management for `SUPER_ADMIN`. Platform public invitations would be available to both roles. Staff invitations would be reserved for Super Admin. The deployed documentation has no verified contracts for these actions. There are no new backend routes, audit events, permissions or database migrations in this frontend change. Hosted-origin CORS, staging access, scoped test accounts, live issuance/delivery, and backend enforcement remain acceptance dependencies. [Implementation backlog](REMAINING_WORK_BACKLOG.md#user-directory-contract-and-permission-acceptance)

Directory fixtures cover MFA, HTTPS Bearer requests, route-to-role mapping, multi-role membership, pagination, filtering, cache reuse, logout cleanup and permission errors. The live HTTPS probe confirmed unauthenticated denial and localhost preflight. Authenticated role grants, combined filters and page limits still need verification with approved staff sessions. [EC2 verification](EC2_API_VERIFICATION.md#owner-supplied-user-directory)

## Staff workspace and MFA follow-up

The frontend inventory covers 213 public or role-specific paths, of which 74 have API consumers. The deployed API reference lists 82 operations. The frontend links to 80, including the organization invitation operation with SES delivery blocked. The two Verification submission operations require clean private files, so the UI offers history and detail until the upload and scanning workflow is available. [Route inventory](PROJECT_READINESS_MATRIX.md) · [Operation inventory](../api/API_INTEGRATION_MATRIX.md)

Staff preview routing, the sample role/workspace provider, and the preview login link were removed. User, team, task, submission and platform invitation pages without mounted services show availability information. Sidebar access and route scope still follow the active backend role. The Super Admin directory, CRUD, suspension, promotion and invitations require new deployed APIs. Admin scoped users and the Team Manager and Team Member assignment, draft and review workflows require server-enforced scope. [Required staff contracts](REMAINING_WORK_BACKLOG.md#staff-contracts-required-before-connecting-the-ui)

The existing enrollment confirmation call can display and download `data.recoveryCodes`. Chrome downloaded the actual Blob as text with synthetic codes and verified that fixture credentials and the provisioning secret were absent from the file. The acknowledgment control gates workspace entry when codes are supplied. Tests cover success without codes, invalid TOTP retry, enrollment routing for all four staff roles, and challenge sign-in. The dated handoff does not specify the response schema or prove production issuance of codes. [EC2 verification](EC2_API_VERIFICATION.md#staff-workspace-and-mfa-follow-up)

Typecheck, lint, the production build, 49 unit/integration tests and 45 Chrome tests passed. Browser role guards and outgoing request behavior were exercised against fixtures. The current check did not include backend tests or real authenticated mutation tests.

The frontend is buildable. Full production acceptance depends on an approved hosted HTTPS origin and its EC2 CORS allowlist, an isolated staging deployment, provisioned staff accounts and the deployed backend source or schema. The project source was checkpointed before editing. Roll back a frontend release by restoring its previous verified static artifact and configuration, then rechecking deep links and CORS. Backend changes, authenticated EC2 checks and nonproduction backend mutations require separate acceptance. [Deployment and rollback](../API_CONNECTION_GUIDE.md#verify-and-roll-back)

Changed frontend code includes `LoginPage.tsx`, `RecoveryCodesStep.tsx`, `src/api/endpoints.ts`, `App.tsx`, `workspace.ts`, `SettingsPage.tsx`, shared staff layout and availability components, and the staff dashboard/module pages. Removed code includes `src/features/preview/`, staff directory and task previews, and the invitation planning catalog. Updated tests cover auth, recovery downloads, preview URLs and role-scoped routes. The endpoint/readiness generators and their Markdown and JSON outputs carry the updated evidence.

## December 17 EC2 integration

The production bundle targets `https://13-210-128-182.sslip.io`. Direct browser public reads and the local CORS origin passed. Customer Support and Verification history now use the documented production contract. Account-level EC2 acceptance, the hosted frontend origin and its CORS allowlist remain pending. The December 11 material below describes historical evidence. [EC2 verification report](EC2_API_VERIFICATION.md) · [Deployed route reference](../backend-contracts/public-api-endpoints.md)

## Phase 2 integration update

The feature and endpoint counts are unchanged. Current backend source and OpenAPI were still unavailable, no approved staging origin was configured, and the local health probe could not connect. The public staging preflight exited before making requests. The current number of mounted operations and the production compatibility of privileged workflows remain unverified. A pre-change ZIP in `test-results/checkpoints/phase2-prechange-efc2216-20261215T103808Z.zip` contains the frontend working files and a manifest with its base commit and tracked deletions. It was reopened and verified with 268 files and four tracked deletions. Environment files and credential material were excluded.

| Phase 2 scope | Isolated evidence and changes |
|---|---|
| Registration and public catalogue | `GET /api/v1/roles/public`, `GET /api/v1/categories`, and `POST /api/v1/auth/register` fixtures exercise public role filtering, the registration payload, catalogue failure, and recovery to an empty-state response. These replace two previously non-deterministic live browser dependencies. The read-only staging preflight is separate. |
| Authentication and sessions | `POST /api/v1/auth/login`, `GET /api/v1/me`, `POST /api/v1/auth/refresh`, `POST /api/v1/auth/switch-role`, `POST /api/v1/auth/logout`, `GET /api/v1/sessions`, `GET /api/v1/sessions/current`, `GET /api/v1/sessions/:sessionId` and `DELETE /api/v1/sessions/:sessionId` use existing client functions. Tests cover denied and confirmed role switches, retained refresh credential when the fixture returns only an access token, logout, and denied and successful revocation. The verified role and destination now commit together so the outgoing guard cannot interrupt the handoff. Revocation refreshes session state and clears stale selected details. |
| Staff MFA | `POST /api/v1/auth/mfa/enrollment/start`, `POST /api/v1/auth/mfa/enrollment/confirm`, and `POST /api/v1/auth/mfa/challenge/verify` exercise invalid codes, recovery code acknowledgement during enrollment, and expected routing for all four staff roles. The client keeps the earlier account's QR result out of later sign-in attempts and prevents an account change while the MFA request is pending. |
| Organization membership | `POST /api/v1/organizations/:id/invitations`, `POST /api/v1/organizations/invitations/accept`, and `DELETE /api/v1/organizations/:id/invitations/:invitationId` now have isolated request assertions covering Editor/Viewer contract scope, unavailable delivery, token placement, acceptance and revocation. No email was sent. These operations do not create staff access. |
| All Users, staff promotion, universal invitations and operations | No new endpoint was implemented or connected. The critical new user → All Users → pending staff assignment → acceptance → MFA → workspace flow, invitation expiry/resend, staff suspension, email delivery, and privileged backend authorization remain gated. Scope-filtered dashboard aggregates and operational actions still require confirmed mounted contracts. |

**Phase 2 source:** `src/app/AppProviders.tsx`, `src/features/auth/useAuth.ts`, `src/layouts/DashboardLayout.tsx`, `src/pages/auth/LoginPage.tsx`, `src/pages/dashboard/SettingsPage.tsx`, `scripts/verify-staging-public.mjs`, and `package.json`. Verification changes are in `playwright.config.ts`, `tests/e2e/{public,admin,super-admin,team-manager,team-member}.spec.ts` and `tests/integration/auth.test.tsx`. Evidence generation changes are in `scripts/generate-api-matrix.mjs` and `scripts/generate-readiness.mjs`, with the regenerated endpoint and readiness inventories. [Phase 2 handoff](REMAINING_WORK_BACKLOG.md#phase-2-handoff) · [Staging preflight instructions](../API_CONNECTION_GUIDE.md#phase-2-staging-preflight)

| Phase 2 check | Result |
|---|---|
| `npm run typecheck`, `npm run lint`, `npm run build -- --mode development` | Passed. |
| `npm test` | 44 passed across 9 files, including 8 added contract cases. |
| `npm run test:e2e` using installed Chrome | 39 passed, including both origin-switch cases and responsive/role-boundary checks. Public catalogue and role selection use explicit isolated fixtures. |
| `npm run test:staging:public` | Blocked before requests by missing approved `VITE_STAGING_API_BASE_URL`. |

Configuration-only switching remains verified for the documented compatible frontend modules. The staging public and authenticated gates and the production acceptance gate remain open. Results from isolated fixtures do not verify backend staff scope, identity coexistence, mail provider delivery, staff suspension, or invitation expiration and token lifecycle.

## A. Executive summary

**The frontend can switch its documented HTTP services to a compatible origin by changing central configuration and rebuilding. Production acceptance is pending.** Two controlled browser runs used different isolated HTTP origins and the same frontend code. They exercised login, active-role routing, dashboard reads, paginated notifications, and rejected and successful profile updates.

This audit records **235 feature entries**, including 129 existing staff module screens, exact role routes, deliberately restricted routes, and required capabilities without routes. The [feature matrix](PROJECT_READINESS_MATRIX.md) and [machine-readable manifest](api-readiness.json) contain status and evidence per entry. Two entries meet the locally verified frontend scope, the landing page shell and access-denied rendering.

The [mounted contract baseline](../backend-contracts/frontend-api-endpoints.md) records 73 operations on **11 December 2026**. The available root endpoint copy is byte-identical to that contract. A separately named frontend-api-endpoints(2).md was unavailable. The [endpoint inventory](../api/API_INTEGRATION_MATRIX.md) found 72 current frontend or transport consumers. The root onboarding read has an adapter only. The **current number of mounted endpoints is unknown**.

### Evidence boundary and discrepancies

This checkout contains the Vite frontend. Read-only inspection of the two adjacent Next.js applications found separate cookie-session staff, catalogue, workspace, and proxy handlers and historical integration reports. Their contracts differ from this frontend's bearer-token API. No matching backend router, controllers, Prisma schema, migrations, or backend OpenAPI source was found. The local health probe could not connect. No approved production or staging origin was available for acceptance.

| Item | Historical baseline | Later evidence or current frontend source | Current mount / tests |
|---|---|---|---|
| 73 operations | Documented as mounted | All 73 have frontend client functions. Controllers and validators are outside the available source. | Current mount unknown. Historical and controlled tests are tracked separately. |
| Uploads and downloads | Absent from baseline. Portfolio accepts HTTPS links. | Later R1 tracker reports eight nonproduction operations, Prisma/RLS changes, quarantine and scanner-outage tests. | Exact routes and production mount unknown. Clean release, genuine ClamD and storage versioning still pending in tracker. |
| Staff MFA | Mounted. Local encryption configuration was initially missing. | Tracker reports local key setup and staff login requiring enrollment. | Successful enrollment, recovery, factor replacement, and production configuration unverified. Controlled tests deny access during incomplete MFA. |
| Organization invitations | Editor/Viewer invite, revoke, and authenticated acceptance for one organization. Local delivery recorded as unavailable. | Tracker says the invitation worker was preserved and production SES dispatch was untested. | No live delivery tested. No documented authorized platform invitation or promotion contract. |
| Health, catalogue and CORS | Public reads documented. | Neighboring historical report observed successful public GETs, a 500 for invalid catalogue page, and a development tunnel CORS failure. | Current loopback offline. Controlled HTTP test passed preflight. No historical tunnel evidence establishes production readiness. |
| Razorpay | Conditional nonproduction server-to-server webhook outside baseline frontend operations. | Later checkpoint leaves settlement and ledger/account mapping work pending. | Current deployment unknown. The browser never calls the webhook. |
| Neighboring Next.js staff prototype | Separate cookie session and own auth response contract. | Next.js route handlers and BFF documentation are present, alongside test fixtures. | No substitution or traffic attempted. This React app expects bearer tokens, versioned auth endpoints and a separate MFA exchange. |

The [later backend tracker](../backend-contracts/final-backend-completion-tracker.md) describes PostgreSQL, Prisma, Redis, application/auth databases, object storage, email worker, and payment work. Neither those reports nor the frontend can attest to the current deployment framework, controllers, repositories, logging configuration, grants, migrations, database connectivity, or provider settings. Per-route backend handlers, services, database dependencies and current error enum are represented as unknown in the endpoint JSON. No backend, database or credential vault was edited or accessed for runtime verification.

## B. Verified functionality

- **Public frontend and guarded navigation.** Landing, registration navigation, shared staff navigation, role denial and mobile behavior passed controlled browser checks. The frontend guard controls rendering. Backend authorization requires separate verification.
- **Controlled HTTP.** The browser sent the expected login JSON and bearer headers to the selected origin. Tests verified the Individual dashboard request, two notification pages, a safe 422, preservation of the form input, and the updated biography after a deliberate retry.
- **Controlled authentication.** Integration tests verify login and the current-user round trip, one refresh for concurrent 401s, rotating credentials, expired-context mutation behavior, stale refresh after sign-out, and denial during an incomplete MFA challenge.
- **Historical HTTP.** The earlier evidence inventory records five public 200s, 29 authenticated 2xx results, and a private-profile 404. Individual and Influencer profile evidence covers historical local accounts. Current acceptance remains separate.

## C. Frontend interaction audit

Installed stack includes React 19.3.1, React Router 7.18.7, Vite 8.4.2, TypeScript 6.0.3, Redux Toolkit 2.16.0, TanStack Query 5.108.7, Axios 1.22.0, React Hook Form 7.93.0, Zod 4.6.7, and Tailwind CSS 4.3.5. Recharts 3.11.3 is installed. Operational dashboard chart integration is absent. The shared dark-purple staff layout serves all four staff roles, including the restricted Team Manager workspace.

| Surface | Source/data behavior | Interaction coverage and gaps |
|---|---|---|
| Landing, catalogue, public influencer | Static landing copy/assets. Catalogue and public profiles use central query services. | Loading, errors, empty lists, UUID checks and public HTTPS portfolio links. Catalogue UI reads the first page. No waitlist workflow in this Vite app. |
| Registration and login | Registration uses server catalogue intersected with public roles. Auth uses backend credentials, MFA challenge responses and active role. | Auth failure preserves input. Staff recovery/request approval screens are incomplete as an operational workflow. Password reset and account email verification routes are absent. |
| Six member workspaces | Account shortcuts, own notifications and onboarding progress. Individual and Influencer call their dashboards. | Other public roles have no dedicated dashboard aggregate. Missing counts are omitted. Profile and organization routes reject unsupported active roles. |
| Self-profiles | Individual read/create/update. Influencer creator profile, taxonomy, languages, decimal-string rates, offset-aware availability, and portfolio CRUD. | Category saves wait for verified category queries. Portfolio shows loading/error/empty states and failed edits stay open. Portfolio uses URLs. Response shapes, replacement semantics and actual public asset access need live contract verification. |
| Organizations | Brand, Company, Brand Manager list/detail/create/update, members, scoped invitation and ownership transfer. | Transfer starts with reauthentication. Member invite actions submit to the organization API. Delivery and cross-object scope remain unverified. Universal invitations are separate. |
| Notifications | All active roles use own inbox, unread count, preference, read and read-all operations. | Paging uses the documented default size. Error and empty views differ. Confirm paging metadata, preference restrictions, delivery and count reconciliation live. |
| Settings and onboarding | Account sessions, roles, privacy reads, staff MFA actions and public role-based checklist/step confirmation. | No privacy writes. Missing email/phone and manager-profile fulfillment. MFA factor replacement handoff stays in memory. Verify revocation, UX for recovery approval, and real persisted step validation. |
| Staff dashboards | Own current session, assigned/active roles, recent readiness and MFA status. | All operational totals stay unavailable. No bulk fetch to derive platform KPIs. Staff authorization at API/object scope remains unverified. |
| Staff operational routes | All dynamic route IDs and pages are enumerated in the matrix. Most use shared pending renderers. | Directory schemas, review queues, blank task boards, team and report actions are disabled where APIs are missing. Check requested permissions and filter/export behavior after the backend mounts compatible contracts. |
| Invitations and collaboration programs | Guarded Invitation Center has nine type descriptions and unavailable counts. Company program routes are absent. | Existing-user promotion, invitation acceptance, program intake, creator asset and production services require backend work. |

The source scan found Axios at the transport layer and no direct business fetch, raw XMLHttpRequest, WebSocket, or persistent browser credential storage in this frontend. Loopback fixtures are confined to local configuration or tests. MSW and Playwright supply synthetic API data in automated tests. Staff workspace entry uses the sign-in flow and role guards. Staff modules without a deployed API show an unavailable state.

## D. Missing features and promotion workflow

The [backlog](REMAINING_WORK_BACKLOG.md) specifies role-scoped directories, invitations/promotion, staff teams, campaigns/applications, deals/collaborations, tasks/reviews, verification/social evidence, uploads, messaging/support, collaboration programs, membership/credits/finance, reporting and realtime.

Public signup is implemented for public roles. The Super Admin directory is frontend-only. Platform staff assignment, pending acceptance and universal invitations lack mounted contracts. Staff MFA and the three dashboard experiences are existing separate facilities. Before activation, verify current identity reuse, retain established marketplace access according to the backend policy, enforce the server-bound invitation scope and require staff MFA. [Invitation workflow handoff](../super-admin/INVITATIONS_ONBOARDING.md)

## E. API mapping and consistency

The [endpoint Markdown](../api/API_INTEGRATION_MATRIX.md) and [endpoint JSON](../api/API_INTEGRATION_MATRIX.json) record every baseline operation, path/query/body notes, frontend consumers, historic HTTP evidence and controlled tests. The readiness manifest uses null for current mount when source and runtime are unavailable. Its contract-tested field means at least one linked operation has controlled coverage. It does not mark a complete feature workflow tested against the real backend.

The app validates the response envelope and rejects an HTML rewrite presented as a healthy service. Most field mapping still uses flexible record and list readers. Obtain the deployed schemas and representative responses before tightening them. Validate UUIDs, page number/size and totals, response IDs, availability and reporting offsets, decimal-string minor units, role/organization relationships, evidence revisions and accepted agreement versions. The local test covers exact login/profile bodies and page query encoding. The invitation and finance contracts cannot be inferred from the UI.

## F. Security readiness

Access, refresh, and MFA handoff credentials stay in memory. A refresh is scoped to its session generation, rotates both credentials and does not restore a newer or logged-out session. A safe read can replay once. A mutation needs deliberate resubmission after refresh. The frontend rechecks active role through the current-user endpoint after role switch and clears cached data. A challenge does not establish a completed session.

Axios errors expose bounded status, error code and request identifier with safe client messages. Transport errors and timeout are distinguished. Server messages are excluded from UI error text. The normal bearer transport does not opt into cross-origin cookies. A cookie adapter requires separate CSRF, CORS and session policy. Controlled route denial and MFA tests cannot establish server object scope, finance policies, export permission, token expiry, production logging, secure storage or hosted CORS. Backend authorization and allowed/denied contract tests are cutover gates.

## G. Environment readiness

Local configuration is loopback and the listener was unavailable. Approve and set separate stage and production HTTPS origins. A production build requires its explicit variable and rejects loopback. Site hosting, DNS/TLS, CDN rules, actual frontend/backend CORS, DB/Redis, staff encryption, private scanned storage, email, payment provider, platform jobs and rollback settings require deployment evidence. Infrastructure templates in this repository describe Nginx or S3/CloudFront style static hosting. They do not attest to an installed provider. [Exact configuration, rebuild and rollback](../API_CONNECTION_GUIDE.md)

## H. Initial audit quality checks

| Command or check | Result |
|---|---|
| `npm run typecheck`, `npm run lint` | Passed. |
| `npm test` | 36 tests passed across 9 files, including API config, refresh behavior, in-memory MFA handoff and HTML health-response rejection. |
| `npm run build -- --mode development` | Passed. |
| Staging and production Vite builds with isolated HTTPS example origins | Both built and included only the selected target origin. Checks found no loopback API fallback or offline staff preview code. No request was made to these example origins. |
| Production build without the production API origin | Rejected as expected before building. |
| `npx playwright test api-origin.spec.ts` | Both configuration-switch cases passed. |
| `npm run test:e2e` with installed Chrome | 37 passed, 2 blocked failures. Live registration role selection and public catalogue list could not load because the local API listener was unavailable. No endpoint HTTP error response was observed in these cases. |

The two isolated configuration-switch cases passed. The fixture verified host selection, methods, paths, headers, JSON, page queries, response parsing, write failure/input recovery and success. Tests used synthetic identities and no real invitation deliveries, payments or production records. No verified file transport exists to exercise, and current live registration, successful MFA, role switch, revocation, file, provider, and privileged workflow acceptance remain pending.

## I. Production blockers

1. Obtain the current mounted route export or versioned backend source and exact staging revision.
2. Supply approved staging and production origins, HTTPS and CORS evidence, redirects/SPA hosting and a known-good rollback artifact.
3. Validate actual identity/session, staff MFA, object scopes, write permissions and isolated account evidence.
4. Verify database/Redis, email, file scanning, storage and payment provider prerequisites before turning on dependent workflows.
5. Close the documented missing API and data-policy backlog for intended launch features.

## J. Recommended implementation sequence

Verify the staging target and compare its schemas with the endpoint matrix. Close auth, MFA and object scope gates before enabling privileged writes. Implement scoped directories, staff invitation and promotion acceptance, then authorized operational workflows and file dependencies. Bring reports, providers, reconciliation and advanced programs online after their independent acceptance. Deploy only the verified feature set. [Prioritized backlog](REMAINING_WORK_BACKLOG.md)

## K. Change index

| Files | Change |
|---|---|
| `.env.example`, `src/config/api-config.ts`, `src/config/env.ts`, `vite.config.ts`, `vitest.config.ts` | Separate target variables, shared config validation, injected effective config and isolated test defaults. |
| `src/api/client.ts`, `src/api/endpoints.ts`, `src/api/token-manager.ts`, `src/app/query-client.ts` | Shared transport, safe errors, validated envelopes and health, generation-scoped refresh, in-memory handoff and bounded query retries. |
| `src/features/auth/useAuth.ts`, `src/pages/auth/LoginPage.tsx`, `src/pages/dashboard/SettingsPage.tsx` | Verified active-role routing, session replacement, explicit incomplete MFA handling and memory-only replacement enrollment. |
| `src/pages/dashboard/ProfilePage.tsx` | Accurate portfolio and creator setting read states, category readiness checks and recovery of failed edits. |
| `playwright.config.ts`, `tests/e2e/api-origin.spec.ts`, `tests/integration/auth.test.tsx`, `tests/unit/api.test.ts`, `eslint.config.js` | Installed-browser option, real isolated transport tests, auth/config regressions and lint exclusion for generated test artifacts. |
| `package.json`, `scripts/generate-api-matrix.mjs`, `scripts/generate-readiness.mjs` | Regeneration command, baseline request inventory, current source consumer discovery, and routed/pending feature generation. |
| `docs/api/API_INTEGRATION_MATRIX.md`, `docs/api/API_INTEGRATION_MATRIX.json`, `docs/audit/PROJECT_READINESS_MATRIX.md`, `docs/audit/api-readiness.json` | Endpoint and feature inventories with historical, controlled, unknown and blocked states. |
| `README.md`, `docs/deployment/PRODUCTION_BUILD.md`, `docs/API_CONNECTION_GUIDE.md`, `docs/audit/PRODUCTION_API_READINESS.md`, `docs/audit/REMAINING_WORK_BACKLOG.md` | Build, staging, rollback and acceptance procedures, evidence report and prioritized dependencies. |
