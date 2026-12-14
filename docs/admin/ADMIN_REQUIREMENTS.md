# Admin requirements and acceptance

The Admin workspace must allow only a completed staff session with active `ADMIN`, retain mandatory MFA, and keep Super Admin privileges separate. It must expose current-account services through mounted APIs while management operations remain backend blocked. Public role registration must never create staff accounts.

Operational acceptance for any management action requires a mounted endpoint, documented schema, server permission and resource-scope enforcement, successful mutation, persisted read-back, denied-path tests and audit evidence. A configured page or mock test is not operational acceptance. The [implementation status](ADMIN_IMPLEMENTATION_STATUS.md), [API matrix](ADMIN_API_MATRIX.json) and [backend handoff](ADMIN_BACKEND_REQUIREMENTS.md) are the authoritative records for those facts.
