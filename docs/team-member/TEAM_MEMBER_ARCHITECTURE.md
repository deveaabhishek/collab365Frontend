# Team Member frontend architecture

`src/app/App.tsx` nests `/staff/team-member/*` under `AuthGuard` and `TeamMemberGuard`. Staff login, MFA, refresh, logout and role switching remain in the existing auth layer. The guard accepts only active `TEAM_MEMBER` from the completed `/me` session.

`src/layouts/team-member/TeamMemberLayout.tsx` configures the shared staff shell with Team Member navigation and identity. Its capability registry defines 31 member-specific work views. The dashboard calls existing current-account session, role and MFA endpoints plus public readiness. The module page uses shared pending/directory components, the proposed task board, and a disabled submission preview. These presentation components grant no permission and make no staff task API calls.

No team selector, task mutation, submission upload or performance chart is enabled. When a shared staff contract is mounted, add assignment-scoped API methods, validated response types, permission checks, allowed and denied tests, and persisted read-back evidence before enabling controls.
