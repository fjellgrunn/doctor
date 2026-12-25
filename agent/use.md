# Doctor in TypeScript · @fjell/doctor 0.1.0

A local project or dependency graph can violate the assumptions behind generated code. Map a symptom to a diagnostic before editing.

## Check the fit

Skip project scanning when one small unit test already identifies the incorrect mapping.

A report is a snapshot. Re-run after a change and review what the scan actually covered before making any claim about deployment.

## Locate the implementation

Start at the root of the checked-out project. Match its revision to the consuming lockfile or the example's edition. The expected entry in the distributed project is `AGENTS.md`. If an older artifact has no guide, compare the version and revision with the [reference checkout](https://github.com/fjellgrunn/doctor/tree/2777c61fec422531068a5e6cb0dbd4105c0c2507). Use the matching guide as an external reference.

Use a checked source revision and its lockfile. A version label alone does not establish registry availability.

## Start with the public surface

`inspect`, `inspectLock`, `render`

Use inspect on a prepared project and inspectLock for a dependency graph. Keep finding codes stable when rendering. Filter the report down to the category needed for the decision.

Find the relevant definitions in [the source map](api.md). Inspect [the source example or test](https://github.com/fjellgrunn/doctor/blob/2777c61fec422531068a5e6cb0dbd4105c0c2507/tests/doctor.test.mjs) for concrete argument shapes. Confirm imports with the package's own exports. Avoid paths inside an implementation just because an example can reach them from its source checkout.

## Ask for a bounded change

Run the passing and failing fixtures and compare finding codes. Identify one check that applies to the consuming project's lock or domain.

Keep application policy separate from what a library demonstrates. A documented clean fixture passes. The failing fixture returns its expected finding and a bounded explanation. Confirm the counterexample in [the verification guide](verify.md) before enabling the change.

## Give the agent a starting point

In a project-aware coding tool such as Claude Code, point to the exact installed directory. In ChatGPT, share the contract file, public declarations or cited test, and a small synthetic input. Omit customer data and credentials. Without a runner, ask for a test and label its result as predicted.

> Read the installed @fjell/doctor manifest and FJELL_AGENT.json or the attached copies. State the revision and one reason to skip this dependency. Run the passing and failing fixtures and compare finding codes. Identify one check that applies to the consuming project's lock or domain. First propose a failing check. Repeat a failure with a synthetic private marker. Diagnostic output must not dump the input record. A missing report must never be described as clean. Use only synthetic data. Ask before any external write or new service. Separate predictions from tests you actually ran. Return the code, count and failing rule. Keep local file paths, raw records and complete lockfiles inside the project.

[Read the machine contract](../FJELL_AGENT.json) · [Open the workflow](SKILL.md)
