# Staff workflow specification

The intended flow is: authorized Manager receives assigned-team scope, assigns eligible tasks, Member receives only assigned work, Member submits evidence, and a different authorized reviewer approves or requests corrections. This is a **future workflow proposal**, not a currently working cross-account feature.

The current frontend reuses the staff shell, account notifications and task presentation components across roles. It does not show team/task records or enable assignments, transitions, submissions, reviews, exports or messages. Each step requires the shared contract and positive/negative tests in [the canonical inventory](STAFF_API_REQUIREMENTS.md).
