# Frontend working rules

- Work only in this frontend repository. Do not edit the backend, database or local credential vault.
- Use `docs/backend-contracts/frontend-api-endpoints.md` as the mounted endpoint contract and check the later tracker for discrepancies.
- Keep tokens in memory. Do not put them in URLs, local storage, logs or source control.
- Do not enable a business feature without a mounted, documented API and an authorized workflow.
- Run typecheck, lint, unit tests and build after changing shared API or routing code.
