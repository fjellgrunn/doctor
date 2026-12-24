/** Read-only diagnostics. Reports deliberately omit row contents and identity tokens. */
import { domain, snapshot, identity, key, Invalid, } from "@fjell/schema";
import { plan, pack, unpack } from "@fjell/bridge";
import { verify, audit, compare } from "@fjell/contracts";
import { explain, PlannerError } from "@fjell/graph-planner";
function obj(x) {
    return x !== null && typeof x === "object" && !Array.isArray(x);
}
const remedies = {
    PROJECT: "Use a fjell.project/1 object with a domain and a complete Item array. Remove unknown options.",
    DOMAIN: "Check the domain version, ordered parent chain, field bounds, views and references.",
    ID_TYPE: "Use the declared ID type for the entire route, including its ancestor locations.",
    INVALID_KEY: "Repair the key and immediate-parent-first locations before indexing.",
    CACHE_ALIAS: "A string-normalizing store may merge distinct keys. Isolate this route and migrate the IDs explicitly.",
    ITEM: "Recover the complete record and required lifecycle fields. A partial view cannot replace a record.",
    DUPLICATE: "Identify the authoritative record for each complete key. Do not guess which copy wins.",
    MISSING: "Restore the missing reference or parent, or check a closed dataset.",
    DOCUMENT: "Check nesting and references before transferring a document.",
    TARGET: "Validate the target snapshot and its scoped revision.",
    CONFLICT: "Review the different target values. Do not overwrite them on retry.",
    CONTRACT: "Correct the contract shape, paths or domain version.",
    FACTS: "Compare each business assertion against independent expected answers.",
    ANSWER: "Supply complete answer tuples for every declared check.",
    API_DRIFT: "Investigate the application query, including joins and per-parent pagination.",
    GRAPH: "Check the query, server field allow-list and declared reader capabilities.",
    BUDGET: "Narrow the selection or improve batching before raising limits.",
    UNSUPPORTED: "Use a reader that supports the required child paging and filter semantics.",
    LOCK: "Supply an npm v2 or v3 package lock with a packages map.",
    UNRESOLVED: "A required direct Fjell dependency is absent from the root installation. Rebuild the lockfile and verify a clean install.",
    PIN_MISMATCH: "The root installation differs from an exact release or source revision. Reconcile the manifest and lockfile before installation.",
    MULTIPLE: "Inspect the dependency paths with npm ls and align compatible versions.",
    RANGE: "Use an exact release or immutable source revision for direct Fjell dependencies.",
};
function diagnostic() {
    const report = {
        format: "fjell.report/1",
        ok: true,
        checks: {},
        findings: [],
    };
    return {
        report,
        issue(category, code, count = 1, severity = "error") {
            if (count <= 0)
                return;
            if (severity === "error")
                report.ok = false;
            const r = report.findings.find((f) => f.category === category && f.code === code && f.severity === severity);
            if (r)
                r.count += count;
            else
                report.findings.push({
                    category,
                    severity,
                    code,
                    count,
                    remedy: remedies[code],
                });
        },
    };
}
function collapsed(k) {
    return JSON.stringify([
        k.kt,
        String(k.pk),
        ...(k.loc ?? []).map((p) => [p.kt, String(p.lk)]),
    ]);
}
function scan(d, values, issue) {
    const seen = new Map();
    let aliases = 0, wrong = 0, invalid = 0;
    for (const raw of values) {
        let token;
        try {
            token = identity(raw);
        }
        catch {
            invalid++;
            continue;
        }
        const k = raw;
        const group = collapsed(k), known = seen.get(group) ?? new Set();
        if (known.size && !known.has(token))
            aliases++;
        known.add(token);
        seen.set(group, known);
        try {
            key(d, k);
        }
        catch {
            const shape = d.items[k.kt], loc = k.loc ?? [];
            if (shape &&
                shape.parents.length === loc.length &&
                shape.parents.every((t, i) => loc[i].kt === t))
                wrong++;
            else
                invalid++;
        }
    }
    issue("identity", "CACHE_ALIAS", aliases);
    issue("identity", "ID_TYPE", wrong);
    issue("identity", "INVALID_KEY", invalid);
    return { observations: values.length, aliases, wrongType: wrong, invalid };
}
const release = /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;
// npm can normalize a git+https request to an SSH resolution. Require the
// same repository and full commit, regardless of the recorded transport.
function revision(x) {
    if (typeof x !== "string")
        return;
    const m = x.match(/^git\+(?:https:\/\/|ssh:\/\/git@)github\.com\/fjellgrunn\/([a-z0-9-]+)(?:\.git)?#([a-f0-9]{40})$/) ??
        x.match(/^https:\/\/codeload\.github\.com\/fjellgrunn\/([a-z0-9-]+)\/tar\.gz\/([a-f0-9]{40})$/);
    return m ? m[1] + "@" + m[2] : undefined;
}
function dependencies(raw, result) {
    const { issue, report } = result;
    if (!obj(raw) ||
        (raw.lockfileVersion !== 2 && raw.lockfileVersion !== 3) ||
        !obj(raw.packages) ||
        !obj(raw.packages[""])) {
        issue("packages", "LOCK");
        return;
    }
    const installed = new Map(), copies = new Map();
    const root = raw.packages[""];
    const roots = new Map();
    for (const [p, entry] of Object.entries(raw.packages)) {
        const name = p.match(/(?:^|\/)node_modules\/(@fjell\/[a-z0-9._-]+)$/)?.[1];
        if (!name || name === "@fjell/docs-template")
            continue;
        const node = obj(entry) && entry.link === true && typeof entry.resolved === "string"
            ? raw.packages[entry.resolved]
            : entry;
        if (!obj(node) ||
            typeof node.version !== "string" ||
            !node.version.length) {
            issue("packages", "LOCK");
            continue;
        }
        if (p === "node_modules/" + name)
            roots.set(name, node);
        const versions = installed.get(name) ?? new Set();
        versions.add(node.version);
        installed.set(name, versions);
        copies.set(name, (copies.get(name) ?? 0) + 1);
    }
    const direct = new Map(), loose = new Set();
    for (const section of [
        "dependencies",
        "devDependencies",
        "optionalDependencies",
    ]) {
        const dependencies = root[section];
        if (!Object.hasOwn(root, section))
            continue;
        if (!obj(dependencies)) {
            issue("packages", "LOCK");
            continue;
        }
        for (const [name, v] of Object.entries(dependencies)) {
            if (!name.startsWith("@fjell/") || name === "@fjell/docs-template")
                continue;
            direct.set(name, {
                spec: v,
                optional: section === "optionalDependencies",
            });
        }
    }
    for (const [name, { spec, optional }] of direct) {
        const node = roots.get(name);
        const rev = revision(spec);
        const exact = typeof spec === "string" && release.test(spec);
        if (!rev && !exact)
            loose.add(name);
        if (!node) {
            if (!optional)
                issue("packages", "UNRESOLVED");
            continue;
        }
        if ((exact && node.version !== spec) ||
            (rev && revision(node.resolved) !== rev) ||
            (Object.hasOwn(node, "name") && node.name !== name))
            issue("packages", "PIN_MISMATCH");
    }
    const multiple = [...copies.values()].filter((n) => n > 1).length, conflicting = [...installed.values()].filter((v) => v.size > 1).length;
    report.checks.packages = {
        direct: direct.size,
        installed: installed.size,
        multiple,
        conflicting,
        unpinned: loose.size,
    };
    issue("packages", "MULTIPLE", conflicting);
    issue("packages", "MULTIPLE", multiple - conflicting, "warning");
    issue("packages", "RANGE", loose.size, "warning");
}
export function inspectLock(raw) {
    const result = diagnostic();
    dependencies(raw, result);
    return result.report;
}
/** Pass parsed, size-bounded JSON. No filesystem or network access. */
export function inspect(raw) {
    const result = diagnostic(), { report, issue } = result;
    if (!obj(raw) ||
        raw.format !== "fjell.project/1" ||
        !Array.isArray(raw.items) ||
        !Object.keys(raw).every((k) => [
            "format",
            "domain",
            "items",
            "observedKeys",
            "target",
            "contract",
            "answers",
            "graph",
            "lock",
        ].includes(k))) {
        issue("domain", "PROJECT");
        return report;
    }
    if (Object.hasOwn(raw, "lock"))
        dependencies(raw.lock, result);
    let d;
    try {
        d = domain(raw.domain);
    }
    catch {
        issue("domain", "DOMAIN");
        return report;
    }
    report.checks.domain = {
        version: d.version,
        kinds: Object.keys(d.items).length,
    };
    const observed = Object.hasOwn(raw, "observedKeys") ? raw.observedKeys : [];
    if (!Array.isArray(observed))
        issue("identity", "PROJECT");
    report.checks.identity = scan(d, [
        ...raw.items.map((r) => (obj(r) ? r.key : null)),
        ...(Array.isArray(observed) ? observed : []),
    ], issue);
    if (Object.hasOwn(raw, "graph")) {
        const g = raw.graph;
        if (!obj(g) ||
            !Object.keys(g).every((k) => ["readers", "query", "limits"].includes(k)))
            issue("graph", "GRAPH");
        else
            try {
                const p = explain(d, g.readers, g.query, g.limits);
                report.checks.graph = {
                    steps: p.steps.length,
                    maxDepth: p.maxDepth,
                    maxRows: p.maxRows,
                    maxCalls: p.maxCalls,
                };
            }
            catch (e) {
                issue("graph", e instanceof PlannerError &&
                    (e.code === "BUDGET" || e.code === "UNSUPPORTED")
                    ? e.code
                    : "GRAPH");
            }
    }
    let rows;
    try {
        rows = snapshot(d, raw.items);
    }
    catch (e) {
        const code = e instanceof Invalid ? e.code : "ITEM";
        issue("snapshot", code === "DUPLICATE" || code === "MISSING"
            ? code
            : code === "KEY"
                ? "INVALID_KEY"
                : "ITEM");
        return report;
    }
    report.checks.snapshot = {
        records: rows.length,
        tombstones: rows.filter((r) => r.events.deleted.at !== null).length,
    };
    try {
        const doc = pack(d, rows), restored = unpack(d, doc);
        if (!compare(d, rows, restored).ok)
            issue("document", "DOCUMENT");
        report.checks.document = {
            roots: doc.roots.length,
            restored: restored.length,
        };
    }
    catch {
        issue("document", "DOCUMENT");
    }
    if (Object.hasOwn(raw, "target"))
        try {
            const p = plan(d, rows, raw.target);
            report.checks.transfer = {
                create: p.create.length,
                keep: p.keep.length,
                conflicts: p.conflicts.length,
                atomicGroup: p.create.length - p.atomicFrom,
            };
            issue("transfer", "CONFLICT", p.conflicts.length);
        }
        catch {
            issue("transfer", "TARGET");
        }
    if (Object.hasOwn(raw, "contract"))
        try {
            const a = audit(d, rows, raw.contract);
            const failed = a.checks.filter((c) => !c.ok).length;
            const summary = {
                checks: a.checks.length,
                failed,
                externalChecks: 0,
                externalFailed: 0,
            };
            report.checks.contracts = summary;
            issue("contracts", "FACTS", failed);
            if (Object.hasOwn(raw, "answers"))
                try {
                    const answer = verify(d, raw.contract, raw.answers);
                    summary.externalChecks = answer.checks.length;
                    summary.externalFailed = answer.checks.filter((c) => !c.ok).length;
                    issue("contracts", "API_DRIFT", summary.externalFailed);
                }
                catch {
                    issue("contracts", "ANSWER");
                }
        }
        catch {
            issue("contracts", "CONTRACT");
        }
    else if (Object.hasOwn(raw, "answers"))
        issue("contracts", "CONTRACT");
    return report;
}
export function render(report) {
    return [
        report.ok ? "PASS" : "FAIL",
        ...Object.entries(report.checks).map(([k, v]) => k +
            "  " +
            Object.entries(v)
                .map(([f, n]) => f + "=" + n)
                .join("  ")),
        ...report.findings.map((f) => f.severity + " " + f.code + " (" + f.count + ")  " + f.remedy),
    ].join("\n");
}
