# Admin frontend architecture

`src/app/App.tsx` places `/staff/admin/*` inside `AuthGuard` and `AdminGuard`. A completed login establishes an in-memory token, loads `/me`, and routes by the server-returned active role. Staff MFA enrollment and challenge remain in the existing login flow. The Admin layout and capability registry are separate from the Super Admin versions.

`src/features/admin/capabilities.ts` defines 36 module views and which groups appear in the sidebar. The layout now uses the shared staff workspace shell; the views use shared backend-pending notices and table schemas. This presentation code grants no permissions. The active ADMIN role may view the pending schema, but no cross-account endpoint is called.

The dashboard uses mounted current-account endpoints for session, role and MFA status, plus public health. Notifications, categories, health and account settings reuse existing pages. No Admin-specific API client method was added. Query caches and in-memory credentials continue to be cleared by the existing logout/session-expiration path.

When a backend contract is mounted, add a resource-scoped API method, a permission/scope query, validated response types, a feature-specific page or hook, allowed and denied tests, and persisted read-back evidence. Never turn a planned control into an enabled action based on a frontend role flag alone.
