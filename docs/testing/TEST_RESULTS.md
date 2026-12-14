# Test results

12 December 2026:

- `npm run typecheck`: passed.
- `npm run lint`: passed after the matrix generator fix.
- `npm test`: 7 unit, route-guard and mocked API integration tests passed, including login-to-role and concurrent refresh.
- `npm run test:e2e`: 7 Chromium tests passed: 3 public navigation/mobile smoke tests and 4 axe accessibility checks on the public home, login, registration and categories pages.
- `npm run build`: passed; static output in `dist/`.
- Local backend public reads: `/health`, `/health/live`, `/health/ready`, `/api/v1/categories`, `/api/v1/roles/public` returned 200.
- Six dedicated public-role accounts logged in; `/api/v1/me` matched each active role. Read-only sessions, roles, notifications, onboarding, privacy and organization endpoints returned 200 for five roles. The sixth login initially met the documented five-per-minute rate limit, then succeeded after the window cleared.
- Dedicated INDIVIDUAL account: null profile read, create, update, read-back and dashboard succeeded.
- Dedicated INFLUENCER account: profile create/update, category and language writes, pricing, availability and private portfolio creation succeeded; six self-data reads returned 200. An unauthenticated read of the private profile returned 404.
- `npm run test:live`: individual and influencer browser login, profile display and logout passed against the local backend. The logout API response was checked. Axe found no detectable violations on either dashboard or profile screen.

No staff MFA, organization mutation or shared-data workflow was run. The authenticated HTTP checks used the approved local vault. Browser accessibility coverage includes four public pages and the individual and influencer dashboards and profiles; other roles and broader responsive audits remain open. A Playwright assertion failure once printed a local test password in tool output; rotate that dedicated test credential.
