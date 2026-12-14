# Super Admin control panel requirements

The existing `/staff/super-admin` route is reserved for a completed authenticated session whose active role is `SUPER_ADMIN`. Staff login, MFA enrollment, MFA challenge, refresh, logout and role switching remain in the existing auth client. An incomplete MFA challenge never enters this route.

The control panel uses Collabs Moves 365 branding and provides responsive navigation, an account-focused dashboard, documented health checks, read-only public categories, a ten-role inventory, own notifications and own account/session security. Management modules may show their intended fields and operations but must not claim data or send requests until a mounted admin contract and permission policy exist.

The [mounted endpoint guide](../backend-contracts/frontend-api-endpoints.md) is the source for current requests. The [later backend tracker](../backend-contracts/final-backend-completion-tracker.md) reports subsequent development but does not establish mounted Super Admin CRUD contracts. The [API matrix](SUPER_ADMIN_API_MATRIX.md) separates the two sets. No backend or database changes are part of this frontend work.
