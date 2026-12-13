// Restore a self-contained and checksum-verified release to source/build paths.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";

const root = fileURLToPath(new URL("../../", import.meta.url));
const pack = Buffer.concat(["00", "01", "02"].map(suffix => readFileSync(new URL(`./release-data.part${suffix}`, import.meta.url))));
const permitted = /^(?:src\/lib\/gradeBoundaries\/[a-z0-9-]+\.json|scripts\/grade-boundaries\/assets\/(?:Carlito_(?:400Regular|700Bold)\.ttf|summary-logo\.png))$/;
const entries = JSON.parse(gunzipSync(pack, { maxOutputLength: 32 * 1024 * 1024 }));
const seen = new Set();
for (const { path, data, sha256 } of entries) {
  if (!permitted.test(path) || seen.has(path)) throw new Error("Unexpected grade resource path: " + path);
  seen.add(path);
  const archived = Buffer.from(data, "base64");
  if (createHash("sha256").update(archived).digest("hex") !== sha256) throw new Error("Corrupt grade resource: " + path);
  // Reviewed replacement data can be shipped without repacking every board.
  const isDataset = path.startsWith("src/lib/gradeBoundaries/");
  const override = isDataset && new URL("./data-updates/" + path.split("/").at(-1), import.meta.url);
  const additions = isDataset && new URL("./data-updates/" + path.split("/").at(-1).replace(/\.json$/, ".add.json"), import.meta.url);
  let content = override && existsSync(override) ? readFileSync(override) : archived;
  if (additions && existsSync(additions)) {
    const combined = [...JSON.parse(content), ...JSON.parse(readFileSync(additions))];
    const routes = combined.map(entry => entry.route);
    if (new Set(routes).size !== routes.length) throw new Error("Duplicate grade dataset route: " + path);
    content = Buffer.from(JSON.stringify(combined) + "\n");
  }
  const target = resolve(root, path);
  if (existsSync(target) && readFileSync(target).equals(content)) continue;
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, content);
}
