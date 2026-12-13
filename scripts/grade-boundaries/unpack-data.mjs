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
  const content = Buffer.from(data, "base64");
  if (createHash("sha256").update(content).digest("hex") !== sha256) throw new Error("Corrupt grade resource: " + path);
  const target = resolve(root, path);
  if (existsSync(target) && readFileSync(target).equals(content)) continue;
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, content);
}
