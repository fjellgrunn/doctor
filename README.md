# Fjell Doctor

Fjell Doctor is a read-only CLI and TypeScript library for checking a local Fjell project. It validates record identity, transfer conflicts, graph query limits and API responses. It can also inspect the npm lockfile for duplicate or incompatible Fjell installations.

The input is a JSON project or a package lockfile. The output contains counts, diagnostic codes and suggested actions. Records, paths and raw errors stay out of the report.

[Create a test project in Studio](https://getfjell.com/studio/index.html) · [Diagnostic guide](https://getfjell.com/agents.html#portable) · [Library API](agent/api.md)

**Source release 0.1.0** · [Playbook](docs/playbooks.md) · [Agents](AGENTS.md) ·
[Specification](https://github.com/fjellgrunn/specification)

## Start with a passing and a failing example

Node 22.14+ or 24 with npm. Run from the repository root.

```sh
npm ci
npm test
npm run example
node dist/cli.js check fixtures/ledger.json --json
node dist/cli.js check fixtures/cup.json
node dist/cli.js deps package-lock.json --strict
node dist/cli.js check fixtures/drift.json
```

The final command intentionally exits 1. It catches a typed ID alias,
a conflicting destination, a stale external balance and a reader budget
overrun. The ledger still makes a lossless nested-document round trip.
The package exposes the same CLI as `fjell-doctor`.

## Check a project

Copy [ledger.json](fixtures/ledger.json). The input is a single
`fjell.project/1` envelope. Include a `domain` and complete `items`.
Optional sections add independent checks.

| Input | Diagnostic |
| --- | --- |
| `observedKeys` | Compare additional observed route keys against the domain and a string-folding cache model |
| `target` | [Bridge](https://github.com/fjellgrunn/bridge) head containing scope, revision and Items. Dry-run counts and cyclic group size |
| `contract` | [Contracts](https://github.com/fjellgrunn/contracts) for expected business facts |
| `answers` | Actual result tuples by contract name, collected independently of the Item snapshot |
| `graph` | [Graph Planner](https://github.com/fjellgrunn/graph-planner) readers, query and optional limits. No callbacks run |
| `lock` | npm package lock v2 or v3. Checks duplicate Fjell installations and direct pins |

A cache alias is a warning about an adapter that converts key parts to strings.
The diagnostic reports a collision risk even if the current backend preserves
both types. Investigate the actual route before migrating anything. A dependency
report inspects lock metadata. `UNRESOLVED` means a required direct
installation is missing at the root, even if a nested copy exists.
`PIN_MISMATCH` means a release, name or immutable repository revision
differs from the declared pin. Workspace links resolve through their target
entry. An omitted optional dependency is permitted. It does not contact a registry or verify a
deployment. `@fjell/docs-template` is outside these checks.

Exit 0 means no errors. Exit 1 indicates findings (also warnings under
`--strict`). Exit 2 indicates usage or input errors. Use `--json` for a
`fjell.report/1`. A missing optional section means that check was not requested.
Supply a regular UTF-8 file no larger than 8 MiB with at most 64 container
levels, distinct object keys and exact JSON-safe integer fields. The file reader inspects raw numeric tokens,
including exponents. Fractional, overflow and underflow values are rejected
before inspection, even if a double would round to an integer. Use a bounded, authorized sample. Keep production exports private. The CLI does no discovery, file
modification, online queries, package installation or remediation.

Library consumers can call `inspect(project)`, `inspectLock(lock)` and
`render(report)`. [MCP](https://github.com/fjellgrunn/mcp) provides an
agent-facing read-only adapter. Synthetic records derive from
[example-team](https://github.com/fjellgrunn/example-team/tree/785acd728d555d5a5e91841f5bb22b3ba64e72cc/fixtures)
under Apache-2.0.
