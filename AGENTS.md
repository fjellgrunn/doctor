# Using @fjell/doctor 0.1.0 with an agent

A local project or dependency graph can violate the assumptions behind generated code. Map a symptom to a diagnostic before editing.

**Read first.** Open [FJELL_AGENT.json](FJELL_AGENT.json) beside this file. Check `distribution` against the application before selecting `inspect`, `inspectLock`, `render`. Use a checked source revision and its lockfile. A version label alone does not establish registry availability.

Use inspect on a prepared project and inspectLock for a dependency graph. Keep finding codes stable when rendering. Filter the report down to the category needed for the decision.

**Skip it when appropriate.** Skip project scanning when one small unit test already identifies the incorrect mapping.

**First test.** Repeat a failure with a synthetic private marker. Diagnostic output must not dump the input record. A missing report must never be described as clean.

Choose the [API references](agent/api.md), [integration guide](agent/use.md), [verification steps](agent/verify.md) or [task instructions](agent/SKILL.md). Use the source instructions only in a matching checkout. This guidance grants no access or permission to change a service.

---

## Working in the source repository

The following project notes apply to the source checkout. Some commands and links refer to tests or tools omitted from installed packages. Check the cited revision before comparing results.

# Working on doctor

Check domains, storage plans and application invariants from the command line. This is a source release. Read the [README](README.md) and
[playbook](docs/playbooks.md). Use only local synthetic data for checks.
A projection is insufficient for a replacement. Preserve typed IDs, including
zero, immediate-parent-first containment and independent references. Never
silently fill in missing fields or treat an unsupported guarantee as available.

## Before opening a change

1. Add a failing example and describe the expected observable behavior.
2. For wire changes, update the [specification](https://github.com/fjellgrunn/specification)
   and the [shared conformance suite](https://github.com/fjellgrunn/conformance).
   Apply equivalent tests to each implementation. Keep prior fixtures versioned.
3. Run the commands below from a clean checkout. Record failures, skips and
   environment differences. Never publish as a side effect of testing.

```sh
npm ci && npm test && npm run example && npm pack --dry-run
```
