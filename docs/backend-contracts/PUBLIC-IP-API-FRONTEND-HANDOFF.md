# Influencer Moves 365 — public API handoff

**Updated:** 17 December 2026  
**Audience:** Frontend developers connecting a local application to the EC2 backend  
**Backend:** Node.js API on the EC2 instance `ec2-13-210-128-182.ap-southeast-2.compute.amazonaws.com`

This document describes the backend that is actually running on the public IP. The [endpoint reference](public-api-endpoints.md) lists its production routes; the [integration examples](public-api-examples.md) contain copyable requests and a browser client pattern. The frontend application itself is not in this repository.

## 1. Connection details

| Purpose | Value |
|---|---|
| Requested public IP API | `http://13.210.128.182:5000` |
| HTTPS API for login, tokens and user data | `https://13-210-128-182.sslip.io` |
| API prefix | `/api/v1` |
| Local frontend origin allowed by CORS | `http://localhost:3000` |
| Health/readiness | `/health/live`, `/health/ready` |
| Payload format | JSON; `Content-Type: application/json` |
| Protected request header | `Authorization: Bearer <accessToken>` |

The `sslip.io` hostname resolves to the public IP encoded in its name and already has a valid TLS certificate. It requires no owned domain setup. **Use HTTPS for credentials, tokens and personal data.** Port 5000 is plain HTTP and does not encrypt traffic. A frontend running at `http://localhost:3000` can call the HTTPS API directly; browser CORS preflight was verified. Do not put an access or refresh token in a URL, browser log or analytics event.

If the frontend later runs on a different port or hostname, provide its exact origin (scheme, hostname and port). CORS must be updated on EC2. `localhost` means the frontend developer's own computer; it is not the EC2 address. If the EC2 public IP changes, both URLs will need updating. A stable Elastic IP is recommended before distributing the API widely.

## 2. Current deployment and verified behavior

The API, Nginx, PostgreSQL and Redis services are running. Nginx exposes HTTP port 5000 and HTTPS port 443; the Node process, PostgreSQL and Redis listen only on EC2 loopback. `/health/ready` reports healthy only when the required database and Redis connections pass.

The live smoke check through the public endpoints passed for:

- Public health, roles and categories; CORS preflight from `http://localhost:3000` on both base URLs.
- Public registration and login, `/me`, token refresh, logout and denial of the revoked session.
- Individual profile initialization, read and dashboard.
- Assigned and active role reads; session reads.
- Notifications, onboarding and privacy reads.
- Customer Support ticket list, create, detail and reply; Verification list.

The smoke script is [scripts/smoke-ec2-api.mjs](../scripts/smoke-ec2-api.mjs). It creates a synthetic account and Support ticket each time it runs. The test does not prove every role, permission or business workflow.

## 3. Authentication contract

1. `POST /api/v1/auth/register` with an email, password, display name and one or more **public** roles. The password must be 12–128 characters. Registration returns `201` and a user record; it does not return a login token.
2. `POST /api/v1/auth/login` with the email and password. A public account receives `data.accessToken` and `data.refreshToken`. Staff accounts follow an MFA challenge flow instead; frontend code must not treat a challenge token as an access token.
3. Send the access token in `Authorization: Bearer <token>`. The API validates the current database session and role for each protected request. Access tokens last up to 15 minutes.
4. `POST /api/v1/auth/refresh` with `{ "refreshToken": "..." }`. Replace **both** tokens with the returned pair. A refresh token is single use; replay can revoke its family.
5. `POST /api/v1/auth/logout` with the access token. A successful `204` revokes the session. Protected calls with that token then return `401`.

The six self-registration roles are `INFLUENCER`, `BRAND`, `COMPANY`, `INFLUENCER_MANAGER`, `BRAND_MANAGER` and `INDIVIDUAL`. Staff roles are not self-registrable. A user with multiple public roles can call `/auth/switch-role`; the frontend should replace its access token and refresh its role-scoped data after switching.

`/api/v1` auth endpoints return token pairs in JSON. They do not require a browser cookie for the tested login and refresh flow. Keep tokens in a controlled client state and avoid persistent browser storage where possible. The production API enforces HTTPS for its configured frontend origin and secure cookie options; the specific loopback HTTP CORS exception exists for local development.

## 4. Response and error handling

Successful JSON responses generally use `{ "data": ... }`; `204 No Content` responses have no JSON body. Some routes return `201 Created` for new resources. All requests may include `X-Request-Id`; include that ID when reporting a backend issue. Error bodies usually include `error` and sometimes `requestId` or validation `details`.

| Status | Frontend handling |
|---|---|
| 400 | Check request shape, UUID, enum or field validation. |
| 401 | Missing, expired, revoked or invalid session; refresh once or return to login. |
| 403 | Logged in but wrong active role, ownership, permission or assurance level. |
| 404 | Resource absent, hidden by scope, or route not available in this deployment. |
| 409 | Duplicate or conflicting state; do not retry an unsafe write blindly. |
| 429 | Rate limit reached; show a retry message and back off. |
| 503 | Required provider or subsystem is unavailable for that operation. |

Do not assume every `404` means the user's item was deleted: owner-scoped resources can be deliberately hidden. Do not infer support for a module from a source folder alone; the endpoint reference identifies what is mounted in this production process.

## 5. What the frontend can integrate now

| Area | Current status |
|---|---|
| Health, roles, categories | Public reads live. The categories list currently has no configured records. |
| Public account and session flows | Live; registration, login, refresh, logout and role/session reads were smoke tested. |
| Individual profile | Live; initialization, read and dashboard smoke tested. Biography update is mounted. |
| Influencer profile | Self-service and public reads are mounted; not comprehensively tested on this EC2 instance. |
| Organizations | Core creation, listing, detail, rename and member read are mounted for authorized Brand/Company users. Invitation creation currently returns `503` until delivery is configured. |
| Notifications, onboarding, privacy | Reads are mounted and smoke tested. Selected notification and onboarding writes are mounted. |
| Customer Support | Ticket creation, listing, detail, reply and message history are mounted; representative create/read/reply smoke tested. |
| Customer Verification | List/detail and submission routes are mounted. Fresh submission needs clean uploaded files, but production upload/scanning is unavailable; list read was smoke tested. |

Staff review, internal Team administration, Super Admin controls, production uploads, social OAuth, payment settlement, S3 storage, specialist workers and Socket.IO are **not available as complete production features** on this host. SES, Meta, LinkedIn and Razorpay credentials are unconfigured. Category, industry and subscription plan seed data are empty. Build UI states for unavailable or empty data rather than assuming success.

## 6. Frontend setup checklist

1. Set the client API base URL to `https://13-210-128-182.sslip.io`. Keep `http://13.210.128.182:5000` for the requested direct IP reachability check or non-sensitive development requests.
2. Run the frontend at exactly `http://localhost:3000`, or request a CORS update for its actual origin.
3. Send JSON and `Authorization: Bearer <accessToken>` for protected routes. Replace both tokens after refresh. Role switch returns a new access token only; keep the current refresh token.
4. Use `GET /health/ready` and `GET /api/v1/roles/public` as initial connectivity checks.
5. Use the route table and examples below before building a screen. Treat the availability notes as part of the API contract.

No frontend user credentials, AWS secrets or database passwords are included in these files. Register a test public account through the API for development; staff accounts require separate provisioning.
