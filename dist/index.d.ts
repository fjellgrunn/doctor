declare const remedies: {
    readonly PROJECT: "Use a fjell.project/1 object with a domain and a complete Item array. Remove unknown options.";
    readonly DOMAIN: "Check the domain version, ordered parent chain, field bounds, views and references.";
    readonly ID_TYPE: "Use the declared ID type for the entire route, including its ancestor locations.";
    readonly INVALID_KEY: "Repair the key and immediate-parent-first locations before indexing.";
    readonly CACHE_ALIAS: "A string-normalizing store may merge distinct keys. Isolate this route and migrate the IDs explicitly.";
    readonly ITEM: "Recover the complete record and required lifecycle fields. A partial view cannot replace a record.";
    readonly DUPLICATE: "Identify the authoritative record for each complete key. Do not guess which copy wins.";
    readonly MISSING: "Restore the missing reference or parent, or check a closed dataset.";
    readonly DOCUMENT: "Check nesting and references before transferring a document.";
    readonly TARGET: "Validate the target snapshot and its scoped revision.";
    readonly CONFLICT: "Review the different target values. Do not overwrite them on retry.";
    readonly CONTRACT: "Correct the contract shape, paths or domain version.";
    readonly FACTS: "Compare each business assertion against independent expected answers.";
    readonly ANSWER: "Supply complete answer tuples for every declared check.";
    readonly API_DRIFT: "Investigate the application query, including joins and per-parent pagination.";
    readonly GRAPH: "Check the query, server field allow-list and declared reader capabilities.";
    readonly BUDGET: "Narrow the selection or improve batching before raising limits.";
    readonly UNSUPPORTED: "Use a reader that supports the required child paging and filter semantics.";
    readonly LOCK: "Supply an npm v2 or v3 package lock with a packages map.";
    readonly UNRESOLVED: "A required direct Fjell dependency is absent from the root installation. Rebuild the lockfile and verify a clean install.";
    readonly PIN_MISMATCH: "The root installation differs from an exact release or source revision. Reconcile the manifest and lockfile before installation.";
    readonly MULTIPLE: "Inspect the dependency paths with npm ls and align compatible versions.";
    readonly RANGE: "Use an exact release or immutable source revision for direct Fjell dependencies.";
};
export type Code = keyof typeof remedies;
type Category = "domain" | "identity" | "snapshot" | "document" | "transfer" | "contracts" | "graph" | "packages";
export type Finding = {
    category: Category;
    code: Code;
    severity: "warning" | "error";
    count: number;
    remedy: string;
};
export type Report = {
    format: "fjell.report/1";
    ok: boolean;
    checks: Partial<Record<Category, Record<string, number>>>;
    findings: Finding[];
};
export declare function inspectLock(raw: unknown): Report;
/** Pass parsed, size-bounded JSON. No filesystem or network access. */
export declare function inspect(raw: unknown): Report;
export declare function render(report: Report): string;
export {};
