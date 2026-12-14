# Team Manager permission boundary

| Resource | Frontend rule | Backend dependency |
|---|---|---|
| Team Manager workspace | Completed session with active `TEAM_MANAGER` | Server-returned `/me` role and per-request authorization |
| Admin and Super Admin workspaces | Denied unless a genuine role switch produces that active context | Existing role switching and backend enforcement |
| Own account, notifications and sessions | Existing account APIs | Current-account scope |
| Assigned teams and members | No data or mutation requests | Assigned-team scope and permission contract |
| Tasks, submissions and reviews | No data or mutation requests | Server task lifecycle, actor grants and assigned scope |
| Reports, escalations and messaging | No data or mutation requests | Backend reporting and communication contracts |
| Staff creation, role grants, platform finance and global settings | No controls | Outside inferred TEAM_MANAGER authority |

A frontend team selector must never act as an authorization grant. No selector is enabled until the backend returns authorized team IDs.
