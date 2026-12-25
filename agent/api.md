# Source map · @fjell/doctor 0.1.0

Resolve `@fjell/doctor` in the consuming workspace. Check the exact export map, declarations and ESM entry point before generating an import.

## Start here

- [`inspect`](https://github.com/fjellgrunn/doctor/blob/2777c61fec422531068a5e6cb0dbd4105c0c2507/src/index.ts#L273) · declaration
- [`inspectLock`](https://github.com/fjellgrunn/doctor/blob/2777c61fec422531068a5e6cb0dbd4105c0c2507/src/index.ts#L267) · declaration
- [`render`](https://github.com/fjellgrunn/doctor/blob/2777c61fec422531068a5e6cb0dbd4105c0c2507/src/index.ts#L420) · declaration

Use inspect on a prepared project and inspectLock for a dependency graph. Keep finding codes stable when rendering. Filter the report down to the category needed for the decision.

Use these anchors to inspect the declarations and the relevant examples in a single revision. A file path is a reference for reading source. It does not grant a supported deep import. Confirm argument and return types before editing the caller.

## Read a check before implementing

- [`two full snapshots, zero changes to disk`](https://github.com/fjellgrunn/doctor/blob/2777c61fec422531068a5e6cb0dbd4105c0c2507/tests/doctor.test.mjs#L12)
- [`dry-run catches aliases and independent API drift without echoing contents`](https://github.com/fjellgrunn/doctor/blob/2777c61fec422531068a5e6cb0dbd4105c0c2507/tests/doctor.test.mjs#L31)
- [`refuse partial, invalid and orphaned records`](https://github.com/fjellgrunn/doctor/blob/2777c61fec422531068a5e6cb0dbd4105c0c2507/tests/doctor.test.mjs#L51)
- [`npm lock check respects immutable sources, duplicate versions and strict warnings`](https://github.com/fjellgrunn/doctor/blob/2777c61fec422531068a5e6cb0dbd4105c0c2507/tests/doctor.test.mjs#L83)
- [`input boundaries, escaped duplicates and CLI exit codes`](https://github.com/fjellgrunn/doctor/blob/2777c61fec422531068a5e6cb0dbd4105c0c2507/tests/doctor.test.mjs#L109)
- [`preserve exact integer semantics across decimal and exponent spellings`](https://github.com/fjellgrunn/doctor/blob/2777c61fec422531068a5e6cb0dbd4105c0c2507/tests/doctor.test.mjs#L120)

The [reference file](https://github.com/fjellgrunn/doctor/blob/2777c61fec422531068a5e6cb0dbd4105c0c2507/tests/doctor.test.mjs) comes from `2777c61fec422531068a5e6cb0dbd4105c0c2507`. Its SHA-256 is `030f3ac49f679cfc23cfca2eb05bd224f32ec3cb912d3ead2208ffd4d3911db3`. Compare the complete file at that commit with the recorded bytes if there is a version discrepancy.

## Catch the wrong result

Repeat a failure with a synthetic private marker. Diagnostic output must not dump the input record. A missing report must never be described as clean.

[Run the source checks](verify.md) · [Plan an integration](use.md)
