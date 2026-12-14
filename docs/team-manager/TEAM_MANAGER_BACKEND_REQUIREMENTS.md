# Team Manager backend handoff

The mounted 73-operation guide has no internal-team, task, submission, review, workload, escalation or team-performance endpoints. Existing `/me`, `/roles` and current-account notifications cannot be repurposed to list every team or member. The proposed paths in [the matrix](TEAM_MANAGER_API_MATRIX.json) are discussion items only.

## P0 contract sequence

1. Confirm staff action permissions and assigned team IDs in a server-issued scope response. Define revocation, scope changes, empty scope and denied behavior.
2. Mount assigned-team and member list/detail reads. Specify privacy fields, pagination, sorting, filters and cross-team denial tests.
3. Define a shared task resource for Team Manager and future Team Member actors, including allowed status transitions, assignee scope, due-date semantics, optimistic concurrency and audit events.
4. Define submission and review actions with actor separation, correction cycles, idempotency, recent-auth policy where needed, and persisted read-back.

## Later contracts

Workload, reports, escalations, operations queues and communication must use assigned scope and explicit permissions. Do not enable charts or export until server definitions and real source data exist. Coordinate these shared staff contracts with Admin requirements instead of creating incompatible duplicate APIs.

Each operation needs mounted route evidence, request/response schema, permission identifier, team membership and target-resource rules, validation, filtering/pagination/sorting, conflicts, error codes, audit behavior, and positive/negative authorization tests.
