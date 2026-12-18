# Opt-in tab session persistence

The private rollback ref `refs/checkpoints/pre-session-storage-20261218-1309` resolves to `af3990de7808f4e8a99cdda4d6bd726ac8123801`. It captures the working source on `feature/secure-persistent-auth-session`, including the previous uncommitted session work, with `4c55873f9596a5eca6a45b63263ccc640922f2cc` as its parent. The snapshot was verified using a separate Git index and excludes ignored environment files and build output.

To inspect or run that version without disturbing newer changes, create a worktree at an unused location.

```powershell
git rev-parse refs/checkpoints/pre-session-storage-20261218-1309
git worktree add --detach ../collab365Frontend-before-session-storage refs/checkpoints/pre-session-storage-20261218-1309
```

## Deployment and security review

Set `VITE_AUTH_SESSION_STORAGE=true` in an approved frontend build or development environment. Restart Vite or rebuild. The fallback requires a secure browser context, an HTTPS API, and browser Web Locks. The default leaves tab persistence disabled. Set the flag to `false` and rebuild to roll back persistence behavior while keeping the session guards. On startup with persistence disabled, the app removes its saved credential entry.

The adapter writes one versioned pair under `cm365.auth.session.v1`, scoped to the current tab, frontend origin, API origin, and API version. It writes no passwords, MFA challenges, recovery codes, or user records. Staff enrollment waits for the existing recovery-code acknowledgment before activating and saving the session. The application never reads or writes credentials in local storage. It tries to remove an app-owned copy of the key from local storage and preserves unrelated settings. No other legacy credential keys were found in the frontend history.

Same-origin JavaScript can read sessionStorage, so a script injection on the frontend origin can expose credentials. Review the deployed CSP and script inventory before enabling this temporary mode. A browser can copy sessionStorage into a child tab. The app uses an exclusive Web Lock keyed by a random, credential-free ID so a competing copied tab drops its saved pair. Independent tabs still have independent sessions. [MDN tab storage behavior](https://developer.mozilla.org/en-US/docs/Web/API/Window/sessionStorage) · [OWASP session management guidance](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)

Bootstrap confirms the saved session through `GET /api/v1/me` and retains the requested route. Before sending a single-use refresh credential, the adapter removes that credential from the persistent record. A successful rotation replaces the whole pair. If the response is ambiguous or the tab reloads mid-rotation, the old refresh token stays out of storage. A session check can still succeed while the saved access token is valid. Otherwise users must sign in again.

Logout removes the tab entry before waiting on the revocation request. A late refresh cannot write credentials back. Standard sign out revokes the current session, and **Sign out everywhere** calls `POST /api/v1/sessions/revoke-all`. Successful revocation tells other open tabs to revalidate. On an unconfirmed server failure, this tab stays signed out and the app reports that remote revocation could not be confirmed.

The documented EC2 transport uses Bearer tokens and JSON refresh. HttpOnly cookie issuance, cookie deletion, and cookie-authenticated requests require a separately deployed, approved server contract with CSRF protection. The static frontend does not enable a cookie transport based on a failed request. [EC2 authentication contract](../backend-contracts/public-api-endpoints.md)

## Verification

Typecheck, the production build with the flag enabled, and 74 unit and integration tests passed. Edge passed 64 browser tests, with all three opt-in sample workspace tests passing separately. Lint excluded the existing generated staging files. The production build reported a bundle-size warning.

The persistence browser fixture verified public login, completed staff MFA, tab-copy isolation, direct navigation, hard refresh, transient validation failure, rotation, refusal to reuse an ambiguously consumed refresh token after reload, role-switch persistence, and immediate storage removal during all-device revocation. Other fixtures cover concurrent refresh requests, duplicate-submission prevention, current-session logout, and cross-tab revocation. Authenticated production behavior was not exercised.
