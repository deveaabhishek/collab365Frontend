# Admin backend handoff

The mounted guide does not provide a platform Admin permissions endpoint, assigned scope, user directory, team or task APIs, or the other cross-account operations shown in the workspace. Existing `/me` and organization member routes cannot be repurposed for platform administration. The 25 path names in [the matrix](ADMIN_API_MATRIX.json) are proposals, not confirmed routes.

## P0 contract sequence

1. Define an Admin permissions and scope response for the current actor, including assigned organizations, teams, allowed actions and an explicit deny model. Do not infer rights from a role name alone.
2. Mount one scoped user directory and detail API with pagination, filters, privacy rules, allowed and denied tests, and audit behavior. Confirm whether Admin can create, suspend or restore accounts before exposing those controls.
3. Define team and task list/detail/mutation contracts with assignment boundaries, optimistic concurrency, validation, lifecycle and read-back behavior.

## P1 and P2

Confirm scoped campaign, verification, moderation and support operations next. Financial and reporting access requires a separate permission contract; it must not default to all ADMIN accounts. Define recent MFA assurance for sensitive actions and server-side audit events.

Every proposed operation needs request and response schemas, resource scope, permission identifiers, validation, pagination where relevant, denied and rate-limit errors, recent-auth rules, audit evidence and authorized positive/negative acceptance tests. Reuse a shared administrative API when the backend can enforce distinct Admin and Super Admin scope; do not duplicate endpoints solely for frontend workspaces.

Future Team Manager and Team Member dashboards require reporting relationships, assigned tasks, submission/review permissions, notifications and team performance contracts. Those dashboards are outside this phase.
