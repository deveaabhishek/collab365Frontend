# Proposed staff task lifecycle

The shared UI currently names `PENDING`, `IN_PROGRESS`, `AWAITING_REVIEW`, `CHANGES_REQUESTED` and `COMPLETED` as proposal-only presentation stages. `OVERDUE` is a proposed deadline indicator. The backend has confirmed neither these codes nor allowed transitions.

Before activation, specify which transitions a Manager may assign/review and which a Member may start, progress, submit or correct. Prevent self-approval, cross-assignment updates and stale-version writes. Define server time and timezone handling, due-date edits, idempotency, submission versioning, audit events and read-back evidence. No local UI state may represent a persisted transition until the server confirms it.
