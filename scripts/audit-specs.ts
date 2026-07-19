// One-off audit: reproduce every subject/board page the app generates, then
// cross-check against specifications.ts. Finds:
//   A) orphaned spec keys — a spec exists but no page ever requests that key
//      (i.e. wrong slug/board → the page shows a broken/absent spec link)
//   B) pages with no spec at all (informational; many are intentional gaps)
import { readFileSync } from "node:fs";
import {
  allSubjectsForLevel,
  apCategories,
  examBoardsFor,
  ibGroups,
  ibLevelsFor,
  levelLabels,
  OTHER_SUBJECTS_LABEL,
  slugify,
  type Level,
} from "../src/lib/subjects";
import { getSpecificationDocs } from "../src/lib/specifications";

// Every key a real page can request: `${level}/${subjectSlug}/${boardCode}`.
const appKeys = new Set<string>();
const pageInfo: { key: string; level: Level; subject: string; board: string }[] =
  [];

function add(level: Level, subject: string, slug: string, board: string) {
  const k = `${level}/${slug}/${board}`;
  appKeys.add(k);
  pageInfo.push({ key: k, level, subject, board });
}

for (const level of Object.keys(levelLabels) as Level[]) {
  if (level === "ap") {
    for (const cat of apCategories)
      for (const s of cat.subjects) add(level, s, slugify(s), "collegeboard");
  } else if (level === "ib") {
    for (const g of ibGroups)
      for (const s of g.subjects)
        for (const b of ibLevelsFor(s.name)) add(level, s.name, slugify(s.name), b.code);
  } else {
    for (const s of allSubjectsForLevel(level)) {
      if (s === OTHER_SUBJECTS_LABEL) continue;
      const slug = slugify(s);
      for (const b of examBoardsFor(level, s)) add(level, s, slug, b.code);
    }
  }
}

// Extract the top-level spec keys straight from the source (the map isn't
// exported). Keys look like:  "igcse/english/edexcel":
const src = readFileSync(new URL("../src/lib/specifications.ts", import.meta.url), "utf8");
const specKeys = [
  ...src.matchAll(/^\s{2}"([a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+)":/gim),
].map((m) => m[1]);
const uniqueSpecKeys = [...new Set(specKeys)];

// A) Orphaned spec keys — spec written but no page requests it.
const orphaned = uniqueSpecKeys.filter((k) => !appKeys.has(k));

// B) Pages missing a spec. For as-level the page also pulls the a-level doc,
// so treat an as-level page as covered if either exists.
const missing: { key: string; level: Level; subject: string; board: string }[] = [];
for (const p of pageInfo) {
  let docs = getSpecificationDocs(p.level, p.key.split("/")[1], p.board);
  if (docs.length === 0 && p.level === "as-level") {
    docs = getSpecificationDocs("a-level", p.key.split("/")[1], p.board);
  }
  if (docs.length === 0) missing.push(p);
}

console.log(`Pages generated:        ${appKeys.size}`);
console.log(`Spec keys in file:      ${uniqueSpecKeys.length}`);
console.log(`Pages WITH a spec:      ${appKeys.size - missing.length}`);
console.log(`Pages MISSING a spec:   ${missing.length}`);
console.log("");

console.log("=== A) ORPHANED SPEC KEYS (spec exists but no page uses it → BROKEN) ===");
if (orphaned.length === 0) console.log("  none 🎉");
for (const k of orphaned.sort()) console.log("  " + k);

console.log("");
console.log("=== B) MISSING SPECS, grouped by level (may be intentional gaps) ===");
const byLevel = new Map<string, string[]>();
for (const m of missing) {
  const arr = byLevel.get(m.level) ?? [];
  arr.push(`${m.key}  (${m.subject})`);
  byLevel.set(m.level, arr);
}
for (const [lvl, arr] of byLevel) {
  console.log(`\n  [${lvl}] ${arr.length} missing`);
  for (const a of arr.sort()) console.log("    " + a);
}
