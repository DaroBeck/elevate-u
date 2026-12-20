// Read-only, bounded verification of representative public exam-board links.
// This never contacts user-supplied URLs or follows redirects.
import { writeFile } from "node:fs/promises";
import { getExactPastPapers } from "../src/lib/paperCatalog";
import { getSpecificationDocs } from "../src/lib/specifications";
import { checkSmallBatch, officialCatalogueUrl } from "./official-resource-health.mjs";

const examples = [
  ["gcse","biology","aqa"],["gcse","mathematics","edexcel"],
  ["gcse","english-literature","ccea"],["gcse","mathematics","wjec"],
  ["igcse","chemistry","edexcel"],["igcse","biology","cambridge"],
  ["igcse","accounting","oxfordaqa"],["o-level","mathematics-syllabus-d","cambridge"],
  ["as-level","art-and-design","ocr"],["a-level","chemistry","edexcel"],
  ["a-level","further-mathematics","ocr-b"],["level-3","additional-maths","ocr"],
  ["level-3","criminology","wjec"],["level-2","further-maths","aqa"],
  ["ib","biology","sl"],["ap","ap-physics-1-algebra-based","collegeboard"],
] as const;

type Target = { url:string; expectPDF:boolean; route:string; label:string; group:string };

async function main() {
  const destination=process.argv[2];
  if(!destination)throw new Error("Supply the output JSON path.");
  const routes=new Set(process.argv.slice(3));
  const groups=new Map<string,Target[]>();
  const urls=new Set<string>();
  for (const [l,s,b] of examples) {
    const route=[l,s,b].join("/");
    if(routes.size&&!routes.has(route))continue;
    const archive=getExactPastPapers(l,s,b);
    function add(url:string|undefined,label:string) {
      const target=url&&officialCatalogueUrl(url);
      if(!target || urls.has(target.url))return;
      const group=groups.get(target.owner)??[];
      if(group.length>=12)return;
      urls.add(target.url);
      group.push({url:target.url,expectPDF:/\.pdf$/i.test(new URL(target.url).pathname),route,label,group:target.owner});
      groups.set(target.owner,group);
    }
    for(const doc of getSpecificationDocs(l,s,b).slice(0,2))add(doc.url,doc.label);
    add(archive?.source?.url,"Publisher assessment page");
    const current=archive?.papers.find(p=>p.questionPaper&&!p.legacy&&!p.modified&&p.kind==="past")
      ?? archive?.papers.find(p=>p.questionPaper&&!p.legacy&&!p.modified);
    if(current) {
      add(current.questionPaper,`${current.session} · question paper`);
      add(current.markScheme,`${current.session} · mark scheme`);
    }
    const historic=archive?.papers.find(p=>p.questionPaper&&p.legacy&&!p.modified);
    if(historic)add(historic.questionPaper,`${historic.session} · legacy question paper`);
  }
  const checked=new Date().toISOString();
  const queues=[...groups.values()];
  const batches: Awaited<ReturnType<typeof checkSmallBatch>>[]=[];
  // Two separate publishers at a time; each publisher is checked sequentially.
  for(let i=0;i<queues.length;i+=2)batches.push(...await Promise.all(queues.slice(i,i+2).map(x=>checkSmallBatch(x))));
  const rows=batches.flat().map(x=>({
    "Course route":x.route,
    "Resource":x.label,
    "Status":({
      "reachable":"Reachable",
      "confirmed-dead":"Check: HTTP 404/410 twice",
      "restricted":"Access blocked or restricted",
      "redirected":"Moved or redirected",
      "rate-limited":"Publisher throttled",
      "transient":"No reliable response",
      "inconclusive":"Needs manual verification",
      "not-checked":"Not checked",
    } as Record<string,string>)[x.status]??x.status,
    "HTTP":x.http??"",
    "Checked UTC":checked.slice(0,10),
    "Official link":x.url,
    "Redirect destination":x.redirectedTo??"",
  }));
  await writeFile(destination,JSON.stringify({checked,rows},null,2)+"\n");
  console.log(JSON.stringify({checked,candidates:rows.length,statuses:Object.fromEntries([...new Set(rows.map(x=>x.Status))].map(k=>[k,rows.filter(x=>x.Status===k).length]))}));
}
void main();
