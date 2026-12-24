import { inspect, render } from "../dist/index.js";
import { readJson } from "../dist/input.js";
import { fileURLToPath } from "node:url";
for (const file of ["ledger", "drift"]) {
  const input = readJson(
    fileURLToPath(new URL("../fixtures/" + file + ".json", import.meta.url)),
  );
  console.log(render(inspect(input)));
}
