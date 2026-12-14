# Team Manager frontend architecture

`src/app/App.tsx` nests the Team Manager subtree beneath `AuthGuard` and `TeamManagerGuard`. Staff login, MFA, refresh, logout and role switching remain in the existing auth layer. The guard accepts only active role `TEAM_MANAGER` from the completed `/me` session.

`src/features/staff-shared/StaffWorkspaceLayout.tsx` supplies the common responsive shell used by Admin and Team Manager. Navigation and role guards are provided separately by each workspace. Shared backend-pending and directory components grant no authority. `src/features/staff-tasks/` contains a status badge and a proposal-only board used by Team Manager and intended for future Team Member presentation. These components make no API calls.

The 28 Team Manager module configurations live in `src/features/team-manager/capabilities.ts`. The dashboard uses only current-account session, role and MFA endpoints plus public readiness. Team, member, task, review, escalation and reporting data remain unavailable because no scoped API is mounted. No team selector is enabled until the server returns authorized team IDs.
