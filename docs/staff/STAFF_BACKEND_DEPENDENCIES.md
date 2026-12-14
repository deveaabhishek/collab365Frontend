# Staff backend dependencies

P0: staff permissions and scope, assigned-team and assigned-task reads, actor-specific task transitions, submission/review schemas and audit. P1: workload, feedback, escalation, private communication and personal reporting. P2: broader analytics and cross-account administration by explicit grant.

The existing public health and current-account APIs provide availability and identity context only. Live staff MFA acceptance requires each intended account holder. The older mounted endpoint guide reports an MFA encryption-key gap, while the later backend tracker reports a development key; neither substitutes for a completed live factor test.

See [the shared API requirements](STAFF_API_REQUIREMENTS.md) before enabling any management screen.
