# Canonical shared staff API requirements

The mounted endpoint guide remains the source for the 73 existing public/current-account operations. It has **no mounted cross-account Admin, assigned-team, task, submission, review or staff-reporting API**. The proposed contracts below are not callable client operations.

| Contract family | Proposed source | Needed actors and boundary |
|---|---|---|
| Staff permissions and assigned scope | [Team Manager matrix](../team-manager/TEAM_MANAGER_API_MATRIX.json) | ADMIN, TEAM_MANAGER and TEAM_MEMBER need server-issued grants and resource IDs; no rights inferred from role name |
| Team and member directory | Team Manager matrix | Manager sees assigned teams/members; Member sees only permitted team details |
| Shared tasks and comments | Team Manager matrix; [Member subset](../team-member/TEAM_MEMBER_API_MATRIX.json) | Manager assignment/review and Member assigned-work actions require separate server grants |
| Submissions and review | Team Manager matrix; Member subset | Member submits own eligible work; Manager reviews assigned work; self-approval denied |
| Dashboard, workload, reports and escalations | Team Manager matrix | Actor and team scope, metric definitions and audit behavior required |
| Cross-account platform administration | [Admin matrix](../admin/ADMIN_API_MATRIX.json), [Super Admin matrix](../super-admin/SUPER_ADMIN_API_MATRIX.json) | Explicit Admin/Super Admin permission and target scope required |

The 31 Team Manager proposals are the broad staff task/team inventory. The 12 Team Member proposals are overlapping role requirements, not 12 additional endpoints. Backend owners may rename or consolidate paths. Before enabling any operation, record the mounted method/path, actor permission, assignment/resource scope, request/response schema, lifecycle transitions, pagination, validation, conflicts, recent-auth rules, audit events, and positive/negative authorization tests.
