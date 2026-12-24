import { test } from "node:test";
import { strict as a } from "node:assert";
import { spawnSync } from "node:child_process";
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { inspect, render, inspectLock } from "../dist/index.js";
import { readJson, parseJson, MAX_BYTES } from "../dist/input.js";
const fixture = (n) => readJson("fixtures/" + n + ".json");
const run = (...args) =>
  spawnSync(process.execPath, ["dist/cli.js", ...args], { encoding: "utf8" });
test("two full snapshots, zero changes to disk", () => {
  for (const [n, size] of [
    ["cup", 27],
    ["ledger", 5],
  ]) {
    const path = "fixtures/" + n + ".json",
      raw = readFileSync(path),
      r = run("check", path, "--json");
    a.equal(r.status, 0);
    a.equal(r.stderr, "");
    const report = JSON.parse(r.stdout);
    a.deepEqual(report, inspect(fixture(n)));
    a.equal(report.ok, true);
    a.equal(report.checks.document.restored, size);
    a.equal(report.checks.transfer.create, size);
    a.equal(report.checks.contracts.failed, 0);
    a.deepEqual(readFileSync(path), raw);
  }
});
test("dry-run catches aliases and independent API drift without echoing contents", () => {
  const r = inspect(fixture("drift")),
    output = render(r);
  a.equal(r.ok, false);
  for (const code of [
    "ID_TYPE",
    "CACHE_ALIAS",
    "CONFLICT",
    "API_DRIFT",
    "BUDGET",
  ])
    a.match(output, new RegExp(code));
  a.doesNotMatch(
    JSON.stringify(r),
    /1250|acct-7|Travel|North Pier|other|2026-11/,
  );
  const cli = run("check", "fixtures/drift.json");
  a.equal(cli.status, 1);
  a.equal(cli.stdout.trim(), output);
});
test("refuse partial, invalid and orphaned records", () => {
  for (const [code, change] of [
    ["MISSING", (p) => p.items.pop()],
    ["DUPLICATE", (p) => p.items.push(p.items[0])],
    ["ITEM", (p) => delete p.items[2].category],
    ["INVALID_KEY", (p) => p.items[2].key.loc.reverse()],
    ["PROJECT", (p) => (p.ignored = true)],
    ["DOMAIN", (p) => (p.domain.version = 0)],
    ["ANSWER", (p) => (p.answers = {})],
    ["FACTS", (p) => (p.items[2].amountMinor = 5)],
    ["TARGET", (p) => (p.target.items = [{}])],
    ["CONTRACT", (p) => (p.contract.version = -1)],
    ["GRAPH", (p) => (p.graph.query.select = ["missing"])],
    ["UNSUPPORTED", (p) => (p.graph.readers.adapters.statement.page = "none")],
    ["INVALID_KEY", (p) => (p.observedKeys = [{}])],
    ["PROJECT", (p) => (p.observedKeys = null)],
    [
      "CONTRACT",
      (p) => {
        delete p.contract;
        p.answers = {};
      },
    ],
  ]) {
    const x = fixture("ledger");
    change(x);
    a.ok(
      inspect(x).findings.some((f) => f.code === code),
      code,
    );
  }
});
test("npm lock check respects immutable sources, duplicate versions and strict warnings", () => {
  const lock = readJson("package-lock.json");
  a.deepEqual(inspectLock(lock).findings, []);
  const q = structuredClone(lock);
  q.packages[""].dependencies["@fjell/schema"] = "^5.0.0";
  q.packages["node_modules/different/node_modules/@fjell/schema"] = {
    version: "4.0.1",
  };
  const report = inspectLock(q);
  a.equal(report.checks.packages.multiple, 1);
  a.equal(report.checks.packages.conflicting, 1);
  a.equal(report.ok, false);
  a.equal(report.checks.packages.unpinned, 1);
  a.equal(inspect({ ...fixture("ledger"), lock: q }).ok, false);
  a.equal(inspectLock({}).findings[0].code, "LOCK");
  const folder = mkdtempSync(join(tmpdir(), "fjell-doctor-"));
  try {
    const file = join(folder, "lock.json");
    delete q.packages["node_modules/different/node_modules/@fjell/schema"];
    writeFileSync(file, JSON.stringify(q));
    a.equal(run("deps", file).status, 0);
    a.equal(run("deps", file, "--strict").status, 1);
  } finally {
    rmSync(folder, { recursive: true });
  }
});
test("input boundaries, escaped duplicates and CLI exit codes", () => {
  a.throws(() => parseJson('{"a":1,"\\u0061":2}'), /DUPLICATE_MEMBER/);
  a.throws(() => parseJson("[".repeat(65) + "]".repeat(65)), /DEPTH/);
  a.throws(() => parseJson(" ".repeat(MAX_BYTES + 1)), /SIZE/);
  a.deepEqual(parseJson('[{"a":1},{"a":"}"}]'), [{ a: 1 }, { a: "}" }]);
  a.equal(run("--help").status, 0);
  a.equal(run("run").status, 2);
  const error = run("check", "customer-secret-does-not-exist");
  a.equal(error.status, 2);
  a.doesNotMatch(error.stderr, /customer-secret/);
});
test("preserve exact integer semantics across decimal and exponent spellings", () => {
  const bad = [
    "-1250.0000000000000001",
    "9007199254740992",
    "-9007199254740993",
    "1.2",
    "1e99999",
    "-1e-9999999",
    "3.330000000000000001e2",
    "1e-324",
    "0.0001e3",
    "9007199254740991.01",
  ];
  for (const lexeme of bad)
    a.throws(() => parseJson('{"v":' + lexeme + "}"), /NUMBER/, lexeme);
  for (const lexeme of [
    "1",
    "-1",
    "1.0",
    "1.2e1",
    "123000e-3",
    "-0e-99999",
    "0.000000e99999",
    "-1250.00000000000000",
    "9007199254740991",
    "-9.007199254740991e15",
  ]) {
    a.equal(parseJson(lexeme), Number(lexeme), lexeme);
  }
  a.equal(parseJson('{"k":"1.4e-3"}').k, "1.4e-3");
  const folder = mkdtempSync(join(tmpdir(), "fjell-input-"));
  try {
    const path = join(folder, "file.json");
    const raw = readFileSync("fixtures/ledger.json", "utf8");
    writeFileSync(path, raw.replace("-1250", "-1250.0000000000000001"));
    const cli = run("check", path, "--json");
    a.equal(cli.status, 2);
    a.equal(cli.stdout, "");
    a.doesNotMatch(cli.stderr, /1250/);
  } finally {
    rmSync(folder, { recursive: true });
  }
});

test("direct pins must match the installed root, even when a nested copy matches", () => {
  const p = {
    lockfileVersion: 3,
    packages: {
      "": { dependencies: { "@fjell/a": "1.2.3" } },
      "node_modules/lib/node_modules/@fjell/a": { version: "1.2.3" },
    },
  };
  const issue = (x) => inspectLock(x).findings.map((f) => f.code);
  a.ok(issue(p).includes("UNRESOLVED"));
  p.packages["node_modules/@fjell/a"] = { version: "1.2.4" };
  a.ok(issue(p).includes("PIN_MISMATCH"));
  delete p.packages["node_modules/lib/node_modules/@fjell/a"];
  p.packages["node_modules/@fjell/a"].version = "1.2.3";
  a.deepEqual(issue(p), []);
  p.packages[""].optionalDependencies = { "@fjell/skipped": "1.0.0" };
  a.deepEqual(issue(p), []);
  p.packages[""].dependencies = { "@fjell/docs-template": "latest" };
  a.deepEqual(issue(p), []);
  p.packages[""].devDependencies = null;
  a.ok(issue(p).includes("LOCK"));
});
test("compare git and codeload revisions without printing the dependency source", () => {
  const sha = "a".repeat(40),
    other = "b".repeat(40);
  const git = "git+https://github.com/fjellgrunn/bridge.git#" + sha;
  const tar = "https://codeload.github.com/fjellgrunn/bridge/tar.gz/";
  const node = { version: "0.1.0", resolved: tar + other };
  const root = { dependencies: { "@fjell/bridge": tar + sha } };
  const p = {
    lockfileVersion: 2,
    packages: { "": root, "node_modules/@fjell/bridge": node },
  };
  const report = inspectLock(p);
  a.equal(report.ok, false);
  a.equal(report.findings[0].code, "PIN_MISMATCH");
  a.doesNotMatch(JSON.stringify(report), /github|bridge|aaaaaa|bbbbbb/);
  node.resolved = tar + sha;
  a.deepEqual(inspectLock(p).findings, []);
  root.dependencies["@fjell/bridge"] = git;
  node.resolved = "git+ssh://git@github.com/fjellgrunn/bridge.git#" + sha;
  a.deepEqual(inspectLock(p).findings, []);
  node.resolved = "git+https://github.com/fjellgrunn/time.git#" + sha;
  a.equal(inspectLock(p).ok, false);
});
test("workspace versions resolve through the lockfile link", () => {
  const lock = {
    lockfileVersion: 3,
    packages: {
      "": { dependencies: { "@fjell/local": "0.1.0" } },
      "node_modules/@fjell/local": { link: true, resolved: "packages/local" },
      "packages/local": { name: "@fjell/local", version: "0.1.0" },
    },
  };
  a.deepEqual(inspectLock(lock).findings, []);
  lock.packages["packages/local"].version = "0.2.0";
  a.ok(inspectLock(lock).findings.some((f) => f.code === "PIN_MISMATCH"));
});
