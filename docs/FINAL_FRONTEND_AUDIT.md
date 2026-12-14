# Frontend audit

Measured 12 December 2026 after the initial implementation.

The complete source and configuration tree is in [PROJECT_TREE.txt](PROJECT_TREE.txt), generated with `npm run tree`.

| Measure | Result |
|---|---:|
| Project subdirectories, excluding `node_modules`, build output, test artifacts and Git | 29 |
| Source files (`.ts`, `.tsx`, `.css` under `src`) | 32 |
| React components (25 named functions plus one class) | 26 |
| Page modules under `src/pages` | 11 |
| Routable path variants, including public fallback | 43 |
| Role dashboard prefixes | 10 |
| Documented central API operations | 73 |
| API methods wired to some UI | 69 |
| Locally verified distinct endpoints | 35 (34 successful, one expected denial) |
| Public-role login and `/me` checks | 6 roles |
| Live self-profile workflows | 2 (individual complete, influencer partial) |
| Unit, route guard and mocked integration tests passed | 7 |
| Mocked authentication workflows tested | 2 (login and concurrent refresh) |
| Browser smoke tests passed | 3 |
| Public-page accessibility checks passed | 4 |
| Live role-page accessibility checks passed | 4 |
| Live authenticated browser workflows passed | 2 |

The 73 methods are contract-based implementations, not 73 verified integrations. Of the four without direct UI controls, three are health probes and one is automatic token refresh. Six dedicated public-role accounts were used for local API checks, and two browser workflows passed, but staff MFA was not enrolled. Screens for role-specific business work are limited by mounted API availability. The current frontend still needs authenticated acceptance for unmarked operations, other-role accessibility and broader responsive testing, and more error-state validation. See [implementation status](IMPLEMENTATION_STATUS.md), [API matrix](api/API_INTEGRATION_MATRIX.md) and [backend dependencies](api/BACKEND_DEPENDENCIES.md).

Local start: `npm install`, copy `.env.example` to `.env.local`, then `npm run dev`. Production: build with an HTTPS API origin using `npm run build` and deploy `dist/` with an SPA fallback as described in [deployment](deployment/PRODUCTION_BUILD.md).
