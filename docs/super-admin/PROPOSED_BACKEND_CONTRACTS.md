# Proposed backend contracts for review

The 64 method/path suggestions in [SUPER_ADMIN_API_MATRIX.json](SUPER_ADMIN_API_MATRIX.json) are **not mounted** according to the supplied contract. The backend developer may choose different route names. The frontend will use only a reviewed, mounted replacement.

## Priority

1. **P0:** scoped user, influencer, brand, company, manager, individual and staff directories and details; staff invitation; team membership; user status and role actions. Define who may see each record and which changes require recent MFA authentication.
2. **P1:** platform dashboard and activity, campaigns, verification, admin audit and security events. Define source of truth, private document access, review transitions and audit records.
3. **P2:** finance, billing, CMS, support, settings and reporting. Define settlement provenance and prohibit arbitrary balance updates.

For each approved operation, the backend contract must specify authorization and delegated permission, target resource scope, request and response schemas, pagination, filters, allowed sort keys, validation, recent-auth requirement, error codes, sensitive field redaction and audit behavior. The frontend cannot safely derive these details from database tables or self-profile endpoints.

The proposed request and response schemas are intentionally marked `Backend contract required` in the JSON matrix. User lists must not include password hashes, tokens or MFA secrets. Cross-account session revocation must have its own scope and audit contract; existing `/sessions` routes operate on the current account only. Staff accounts must be created by a restricted invitation workflow, never by public registration.

Additional contracts are needed for campaigns, verification, finance, subscriptions, content publishing, support and exports. No browser UI will call a payment provider webhook or claim a financial state without a documented backend transition.
