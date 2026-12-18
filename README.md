# Influencer Moves 365 frontend

React, TypeScript, Vite and Tailwind CSS frontend for the existing Influencer Moves 365 API. No backend or database is included.

## Local setup

Use Node.js 22.12 or newer. Copy `.env.example` to `.env.local` to use the shared test backend at `https://13-210-128-182.sslip.io`.

```sh
npm install
npm run dev
```

Open `http://localhost:3000/login` and sign in with an approved account provisioned on EC2. The browser calls the HTTPS API directly from the allowlisted localhost origin. Use an independent staging origin when one is available. A hosted production site needs its exact origin added to backend CORS.

Staff workspaces require sign-in with a provisioned account and any MFA challenge returned by the backend. Use the automated fixtures to run staff UI checks without a live account.

Set `VITE_ENABLE_SAMPLE_WORKSPACE=true` in `.env.local` for development or the staging build environment for an approved demo. Sign in through the usual flow. Eligible operational pages display **Sample workspace data** and task edits reset on reload. Production builds ignore the setting. [Frontend data-source inventory](docs/audit/FRONTEND_DATA_SOURCES.md)

The local environment example enables temporary tab session persistence. Set `VITE_AUTH_SESSION_STORAGE=false` in your local override to disable it. Use a separate environment configuration for deployments. [Session storage and security details](docs/checkpoints/SESSION_STORAGE_CHECKPOINT.md)

## Checks

```sh
npm run typecheck
npm run lint
npm test
npm run test:e2e
npm run build -- --mode development
npm run audit:readiness
npm run audit
```

Run `npx playwright install chromium` once before the browser test, or set `PLAYWRIGHT_CHANNEL=chrome` to use an installed Chrome. The local build above verifies compilation. For a production build, set `VITE_PRODUCTION_API_BASE_URL` and run `npm run build`. For staging, set `VITE_STAGING_API_BASE_URL` and run `npm run build -- --mode staging`. [API connection and cutover guide](docs/API_CONNECTION_GUIDE.md)

Set `PLAYWRIGHT_SAMPLE_WORKSPACE=1` and run `npm run test:e2e -- tests/e2e/sample-workspace.spec.ts` to exercise the enabled preview separately from standard mode.

## Scope and status

The [December 17 EC2 route reference](docs/backend-contracts/public-api-endpoints.md) governs deployed availability. The [endpoint inventory](docs/api/API_INTEGRATION_MATRIX.md) records current frontend consumers, reported EC2 smoke evidence and fixture coverage. See the [EC2 verification report](docs/audit/EC2_API_VERIFICATION.md) for verified requests and acceptance blockers.

The local-vault browser check requires an isolated loopback backend and explicit permission to use that vault. Set `IM365_TEST_VAULT` to its path and `IM365_TEST_LOCAL_API_ORIGIN` to the same loopback origin as the frontend's `VITE_API_BASE_URL` before running `npm run test:live`.

Tokens are kept in memory. A full page reload requires signing in again. This is deliberate until the backend offers a confirmed secure cookie session design.
