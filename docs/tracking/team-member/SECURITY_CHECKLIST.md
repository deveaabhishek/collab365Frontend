# Team Member security checklist

| Control | Status |
|---|---|
| Completed session and active TEAM_MEMBER role required | CONTRACT_TESTED with mocked sessions |
| Other nine roles denied Team Member route | CONTRACT_TESTED in unit test |
| TEAM_MEMBER cannot inherit Team Manager access | CONTRACT_TESTED in unit and browser tests |
| Incomplete MFA challenge stays outside workspace | CONTRACT_TESTED with mocked challenge |
| Pending modules send zero staff task requests | CONTRACT_TESTED in browser test |
| Submission action disabled without contract | CONTRACT_TESTED in browser test |
| Assignment scope and task transitions | BACKEND_BLOCKED |
| Live Team Member factor and session | HUMAN_ACCEPTANCE_PENDING |
| Previously reported test credential rotation | UNRESOLVED until owner confirmation |

Frontend guards never replace server assignment and authorization checks.
