# Staff permission boundaries

| Active role | Workspace | Current confirmed access | Management boundary |
|---|---|---|---|
| SUPER_ADMIN | `/staff/super-admin` | Own account and public health/categories | Cross-account administration backend blocked |
| ADMIN | `/staff/admin` | Own account and public health/categories | Admin action grants and resource scope backend blocked |
| TEAM_MANAGER | `/staff/team-manager` | Own account and public readiness | Assigned teams, tasks and reviews backend blocked |
| TEAM_MEMBER | `/staff/team-member` | Own account and public readiness | Assigned work, submissions and feedback backend blocked |

Each workspace has a distinct active-role guard. Assigned roles are not active roles. Frontend presentation must never confer server-side permission, team scope or target-resource access. Future shared task components receive action availability from the relevant workspace and backend contract.
