# Influencer Moves 365 frontend

React, TypeScript, Vite and Tailwind CSS frontend for the existing Influencer Moves 365 API. No backend or database is included.

## Local setup

Use Node.js 22.12 or newer. Copy `.env.example` to `.env.local` and set `VITE_API_BASE_URL` to the existing backend origin. The default is `http://127.0.0.1:3000`.

```sh
npm install
npm run dev
```

Open `http://localhost:5173`. The backend must allow this origin through CORS. For a deployed site, use an externally reachable HTTPS API origin at build time.

## Checks

```sh
npm run typecheck
npm run lint
npm test
npm run test:e2e
npm run build
npm run audit
```

Run `npx playwright install chromium` once before the browser test. The production output is `dist/`.

## Scope and status

The central API client has methods for the 73 operations in [the supplied endpoint guide](docs/backend-contracts/frontend-api-endpoints.md). This does **not** mean all 73 workflows are verified. Thirty-five distinct operations have local HTTP evidence, including dedicated public-role login and self-profile checks. Other operations still need role-specific acceptance testing. See [implementation status](docs/IMPLEMENTATION_STATUS.md) and the [API matrix](docs/api/API_INTEGRATION_MATRIX.md).

With explicit permission to use an approved local test-account vault, set `IM365_TEST_VAULT` to its path and run `npm run test:live` while the frontend and backend are running. This exercises individual and influencer login, profile display and logout without printing credentials.

Tokens are kept in memory. A full page reload requires signing in again. This is deliberate until the backend offers a confirmed secure cookie session design.
