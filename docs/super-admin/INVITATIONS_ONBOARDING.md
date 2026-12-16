# Platform invitations and onboarding

## Mounted API and existing workflows

The frontend serves the Invitation Center at `/staff/super-admin/invitations` inside the existing authenticated Super Admin workspace. The center displays the nine proposed invitation types and their review details. Its send action, records, counts, and analytics stay unavailable until the backend publishes an authorized platform invitation contract. The center reads no invitation data and collects no recipient details.

| Existing capability | Contract boundary |
|---|---|
| Public registration | `POST /api/v1/auth/register` accepts the six public role codes. Staff roles are excluded. |
| Authenticated routing | `GET /api/v1/me` supplies the active role. The existing role switch refreshes authentication context and routes through the workspace map. |
| Staff authorization | Staff MFA, recent-authentication operations, and own-role reads are documented. Staff assignment, promotion, and removal operations are absent from the mounted contract. |
| Organization invitations | Creation and revocation are scoped to an existing organization. Invitations grant `EDITOR` or `VIEWER` membership and acceptance requires an authenticated recipient. The baseline records unavailable delivery in the local environment. |
| Profiles and marketplace onboarding | Individual and influencer self-profiles, organizations, and authenticated public-role onboarding are documented. Manager profile completion is referenced by onboarding. Manager assignment, creator consent, and verified brand representation require their own authorized relationships. |
| Notifications and email | Read and preference APIs operate on the signed-in user's notifications. The later tracker records the existing invitation worker and leaves production email dispatch unverified. |

Sources are the [mounted endpoint contract](../backend-contracts/frontend-api-endpoints.md) and [later completion tracker](../backend-contracts/final-backend-completion-tracker.md). The later tracker reports local MFA encryption configuration and staff enrollment requirements. It still lists Super Admin operations as pending. Backend models, migrations, and invitation tables were outside the frontend inspection scope.

## Backend handoff

- Publish an authorized contract for create, searchable and paginated list, details, resend, revoke, audit history, and analytics. Define filters, exact status codes and timestamps, and whether link copying is permitted. Report provider-confirmed delivery separately from queueing and creation.
- Publish validation, acceptance, decline, and current-recipient pending operations. Define email ownership verification and new-recipient registration through the existing identity service. Bind invitation type and privileged scope on the server. Consume acceptance atomically with verified membership activation and return the authorized session or reauthentication requirements.
- Define the same-account coexistence policy before enabling staff invitations for marketplace users. The tracker records separate provisioned public and staff accounts and establishes no cross-membership activation contract. Preserve the original identity and profiles when the backend supports coexistence. Require the existing staff MFA flow before staff workspace access.
- Keep membership and relationship checks separate from role names. Team assignments require an authorized scope. Creator and brand relationships require the applicable approval or verification. An invitation alone does not establish ownership.
- Define token expiry, single use, secure server-side storage, resend invalidation, abuse controls, duplicate protection, and audited state transitions. Keep invitation secrets out of browser URLs, logs, and persistent client storage. Define the secure delivery and handoff flow before adding an acceptance route.
- Verify all nine types against an isolated database and a test delivery sink. Include existing and new recipients, retained workspace access, MFA and denied requests, duplicate identities, expiry, revoke, resend, timestamps, and audited actions. Frontend mocks verify interface behavior and cannot establish those server guarantees.

## Deploy and roll back

Build the frontend with `npm run build` and deploy the generated `dist/` through the existing [frontend deployment process](../deployment/PRODUCTION_BUILD.md). Verify the pending center from an authenticated Super Admin session and verify that staff and marketplace roles cannot open its URL. This change adds a frontend route and review screen, with zero configuration changes or migrations. Roll back by redeploying the previous frontend artifact. Existing organization invitations and registration use their original routes and APIs.
