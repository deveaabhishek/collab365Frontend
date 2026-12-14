# Four-workspace staff audit — 12 December 2026

| Workspace | Guarded route | Configured management modules | Working cross-account/team/task operations | Live MFA acceptance |
|---|---|---:|---:|---|
| Super Admin | `/staff/super-admin` | 34 | 0 | Pending account holder |
| Admin | `/staff/admin` | 36 | 0 | Pending account holder |
| Team Manager | `/staff/team-manager` | 28 | 0 | Pending account holder |
| Team Member | `/staff/team-member` | 31 | 0 | Pending account holder |

All four workspaces preserve active-role isolation and reuse the existing staff login/MFA architecture. Admin, Team Manager and Team Member share a presentation shell where appropriate, but navigation and role guards remain separate. The 73-operation API inventory is unchanged. Proposed Admin and staff management paths remain documentation only. The current 19 unit/integration and 24 browser tests passed with mocked staff sessions and public backend probes; they do not prove live staff permissions, scope or MFA.

Individual evidence: [Super Admin](../tracking/super-admin/FINAL_SUPER_ADMIN_AUDIT.md), [Admin](../tracking/admin/FINAL_ADMIN_AUDIT.md), [Team Manager](../tracking/team-manager/FINAL_TEAM_MANAGER_AUDIT.md), [Team Member](../tracking/team-member/FINAL_TEAM_MEMBER_AUDIT.md). [Shared backend requirements](STAFF_API_REQUIREMENTS.md) are the next contract checkpoint.
