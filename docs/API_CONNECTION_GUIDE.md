# API connection guide

## Configuration and cutover

The single configuration resolver is [src/config/api-config.ts](../src/config/api-config.ts). [vite.config.ts](../vite.config.ts) injects only the selected public configuration into the static application through [src/config/env.ts](../src/config/env.ts). The frontend deployment is a build-time selection. Restart Vite for development changes and rebuild/redeploy static artifacts for staging or production changes. [Vite environment variables and modes](https://vite.dev/guide/env-and-mode)

| Target | Vite command | Required origin setting | Behavior |
|---|---|---|---|
| Local | `npm run dev` | `VITE_API_BASE_URL` | The example uses `https://13-210-128-182.sslip.io`. Without configuration, development defaults to `http://127.0.0.1:3000`. |
| Local build | `npm run build -- --mode development` | `VITE_API_BASE_URL` | Build verification only when the target is loopback. |
| Staging | `npm run build -- --mode staging` | `VITE_STAGING_API_BASE_URL` | Explicit non-loopback HTTPS origin. |
| Production | `npm run build` | `VITE_PRODUCTION_API_BASE_URL` | Explicit non-loopback HTTPS origin. Missing or unsafe settings fail the build. |

Set the variable in the deployment environment or its mode-specific ignored file such as `.env.staging.local` or `.env.production.local`. Use the origin alone. In PowerShell, set `$env:VITE_PRODUCTION_API_BASE_URL = 'https://13-210-128-182.sslip.io'` and run `npm.cmd run build`. Staging requires an independently approved `VITE_STAGING_API_BASE_URL`. Each mode reads its own origin variable, including when `.env.local` exists. Confirm the exact hosted frontend origin in the backend CORS allowlist before deploying. [EC2 verification report](audit/EC2_API_VERIFICATION.md)

Vite development uses `http://localhost:3000`. This exact origin passed the EC2 CORS checks. Vite stops if port 3000 is occupied. A different local or hosted frontend origin needs its own allowlist entry. The browser calls EC2 directly over HTTPS. Keep the plain HTTP endpoint `http://13.210.128.182:5000` for approved, non-sensitive reachability checks.

`VITE_API_VERSION` defaults to `/api/v1` and applies to versioned operations. The three health paths are unversioned. Use another prefix only after verifying the same contracts there. `VITE_API_TIMEOUT_MS` defaults to 15000 and accepts an integer from 1 to 120000. HTTP is the only normal transport. There is no exposed request-logging switch and the Axios clients do not opt in to cross-origin cookies. Backend mail, storage, payment, database, and authentication secrets belong in server configuration.

## Client contract

The feature API objects in [src/api/endpoints.ts](../src/api/endpoints.ts) are the request boundary. [src/api/client.ts](../src/api/client.ts) provides Axios instances with one transport configuration for public and authenticated calls. Public calls do not attach an access token. The authenticated client adds the in-memory bearer header. Axios handles query encoding, JSON, timeouts, and abort signals when supplied. Most successful operations require the documented `data` envelope. Health returns its raw body and documented no-content actions ignore it. List/display helpers still accept several legacy envelopes. Exact field, paging, and error-enum normalization requires the current backend schemas.

Login requires an authenticated token pair, handles staff MFA enrollment or challenge when required, calls `/api/v1/me`, and routes using the returned active role. Role switching replaces the access token, retains the current refresh token, clears the prior cache and rechecks `/me`. Access, refresh and MFA handoff tokens live in memory. An expired request can trigger a single shared refresh for its session generation. A safe read can replay once. A failed mutation returns a retry message after successful refresh so it can be submitted deliberately. Authenticated logout calls the backend and clears client state.

Transport failures show safe status-based messages rather than raw server messages. Normalized errors can retain bounded status, code, and request identifier. Query retries are limited to one transient failure by default. Forms do not have an automatic mutation retry. The audit found no application `fetch()`, raw XHR, WebSocket, or persistent client token storage. All staff workspace routes use authenticated role guards in development and production. Synthetic data is supplied by automated test fixtures.

After staff enrollment, the login screen reads the optional `data.recoveryCodes` field from the existing client integration. When codes are returned, users can download a local text file and acknowledge safe storage before entering their workspace. If the response contains no usable codes, the screen shows recovery guidance and allows sign-in to continue. The deployed handoff documents the confirmation request but leaves the exact response schema unverified.

Portfolio forms submit HTTPS links. Customer Support uses the owner-scoped ticket and message routes. Verification uses owner-scoped history and detail. New verification submissions require clean private files. The December 17 production contract excludes uploads and scanning. [Deployed contract](backend-contracts/public-api-endpoints.md)

`GET https://13-210-128-182.sslip.io/api/v1/admin/users` is the designated private All Users endpoint for active Admin and Super Admin roles after staff MFA. Frontend calls use the central HTTPS origin and the existing Bearer session. The observed preflight confirms CORS for `http://localhost:3000`. The private GET still requires verification with both approved roles to confirm response structure, role grants, page limits and field visibility. Verify separately whether the hosted frontend origin is allowed. [Directory verification](audit/EC2_API_VERIFICATION.md#owner-supplied-user-directory)

The shared All Users page requests `page=1&size=20` through `userDirectoryService.getUsers` when a staff session is established and the API origin uses HTTPS. The service accepts the confirmed optional keys `page`, `size`, `role`, `accountType`, and `status`, and forwards the cancellation signal. Until the response contract is verified, the page reports the request result and safe request IDs. It does not display or cache an opaque directory payload. `VITE_ADMIN_USERS_API_URL` is not used. Keep the HTTPS origin in `VITE_API_BASE_URL` and the version prefix in `VITE_API_VERSION`.

## Verify and roll back

1. Obtain the deployed revision, mounted route export or OpenAPI file, approved frontend and API origins, and isolated test accounts. Confirm HTTPS, health readiness, exact cross-origin request/preflight behavior for the frontend origin, and the headers/methods used by the clients. Use the bearer contract. A cookie-based backend needs a separate reviewed adapter and CSRF policy.
2. Run `npm run typecheck`, `npm run lint`, and `npm test`. Run `npx playwright test api-origin.spec.ts` to prove the origin switch on isolated HTTP servers. Set `PLAYWRIGHT_CHANNEL=chrome` if using installed Chrome. Run `npm run audit:readiness` to refresh the inventory.
3. Build the staging artifact after setting its origin. In browser Network tools confirm that login and public catalogue use the approved origin, login is followed by the correct MFA flow where required and then `/me`, and staff and marketplace routes match the returned role. Inspect header presence and request/response shapes on the isolated system. Keep secrets out of screenshots and exported HARs. Verify a paginated list, a reversible isolated write, read-after-write, denied access, session rotation and revocation, and a service failure. Use a mail sink and provider sandbox when applicable.
4. Build production with the independently verified production origin. Inspect `dist/` for known incorrect origin strings and preview code. For example, run `rg -l 'http://127\.0\.0\.1:3000|http://localhost:3000|Offline preview' dist`. Confirm DevTools requests against the deployed approved host. Preserve hashed asset caching and the SPA rewrite for deep links. [Static deployment](deployment/PRODUCTION_BUILD.md)
5. Keep the previous verified artifact and its origin together. If routing, CORS, authentication, or contract checks fail, restore that artifact and revalidate the CDN entry document. Rollback changes the frontend artifact only. It does not roll back backend data or safely reverse a server mutation.

The [endpoint inventory](api/API_INTEGRATION_MATRIX.md) distinguishes documented operations and current test evidence. The [readiness report](audit/PRODUCTION_API_READINESS.md) covers unavailable APIs and deployment blockers. An origin switch alone cannot activate absent operations or authenticate against a different contract.

## Phase 2 staging preflight

Once the backend owner supplies an approved HTTPS origin, set `VITE_STAGING_API_BASE_URL` using the staging settings above and run `npm run test:staging:public`. This opt-in command uses the same effective staging configuration as the frontend build. It makes credential-free GET requests for the three health checks, public roles and a small catalogue page. It rejects redirects and reports path and check status without printing response bodies. An absent or invalid staging configuration blocks the run before any probe.

Set the optional `IM365_STAGING_FRONTEND_ORIGIN` to the approved frontend HTTPS origin to check the public CORS response and a credential-free Authorization preflight on `GET /me`. A passing preflight is evidence for connectivity and those public shapes only. Compare the current mounted route export with the historical inventory and verify authenticated registration, MFA, rotation, role switching, signing out, and revocation using approved isolated accounts before any staff escalation workflow is enabled.

The default Playwright suite uses a separate test frontend on port 5183 and synthetic public API fixtures for role selection and catalogue failure/recovery. Staging availability is assessed by the explicit preflight. Local browser fixture passes do not replace live backend evidence.
