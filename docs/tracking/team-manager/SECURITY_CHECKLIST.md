# Team Manager security checklist

| Control | Status |
|---|---|
| Completed session and active TEAM_MANAGER role required | CONTRACT_TESTED with mocked sessions |
| Other nine roles denied Team Manager route | CONTRACT_TESTED in unit test |
| TEAM_MANAGER cannot inherit Admin access | CONTRACT_TESTED in unit and browser tests |
| Incomplete MFA challenge stays outside workspace | CONTRACT_TESTED with mocked challenge |
| Pending modules send zero team/task management requests | CONTRACT_TESTED in browser test |
| Team and member resource scope | BACKEND_BLOCKED |
| Task transition and review authorization | BACKEND_BLOCKED |
| Live Team Manager factor and session | HUMAN_ACCEPTANCE_PENDING |
| Previously reported test credential rotation | UNRESOLVED until owner confirmation |

Frontend guards never replace server authorization.
