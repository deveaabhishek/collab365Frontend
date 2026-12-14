# Backend dependencies

The current mounted guide has no Super Admin user directory, staff administration, internal teams, platform dashboard, cross-account organizations, business administration, finance, audit, support or CMS write endpoints. The 64 proposed operations in [the matrix](SUPER_ADMIN_API_MATRIX.json) require backend review; they are never called by the current frontend.

Required before enabling a module: mounted route evidence, request and response schema, pagination/filter policy, active-role and delegated authorization, organization/resource boundary, recent MFA rules for sensitive actions, audit trail, and allowed/denied contract tests. The [proposed contracts](PROPOSED_BACKEND_CONTRACTS.md) prioritize this work.

The later backend tracker reports a development MFA key, while the older endpoint guide reports that it was missing. Staff login is documented to return `MFA_ENROLLMENT_REQUIRED` until the intended holder enrolls a factor. This frontend work did not use the credential vault or complete a factor enrollment. Live Super Admin dashboard acceptance remains pending that authorized step.

Phase 3 contract comparison found that the separate supplied endpoint guide and tracker copies match the mounted frontend copies byte for byte. The next integration checkpoint is a revised mounted contract for one P0 scoped admin directory, including permission, pagination, error and audit behavior, followed by live allowed and denied account tests. The current UI must remain backend pending until that evidence exists.
