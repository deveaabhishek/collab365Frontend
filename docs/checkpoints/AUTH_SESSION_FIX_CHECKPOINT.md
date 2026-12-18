# Authentication session checkpoint

Created on 18 December 2026 at 12:49 IST in the Collabs Moves 365 frontend repository.

| Item | Value |
|---|---|
| Original branch | `feature/split-screen-auth-animations` |
| Baseline commit | `4c55873f9596a5eca6a45b63263ccc640922f2cc` |
| Private checkpoint ref | `refs/checkpoints/pre-auth-session-fix-20261218-1249` |
| Private snapshot commit | `3f02c74b43a056a2c5aab7cb0491ef0aeeeeabfd` |
| Working branch | `feature/secure-persistent-auth-session` |
| Preserved work | 33 tracked edits and 15 reviewed untracked source, test, and documentation files |

Git verified the full source snapshot against the working tree through a temporary index. Branch creation preserved the original working-tree status. The private snapshot excludes credentials, ignored environment files, dependencies, and generated builds.

The baseline passed typecheck, production build, 70 unit and integration tests, and 18 relevant Edge browser tests. Lint passed with the existing generated `logs/sample-staging-build/**` excluded.

## Findings before changes

- Login and completed MFA return a JSON bearer token pair. The frontend stores it in module memory and Redux holds the verified user. A reload or new tab loses both. The guarded routes previously redirected as soon as the Redux user was empty.
- The existing client already shared one refresh promise per credential generation within a tab and accepted the rotated pair. It treated every refresh failure as expiry, including network and service errors. Rotation and account scope exist on the server. The frontend evidence cannot establish whether production has duplicate session records.
- The login and MFA buttons used form state or React state to disable controls. Those states are reflected on a later render, so handlers could admit work before the disabled state appeared. Ordinary logout already attempted server revocation, then cleared the local state in a finally block. It left protected screens visible while awaiting the request and did not signal other tabs.
- The mounted contract and EC2 handoff document JSON refresh credentials and Bearer-authenticated session operations. This repository builds a static Vite frontend with no approved session server, storage, or cookie-mode adapter. Credential-free HTTPS probes returned `401` for `GET /api/v1/me` and `400` for an empty-body refresh. Neither response issued a cookie. Backend implementation and authenticated cookie issuance were unavailable for inspection. [Mounted contract](../backend-contracts/frontend-api-endpoints.md) · [EC2 handoff](../backend-contracts/PUBLIC-IP-API-FRONTEND-HANDOFF.md)

## Rollback

Use a new worktree to inspect or restore the full prior source without touching the active checkout.

```powershell
git rev-parse refs/checkpoints/pre-auth-session-fix-20261218-1249
git worktree add --detach ../collab365Frontend-pre-auth-session refs/checkpoints/pre-auth-session-fix-20261218-1249
```

The reference must resolve to `3f02c74b43a056a2c5aab7cb0491ef0aeeeeabfd`. Keep the snapshot local.

## Frontend changes

- Auth initialization validates any existing in-memory credentials through `GET /api/v1/me`. Protected routes wait for that check and retain their URL. An unavailable check offers retry or sign-in. A new document has no credentials to restore with the current transport.
- Login, enrollment confirmation and challenge verification reject overlapping submissions in one browser document. The frontend continues to route using the backend-confirmed role and retains the existing refresh token on a role switch.
- Refresh remains single-flight within a credential generation and replaces both tokens together. If the response is lost or ambiguous, the frontend gates protected content and avoids reusing the potentially consumed refresh token. Retry checks the current session. A fresh sign-in is needed if the access token no longer validates.
- Logout, current-session revocation and all-device revocation hide protected content, cancel authenticated requests, remove private queries, and use the existing revocation endpoints. The UI reports when the server result could not be confirmed. Ordinary logout retains its current-session scope.
- Successful revocation notifies open same-origin tabs to recheck their own session. The message carries no credentials or account data. The backend determines which other sessions remain valid. The browser also rechecks authenticated pages restored from its back-forward cache.
- The frontend uses no persistent credential store. Its source contains no legacy token-storage keys to migrate. Public catalog queries and unrelated browser preferences are preserved.

## Production persistence dependency

Current development uses the documented frontend origin `http://localhost:3000`. Deployments set `VITE_STAGING_API_BASE_URL` or `VITE_PRODUCTION_API_BASE_URL` to their approved HTTPS API origin. The documented production EC2 API is `https://13-210-128-182.sslip.io`. No new environment variables or database migrations are required for the frontend changes. [Production build and static hosting](../deployment/PRODUCTION_BUILD.md)

Secure refresh, hard reload, new-tab reuse and browser-reopen persistence require an approved same-origin HTTPS session service or a verified backend cookie mode. For the BFF approach, host it under the frontend origin, route only approved operations upstream, and store the backend token pair in a protected server-side store. Select a shared store and enforce atomic refresh locking across server instances before horizontal rollout.

The service must establish a fresh opaque session after authentication and staff MFA, use a host-only HTTP-only Secure cookie with explicit SameSite and a bounded lifetime, and return safe user state through a mounted session-check route. It must enforce server-side idle and absolute expiry, active-role and suspension checks, origin validation and CSRF protection, no-store session responses, and server-side revocation before clearing the cookie. Confirm deployment-specific CORS, CSP, cookie behavior and the expiry policy with isolated staff and public test accounts. [OWASP session management guidance](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) · [OWASP CSRF guidance](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)

Server session storage, cookie issuance and deletion, cluster-wide rotation, shared browser-session identity, expiry policy and production authenticated acceptance remain pending. The browser tests use synthetic sessions.

## Verification after changes

Typecheck, the production build, 74 unit and integration tests, and 63 Edge browser tests passed. The three sample-workspace browser tests passed in a separate opt-in run. Lint passed with the existing generated staging files excluded. The production build reported a 500 kB chunk-size warning. The new tests cover single initialization under Strict Mode, overlapping login submissions, ambiguous refresh, private cache cleanup on failed logout, cross-tab revalidation after all-device revocation, and Back and reload after logout.

For the frontend-only rollback, use the verified worktree above or redeploy the previously verified static artifact with its matching API configuration. The session changes were left in the feature branch's working tree because several edited files already contain separate local work.
