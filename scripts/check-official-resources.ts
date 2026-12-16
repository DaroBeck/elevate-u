import { getExactPastPapers } from "../src/lib/paperCatalog";
import { getSpecificationDocs } from "../src/lib/specifications";
import { allSubjectsForLevel, examBoardsFor, levelLabels, OTHER_SUBJECTS_LABEL, slugify, type Level } from "../src/lib/subjects";
import { checkSmallBatch, officialCatalogueUrl } from "./official-resource-health.mjs";

type Target = { url:string; expectPDF:boolean; route:string; label:string };
function catalogueTargets(routeFilter: string) {
  const targets = new Map<string,Target>();
  for (const level of Object.keys(levelLabels) as Level[]) {
    for (const subject of allSubjectsForLevel(level)) {
      if (subject === OTHER_SUBJECTS_LABEL) continue;
      const slug = slugify(subject);
      for (const board of examBoardsFor(level,subject)) {
        const route = [level,slug,board.code].join("/");
        if (route !== routeFilter) continue;
        function add(href:string | undefined,label:string) {
          const safe = href && officialCatalogueUrl(href);
          if (safe && !targets.has(safe.url))
            targets.set(safe.url,{url:safe.url,expectPDF:/\.pdf$/i.test(new URL(safe.url).pathname),route,label});
        }
        for (const doc of getSpecificationDocs(level,slug,board.code)) add(doc.url,doc.label);
        const archive = getExactPastPapers(level,slug,board.code);
        add(archive?.source?.url,"Official archive page");
        add(archive?.legacySource?.url,"Official legacy archive page");
        for (const collection of archive?.collections ?? []) add(collection.url,collection.label);
        for (const paper of archive?.papers ?? []) {
          const prefix = paper.session + " · " + paper.title;
          add(paper.questionPaper,prefix + " · Question paper");
          add(paper.markScheme,prefix + " · Mark scheme");
          add(paper.examinerReport,prefix + " · Examiner report");
          for (const extra of paper.extras ?? []) add(extra.url,prefix + " · " + extra.label);
        }
        break;
      }
    }
  }
  return [...targets.values()];
}

async function main() {
  const args = process.argv.slice(2);
  const route = args[0] ?? "";
  if (!/^[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+$/.test(route) || args.slice(1).some(a => a !== "--check" && !/^--offset=\d{1,5}$/.test(a))) {
    console.error("Usage: npx tsx scripts/check-official-resources.ts gcse/biology/aqa [--offset=0] [--check]");
    process.exitCode = 2;
    return;
  }
  const offset = Number(args.find(a => a.startsWith("--offset="))?.split("=")[1] ?? 0);
  const catalogue = catalogueTargets(route);
  if (!catalogue.length) {
    console.error("No approved official static resources found for this exact course.");
    process.exitCode = 2;
    return;
  }
  const batch = catalogue.slice(offset,offset+12);
  const requested = args.includes("--check");
  const results = requested ? await checkSmallBatch(batch) : batch.map(target => ({...target,status:"not-checked"}));
  console.log(JSON.stringify({mode:requested ? "check" : "plan", checkedAt:requested ? new Date().toISOString() : null,
    route,offset,totalEligible:catalogue.length,nextOffset:offset + batch.length < catalogue.length ? offset + batch.length : null,
    note:"Review findings manually. No edits; redirects are not followed. Reachable does not validate document contents.",results},null,2));
}
void main();
