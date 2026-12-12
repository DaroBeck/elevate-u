import { writeFileSync } from "node:fs";
import { allSubjectsForLevel, examBoardsFor, slugify, type Level } from "../src/lib/subjects";
import { getPastPapers } from "../src/lib/paperCatalog";
import { archiveYearKey } from "../src/lib/paperPractice";
import type { PastPaper } from "../src/lib/pastPapers";

const requested = process.argv.slice(2) as Level[];
const levels: Level[] = requested.length ? requested : ["level-3", "level-2", "gcse", "igcse", "o-level", "ib", "ap"];
function years(papers: PastPaper[]) {
  return [...new Set(papers.map(archiveYearKey).filter((x) => /^\d{4}$/.test(x)))].sort().join(", ") || "—";
}
const lines = [
  "# Public past-paper coverage",
  "",
  "The years below reflect the official files included in this preview, not every series ever sat. Specimens, samples and practice sets are separate. An exam year can contain only some components, tiers or supporting files. Blank coverage is not filled from private Drive copies or unofficial mirrors.",
  "",
];
for (const level of levels) {
  const rows: string[] = [];
  let routes = 0, entries = 0, present = 0, guidance = 0;
  for (const subject of allSubjectsForLevel(level)) {
    if (slugify(subject) === "other-subjects") continue;
    for (const board of examBoardsFor(level,subject)) {
      const route = `${level}/${slugify(subject)}/${board.code}`;
      const a = getPastPapers(level,slugify(subject),board.code);
      const papers = a?.papers ?? [];
      const standard = papers.filter((p)=>!p.modified && p.questionPaper);
      const altered = papers.filter((p)=>p.modified);
      const models = standard.filter((p)=>!/^\d{4}$/.test(archiveYearKey(p)));
      const partial = papers.filter((p)=>!p.questionPaper).length;
      routes += 1; entries += papers.length; if (papers.length) present += 1; else if (a?.source) guidance += 1;
      rows.push(`| ${subject.replaceAll("|","\\|")} · ${board.name} | ${years(standard.filter((p)=>!p.legacy))} | ${years(standard.filter((p)=>p.legacy))} | ${models.length} | ${altered.length} | ${partial} | ${a?.source ? `[Official resources](${a.source.url})` : "No eligible source found"} |`);
    }
  }
  lines.push(`## ${level} · ${present}/${routes} routes with records · ${entries} entries${guidance ? ` · ${guidance} guides only` : ""}`,"",
    "| Qualification | Current exam years | Legacy exam years | Specimen/sample/practice | Modified | Standalone supporting records | Source |",
    "| --- | --- | --- | ---: | ---: | ---: | --- |", ...rows, "");
}
writeFileSync("docs/public-paper-coverage.md",lines.join("\n"));
