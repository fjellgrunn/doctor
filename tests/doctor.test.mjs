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
