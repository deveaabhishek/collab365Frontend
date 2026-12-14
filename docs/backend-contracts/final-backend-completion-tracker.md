# Final backend completion tracker

## Checkpoint A — local startup (2026-12-11)

- Redis PING from native Windows Node: PONG. The prior refused connection is no longer present. Redis is supplied by the existing local setup; no new Redis service was created.
- `npm.cmd run dev`: API listening at http://127.0.0.1:3000.
- `/health`, `/health/live`, `/health/ready`: HTTP 200; current readiness includes a required Redis PING.
- `/api/v1/categories` and `/api/v1/roles/public`: HTTP 200 with actual database reads.
- `npm.cmd run db:validate`: passed.
- `npm.cmd run db:status`: 44 migrations; schema current.
- `npm.cmd run db:local:verify`: PostgreSQL 19.0, im365_dev, im365_app_local, 150 tables, 110 RLS policies.
- `npm.cmd run db:generate`: passed after stopping the API to release the Windows Prisma DLL lock.
- `npm.cmd run verify:environment`: passed; app/auth databases and Redis ready.
- `npm.cmd run test:batch1`: 73/73 passed across 12 files.
- `npm.cmd run test:redis`: 3/3 passed; queue transport fixtures, not specialist business workers.
- After the dependency overrides, `npm.cmd test`: 185/185 passed; `npm.cmd run test:batch1`: 73/73; `npm.cmd run test:redis`: 3/3. `npm.cmd run lint`, `npm.cmd run typecheck` and `npm.cmd run build` passed.
- `npm.cmd start`: compiled API listening at http://127.0.0.1:3000. `/health`, `/health/live`, `/health/ready`, categories and public roles returned 200; unauthenticated `/api/v1/me` returned 401.
- Clean `npm.cmd ci` from the updated lockfile passed. Prisma Client regeneration, typecheck, build, environment verification and the compiled API startup passed again after the reinstall.

## Current implementation (2026-12-11)

- 18/127 original empty targets now contain code or operational documentation: all nine root files, two GitHub workflow files, six documentation files, and `scripts/verify-environment.ts`.
- 109/127 original targets remain empty. See the fixed-target manifest for every path and status.
- Added `dev:worker`, `start:worker`, and `verify:environment` scripts; the existing invitation worker was preserved.
- Added bounded Redis startup attempts, fail-closed rate-limit behavior during outages, and a Redis readiness probe.
- Docker and GitHub workflow execution have not been verified locally; Docker is not installed in the current shell.

## Security finding

- The first production dependency audit reported four high-severity findings through Prisma 6.19.3 / `@prisma/config` (`deepmerge-ts` and `effect`). Narrow overrides pin their patched versions while keeping Prisma 6.19.3. `npm.cmd audit --omit=dev --audit-level=high` now reports zero vulnerabilities. Vitest was upgraded to 5.1.2; `npm.cmd audit --audit-level=high` now reports zero vulnerabilities across production and development dependencies.

## Current acceptance boundary

- API startup: LOCAL_VERIFIED.
- Production invitation worker: existing behavior retained; no production SES dispatch run.
- Specialist business workers and Socket.IO: EMPTY; not locally verified.
- External provider sandboxes, payment settlement, AWS deployment: EXTERNAL_VERIFICATION_PENDING.
- Full allowed/denied PostgreSQL write matrix: IN_PROGRESS (see new Batch 1 tracker).

## Verification after Vitest 5 upgrade

- `npm.cmd run test:integration`: 132/132 passed across 9 files. Two legacy tests were corrected to use isolated `im365_test`; one direct-read assertion was aligned with current RLS filtering.
- `npm.cmd run test:security`: 41/41 passed.
- `npm.cmd run test:e2e`: 5/5 passed.
- `npm.cmd run test:batch1`: 73/73 passed; `npm.cmd test`: 185/185 passed; `npm.cmd run test:redis`: 3/3 passed.

## Next exact implementation point

Complete one dependency-safe business slice with restricted PostgreSQL persistence, mounted API, and denied-access tests. The Batch 3 tracker names `PostgresLedgerRepository.postUnique`, conditional on approved captured-payment account mapping. Independent next file group: upload persistence and its RLS/grants, beginning at `src/modules/uploads/upload.repository.ts`; keep routes unmounted until scan and authorization gates pass.

## Recovery checkpoints R1–R10 (11 December 2026 continuation)

| Checkpoint | Current state | Dependency / required acceptance |
|---|---|---|
| R1 uploads | IN_PROGRESS: six fixed targets populated; local persistence and fail-closed HTTP verified | Install and verify genuine ClamD, verify a clean HTTP download, provider S3 versioning and association audit before full completion. |
| R2 verification | EMPTY | R1 approved private document handling and reviewer permissions. |
| R3 Super Admin, support, teams | EMPTY | Restricted operations persistence, MFA and recent assurance, staff/team scope. |
| R4 commercial repositories | IN_PROGRESS | Concrete domain adapters, mounted authorized routes and state-transition tests; preserve 27 contract review targets. |
| R5 finance | BLOCKED | Approved commercial prices/tax/account mapping, ledger methods, verified payment events. |
| R6 social | EMPTY | Approved OAuth provider configuration, encrypted tokens and metrics provenance. |
| R7 subscriptions | EMPTY | Approved plan prices and verified R5 billing events. |
| R8 specialist workers | EMPTY | R1/R4/R5/R6 job contracts, durable outbox and safe local capability gating. |
| R9 Socket.IO | EMPTY | Durable messaging/notifications and canonical session authorization. |
| R10 deployment | EMPTY | Runtime topology, private storage, protected deployment environments and local tooling validation. |

### R1 measured evidence

- R1 original targets changed: `src/modules/uploads/upload.repository.ts`, `signed-url.service.ts`, `upload.service.ts`, `upload.controller.ts`, `upload.routes.ts`, and `tests/security/malicious-upload.test.ts`. Supporting code/config changed: `src/modules/uploads/local-storage.ts`, `src/integrations/aws/s3.client.ts`, `prisma/schema/system.prisma`, `src/app.ts`, `src/server.ts`, `src/routes/index.ts`, `src/routes/api.routes.ts`, `src/routes/v1.routes.ts`, and `.gitignore`. Documentation changed: this tracker, `docs/final-backend-completion-manifest.md`, `docs/backend-runtime-gap-report-2026-12-11.md`, `docs/frontend-api-endpoints.md`, `docs/api-route-inventory.md`, `docs/database-security.md`, and `docs/openapi.yaml`.
- Added five reviewed additive migrations: `20261211_r1_secure_upload`, `20261211_r1_scan_role_boundary`, `20261211_r1_scan_function_search_path`, `20261211_r1_scan_audit_grant`, and `20261211_r1_scan_audit_policy`; applied to `im365_test` and `im365_dev`. No existing migration was edited or database reset.
- Existing `files` table gained purpose, resource, expected/scanned SHA-256, immutable object version, expiry and lifecycle columns. `im365_app` receives narrow owner-scoped insert/update grants; only `im365_ops` can execute the guarded scan-status function. Direct app-role scan-column update and function execution are denied.
- Five upload source targets plus `tests/security/malicious-upload.test.ts` now contain implementation. A private immutable development storage adapter was added in `src/modules/uploads/local-storage.ts`. Local storage is prohibited in production and ignored by Git.
- Mounted eight nonproduction upload operations: initiate, binary content, complete, metadata, status, authorized download, portfolio association and deletion. The compiled API was restarted on port 3000 after final verification; `/health/live` and `/health/ready` returned 200, and unauthenticated upload initiation returned 401.
- Real `im365_test` metadata creation, cross-user rejection, denied scan-column changes, controlled clean/infected scans, transactional scan audit, portfolio association, object replacement rejection, HTTP quarantine, and scanner-outage fail closure passed in four targeted cases. The full security suite passed 45/45 after the final audit grant/policy adjustment.
- `npm.cmd run db:validate`, `npm.cmd run db:generate`, `npm.cmd run db:status`, `npm.cmd run db:local:verify`, `npm.cmd run typecheck`, `npm.cmd run lint`, and `npm.cmd run build` passed. Development database: 150 tables, 49 migrations, 113 RLS policies. Typecheck, lint and build passed again after the final audit change.
- Post-R1 regressions: `npm.cmd test -- --reporter=dot` 185/185, `npm.cmd run test:integration` 132/132, `npm.cmd run test:batch1` 73/73, `npm.cmd run test:security` 45/45, `npm.cmd run test:e2e` 5/5. No skipped or failed tests were reported by these commands.
- Exact remaining blocker: `127.0.0.1:3310` has no ClamD listener. No real clean release, real antivirus result, or S3 bucket/version test is claimed. The local API keeps unscanned files quarantined.
- Fixed audit denominator 127; populated targets 24; remaining zero-byte targets 103, including 69 under `src` and 34 outside `src`.
- Next unfinished R1 operation: add a dedicated real-ClamD HTTP test with an `im365_ops` test connection, then verify `UploadService.complete`, private download and portfolio association using a harmless local file. Run it with `npx.cmd vitest run --config vitest.security.config.ts tests/security/malicious-upload.test.ts` after the new real-scanner case is added and ClamD is listening on loopback port 3310. The current four cases use controlled scan outcomes or assert quarantine; they do not prove genuine malware scanning.

## Local role-account setup (11 December 2026)

- The existing compiled API is running at `http://127.0.0.1:3000`; readiness returned HTTP 200 after restart.
- `scripts/provision-local-role-accounts.ts --create` created and database-verified one account for each of the ten platform roles: six PUBLIC and four exclusive STAFF. Its generated passwords are kept in a Git ignored local vault with a restricted Windows ACL; no secrets are in documentation or tool output.
- A 32-byte development MFA encryption key was generated because the local environment had none, and `.env` was restricted to the PC account, the local backend reader, SYSTEM and Administrators. Existing PostgreSQL records and applied migrations were preserved.
- HTTP evidence: the INDIVIDUAL account logged in and `/api/v1/me` returned `INDIVIDUAL`; SUPER_ADMIN login returned `MFA_ENROLLMENT_REQUIRED` without an access token. Each staff account must complete TOTP enrollment with its intended holder. No email verification or staff factor enrollment was fabricated.
- See `docs/local-role-accounts-2026-12-11.md` for the role emails, local vault location, startup commands, public login and staff MFA instructions.
