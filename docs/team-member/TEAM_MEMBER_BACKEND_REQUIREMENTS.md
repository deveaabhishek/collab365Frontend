# Team Member backend handoff

The mounted 73-operation guide has no assigned-team, personal task, transition, submission, review-feedback, communication or personal-report endpoint. Existing `/me`, `/roles` and notifications cannot be repurposed as an all-work feed. Proposed paths in [the matrix](TEAM_MEMBER_API_MATRIX.json) are discussion items only.

The first checkpoint is a shared staff permissions/scope response and assigned-task list/detail API that authorizes by authenticated identity. Then define member-allowed transitions, submission and correction cycles, task comments, secure attachment handling, due-date timezone rules, pagination and negative cross-assignment tests. Every mutation needs validation, conflict handling, idempotency rules, audit events and persisted read-back.

Coordinate with [the shared staff inventory](../staff/STAFF_API_REQUIREMENTS.md) and Team Manager contracts. Do not create a competing Team Member task model or enable submission because a frontend form exists.
