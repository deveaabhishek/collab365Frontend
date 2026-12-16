# Influencer Moves 365 frontend

React, TypeScript, Vite and Tailwind CSS frontend for the existing Influencer Moves 365 API. No backend or database is included.

## Local setup

Use Node.js 22.12 or newer. Copy `.env.example` to `.env.local` and set `VITE_API_BASE_URL` to the existing backend origin. The default is `http://127.0.0.1:3000`.

```sh
npm install
npm run dev
```

Open `http://localhost:5173`. The backend must allow this origin through CORS. For a deployed site, use an externally reachable HTTPS API origin at build time.

### Working while the API is offline

Open [the local staff preview](http://localhost:5173/preview) or select **Open staff workspace preview** on the development sign-in page. Choose Team Member, Admin, or Super Admin. Sample edits stay in memory until you reload or leave that workspace. Use the regular sign-in page for live staff access when the API is available.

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

## Scope and status

The central client maps 73 operations from the [December 2026 endpoint baseline](docs/backend-contracts/frontend-api-endpoints.md). The [endpoint inventory](docs/api/API_INTEGRATION_MATRIX.md) distinguishes historical HTTP evidence, current frontend consumers, and controlled tests. See the [production readiness report](docs/audit/PRODUCTION_API_READINESS.md) for current verification and blockers.

With explicit permission to use an approved local test-account vault, set `IM365_TEST_VAULT` to its path and run `npm run test:live` while the frontend and backend are running. This exercises individual and influencer login, profile display and logout without printing credentials.

Tokens are kept in memory. A full page reload requires signing in again. This is deliberate until the backend offers a confirmed secure cookie session design.
