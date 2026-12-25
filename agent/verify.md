# Verify @fjell/doctor 0.1.0

## Reproduce from source

[Baseline 0.1.0 at 2777c61fec42](https://github.com/fjellgrunn/doctor/tree/2777c61fec422531068a5e6cb0dbd4105c0c2507) · [Evidence file](https://github.com/fjellgrunn/doctor/blob/2777c61fec422531068a5e6cb0dbd4105c0c2507/tests/doctor.test.mjs)

Run source checks only from a clean, trusted checkout. An installed package may omit the test suite. Read the test file, fixtures, hooks and service requirements before running any commands. Installation may download dependencies and execute project build steps.

The final command deliberately exits with status 1. Confirm that its findings include ID_TYPE and CACHE_ALIAS.

```sh
npm ci
npm test
node dist/cli.js check fixtures/drift.json --json
```

## Test the consumer separately

The following is a proposed application exercise. The linked source check covers one part of the problem. It cannot certify the consuming application.

1. Run the passing and failing fixtures and compare finding codes. Identify one check that applies to the consuming project's lock or domain.
2. **Observe success.** A documented clean fixture passes. The failing fixture returns its expected finding and a bounded explanation.
3. **Break one assumption.** Repeat a failure with a synthetic private marker. Diagnostic output must not dump the input record. A missing report must never be described as clean.
4. **Check the boundary.** A report is a snapshot. Re-run after a change and review what the scan actually covered before making any claim about deployment.

Start with an assertion that fails for the intended reason. A missing tool, permission failure or skipped case cannot serve as that failure. Restore the correct implementation, repeat both checks and keep the failing fixture in the suite.

## Handoff

Return the code, count and failing rule. Keep local file paths, raw records and complete lockfiles inside the project.

Record the revision, runtime, command, exit status and skipped services. Separate the observed baseline, the observed application result and what remains unverified. Stop when the version or surface differs from the one reviewed. Request an updated source reference before proceeding.

[Integration](use.md) · [Machine contract](../FJELL_AGENT.json)
