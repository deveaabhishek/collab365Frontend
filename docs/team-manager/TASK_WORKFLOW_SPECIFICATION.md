# Proposed shared task workflow

The current UI shows `PENDING`, `IN_PROGRESS`, `AWAITING_REVIEW`, `CHANGES_REQUESTED` and `COMPLETED` as **proposed presentation stages**. `OVERDUE` is a proposed deadline indicator, not a confirmed persisted status. The backend has not confirmed these values, transitions, task schema or actor permissions. The board therefore displays “Task data unavailable” and no task cards.

Before activation, define task ID, team ID, assignee, title, description, priority, category, due date and timezone, attachments, status, timestamps, version and audit fields. Confirm which fields a Manager may create or edit and which a Member may update or submit. Define assignment and reassignment boundaries, review and correction cycles, comment visibility, duplicate-submission handling, optimistic concurrency, rate limits and denied cross-team behavior. [Proposed operations](TEAM_MANAGER_API_MATRIX.json) are documentation only.

The future Team Member workspace may reuse task presentation components after the contract is confirmed. It must receive its own server-enforced action grants and route guard; Manager review controls must never appear by default.
