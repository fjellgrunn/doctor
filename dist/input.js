/** Local input boundary shared by the CLI and the MCP adapter. */
import { openSync, readSync, closeSync, fstatSync } from "node:fs";
export const MAX_BYTES = 8 * 1024 * 1024;
// Compare the original decimal scale with the actual trailing zero count.
// A rounded double alone cannot distinguish -1250 from -1250.0000000000000001.
// Never expand exponents. The lexer only sees syntax-checked JSON outside strings.
function exactInteger(token) {
    const n = Number(token);
    if (!Number.isSafeInteger(n))
        return false;
    const [coefficient = "", power = "0"] = token.split(/[eE]/);
    const point = coefficient.indexOf(".");
    const scale = (point < 0 ? 0 : coefficient.length - point - 1) - Number(power);
    if (scale <= 0)
        return true;
    const digits = coefficient.replace("-", "").replace(".", "");
    if (!/[1-9]/.test(digits))
        return true;
    if (scale >= digits.length)
        return false;
    return !/[1-9]/.test(digits.slice(-scale));
}
export function parseJson(text) {
    if (Buffer.byteLength(text) > MAX_BYTES)
        throw Error("SIZE");
    // JSON.parse checks syntax. This pass rejects duplicate (also escaped) member names.
    const value = JSON.parse(text);
    const stack = [];
    for (const match of text.matchAll(/"(?:[^"\\]|\\.)*"|[{}\[\]]|-?[0-9][0-9eE+.-]*/g)) {
        const x = match[0];
        if (x === "{" || x === "[") {
            if (stack.length >= 64)
                throw Error("DEPTH");
            stack.push(new Set());
        }
        else if (x === "}" || x === "]")
            stack.pop();
        else if (x[0] !== '"') {
            if (!exactInteger(x))
                throw Error("NUMBER");
        }
        else {
            let i = match.index + x.length;
            while (i < text.length && /\s/.test(text[i]))
                i++;
            if (text[i] !== ":")
                continue;
            const k = JSON.parse(x), keys = stack.at(-1);
            if (keys.has(k))
                throw Error("DUPLICATE_MEMBER");
            keys.add(k);
        }
    }
    return value;
}
export function readJson(path) {
    const fd = openSync(path, "r");
    try {
        const stat = fstatSync(fd);
        if (!stat.isFile() || stat.size > MAX_BYTES)
            throw Error("SIZE");
        const data = Buffer.alloc(stat.size + 1);
        let total = 0;
        while (total < data.length) {
            const n = readSync(fd, data, total, data.length - total, null);
            if (!n)
                break;
            total += n;
        }
        if (total !== stat.size)
            throw Error("CHANGED");
        return parseJson(new TextDecoder("utf-8", { fatal: true }).decode(data.subarray(0, total)));
    }
    finally {
        closeSync(fd);
    }
}
