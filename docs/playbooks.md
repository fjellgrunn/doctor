# Investigating a failed check

1. Run `npm ci && npm test && npm run example`. Run `node dist/cli.js check
   fixtures/drift.json --json`. Expect exit 1 and the codes `CACHE_ALIAS`,
   `ID_TYPE`, `BUDGET`, `CONFLICT` and `API_DRIFT`.
2. Validate the route declaration against both local IDs and owner IDs.
   Do not change numeric zero to the string "0". Isolate an ambiguous store.
3. Check the target's own revision and conflicts. Never run writes based on
   this report. Bridge requires a separately reviewed, private transfer plan.
4. If contract checks pass but API answers fail, inspect the historical joins,
   permissions and per-parent page selection in the application.
5. Run `node dist/cli.js deps package-lock.json --strict` and inspect duplicate
   chains with `npm ls`. Fix actual consumers. Keep a clean lock and repeat.
6. Only share count summaries. Keep the input, full records, local paths and
   identity tokens out of logs and issue reports.
