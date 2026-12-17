# Frontend API handoff — EC2

For the complete shareable handoff, use [PUBLIC-IP-API-FRONTEND-HANDOFF.md](PUBLIC-IP-API-FRONTEND-HANDOFF.md), with its [endpoint reference](public-api-endpoints.md) and [integration examples](public-api-examples.md).

The backend is reachable from the public Internet. The frontend origin `http://localhost:3000` is allowlisted for browser CORS requests.

| Use | Base URL |
|---|---|
| Requested public IP and port | `http://13.210.128.182:5000` |
| HTTPS, recommended for login and tokens | `https://13-210-128-182.sslip.io` |

`sslip.io` resolves the IP in its hostname, so no owned domain setup is required. The HTTP endpoint sends request bodies and Bearer tokens unencrypted; use the HTTPS base for authentication and account data. An HTTP localhost frontend can call the HTTPS API. Both base URLs accept preflight requests with `Origin: http://localhost:3000`.

API routes start with `/api/v1`. The common success format is `{ "data": ... }`. Register with `POST /api/v1/auth/register` using `{ "email", "password", "displayName", "roles": ["INDIVIDUAL"] }`; password length is at least 12. Login with `POST /api/v1/auth/login` using `{ "email", "password" }`. The response contains `data.accessToken` and `data.refreshToken`. Send `Authorization: Bearer <accessToken>` on protected requests. Rotate with `POST /api/v1/auth/refresh` using `{ "refreshToken" }`, and replace both tokens with the response values. `POST /api/v1/auth/logout` revokes the current session. Tokens are returned in JSON; the frontend should keep them out of URLs and logs.

Live smoke checks passed through the public endpoints for health, public roles/categories, CORS preflight, register/login, `/me`, Individual profile initialization/read/dashboard, role and session reads, notification reads, onboarding, privacy reads, Support ticket creation/read/reply, verification list, refresh, logout and revoked-session denial. The repeatable script is `node scripts/smoke-ec2-api.mjs`; it creates a synthetic account and Support ticket on each run.

Production routes also include Influencer profile self-service, organization core operations, and further protected routes. Those were covered by earlier local tests but were not all exercised on this EC2 instance. Categories, industries and subscription plans are currently unconfigured, so catalogue-dependent UI screens may be empty. Public registration supports the six public roles; staff account and MFA flows require separately provisioned identities.

The following are not available as end-to-end production features: local upload and file scanning, staff Verification review, internal Team administration, staff Support assignment, Super Admin controls, SES invitations, Meta/LinkedIn OAuth, Razorpay, S3 storage, the unfinished specialist workers and Socket.IO. Some corresponding source routes are explicitly disabled in production. Do not treat an HTTP 404/503 from these areas as a frontend integration failure. See `docs/api-route-inventory.md` and `docs/final-backend-completion-tracker.md` for the implementation boundary.
