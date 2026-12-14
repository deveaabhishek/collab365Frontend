# Team Member permission boundary

| Resource | Frontend rule | Backend dependency |
|---|---|---|
| Team Member workspace | Completed session with active `TEAM_MEMBER` | Server-returned `/me` role and per-request authorization |
| Manager, Admin and Super Admin workspaces | Denied without genuine active role switch | Existing role switching and backend enforcement |
| Own account, notifications and sessions | Existing account APIs | Current-account scope |
| Assigned tasks and team | No data or mutation requests | Assignment and team membership contract |
| Task progress, comments and submissions | Disabled | Allowed action, transition and secure evidence contract |
| Review approval and reassignment | No controls | Outside inferred TEAM_MEMBER authority |
| Reports and communication | No data or mutation requests | Personal scope and privacy contract |

Frontend guards never replace backend authorization. Client-supplied task or team IDs are not accepted as proof of access.
