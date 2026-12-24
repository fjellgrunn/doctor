#!/usr/bin/env node
import { inspect, inspectLock, render } from "./index.js";
import { readJson } from "./input.js";
const usage = "Usage: fjell-doctor (check project.json | deps package-lock.json) [--json] [--strict]";
function run(args) {
    if (args.length === 1 && args[0] === "--help") {
        console.log(usage);
        return 0;
    }
    const [command, path, ...flags] = args;
    if (!path ||
        (command !== "check" && command !== "deps") ||
        flags.some((s) => s !== "--json" && s !== "--strict")) {
        console.error(usage);
        return 2;
    }
    try {
        const raw = readJson(path), report = command === "check" ? inspect(raw) : inspectLock(raw);
        console.log(flags.includes("--json") ? JSON.stringify(report) : render(report));
        return !report.ok || (flags.includes("--strict") && report.findings.length)
            ? 1
            : 0;
    }
    catch {
        console.error("Cannot inspect input. Supply one readable, bounded UTF-8 JSON file without duplicate keys.");
        return 2;
    }
}
process.exitCode = run(process.argv.slice(2));
