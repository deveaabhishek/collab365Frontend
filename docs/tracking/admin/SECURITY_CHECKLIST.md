# Admin security checklist

| Control | Status |
|---|---|
| Completed session and active ADMIN role required | CONTRACT_TESTED with mocked sessions |
| Other nine roles denied Admin route | CONTRACT_TESTED in unit test |
| Active ADMIN cannot enter Super Admin route | CONTRACT_TESTED in unit and browser tests |
| MFA challenge never establishes route access | CONTRACT_TESTED with mocked challenge |
| No cross-account API request before mounted contract | CONTRACT_TESTED in browser test |
| Restricted finance absent from visible Admin navigation | CONTRACT_TESTED |
| Tokens kept in memory and private query cache cleared on logout | Existing implementation preserved; live Admin acceptance pending |
| Resource permission and scope enforcement | BACKEND_BLOCKED |
| Live Admin MFA enrollment/challenge | HUMAN_ACCEPTANCE_PENDING |
| Previously reported exposed test credential rotation | UNRESOLVED until owner confirmation |

Frontend guards are presentation boundaries; backend authorization remains mandatory.
