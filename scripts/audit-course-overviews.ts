import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve, join } from "node:path";

type Doc={ label:string; url:string };
type Board={code:string; name:string};
type Addition={level:string; subject:string; board:Board; docs:Doc[]; source:string; syllabusCode?:string};
const [, , checkoutArg, outputArg] = process.argv;
if (!checkoutArg || !outputArg) throw new Error("Usage: node --import tsx /path/audit-overview.ts /path/to/elevate-u /path/to/output");
const checkout=resolve(checkoutArg), output=resolve(outputArg);
const requireHere=createRequire(join(checkout,"package.json"));
const subjects=requireHere("./src/lib/subjects.ts");
const {getSpecificationDocs}=requireHere("./src/lib/specifications.ts");
const {addedQualifications}=requireHere("./src/lib/qualificationAdditions.ts") as {addedQualifications:Addition[]};
const {currentQualificationSpecifications, retiredQualifications, getQualificationNote}=requireHere("./src/lib/currentQualifications.ts");
const overviewModule=join(checkout,"src/lib/courseOverview/index.ts");
const overview=existsSync(overviewModule)?requireHere(overviewModule).getCourseOverview:undefined;
const load=<T>(name:string)=>JSON.parse(readFileSync(join(checkout,"src/lib/paperArchives",name),"utf8")) as T;
const knownPublicDownloads=existsSync(join(checkout,"src/lib/paperArchives/direct-specification-downloads.json"))?load<Record<string,Doc[]>>("direct-specification-downloads.json"):{};
const contextual=/\b(?:withdrawn|archived|archive|legacy|discontinued|no standalone|related [a-]?level|course list|programme curriculum|limited-availability subject guidance|list of (?:courses|qualifications|subjects))\b/i;
const latestEra=/\b(?:first assessment|first examination|effective|from|first teaching)\b/i;
const boardDomains:Record<string,string[]>={
  aqa:["aqa.org.uk","cdn.sanity.io"],
  oxfordaqa:["oxfordaqa.com"],
  ocr:["ocr.org.uk"],"ocr-a":["ocr.org.uk"],"ocr-b":["ocr.org.uk"],
  edexcel:["pearson.com"],"edexcel-a":["pearson.com"],"edexcel-b":["pearson.com"],"edexcel-ial":["pearson.com"],
  eduqas:["eduqas.co.uk","wjec.co.uk"],"eduqas-a":["eduqas.co.uk"],"eduqas-b":["eduqas.co.uk"],wjec:["wjec.co.uk","cbac.co.uk","eduqas.co.uk","healthandcarelearning.wales"],
  ccea:["ccea.org.uk"],cambridge:["cambridgeinternational.org"],
  collegeboard:["collegeboard.org"],sl:["ibo.org"],hl:["ibo.org"],core:["ibo.org"],
  ncfe:["ncfe.org.uk","qualhub.co.uk"], "city-and-guilds":["cityandguilds.com"], "city-guilds":["cityandguilds.com"],
  ual:["arts.ac.uk"], "gateway-qualifications":["gatewayqualifications.org.uk"],
  "asdan":["asdan.org.uk"], vtct:["vtctskills.org.uk","vtct.org.uk"],
  highfield:["highfieldqualifications.com"], tquk:["tquk.org"],
  ocrcambridgetechnicals:["ocr.org.uk"], pearson:["pearson.com"],
  iql:["iql.org.uk"], "national-extension-college":["nec.ac.uk"],
};
type Kind="official-document-candidate"|"official-page-candidate"|"guest-download-page"|"context-only"|"unclassified-link";
type Candidate=Doc&{kind:Kind; origin:string; futureEditionPossible:boolean};
function candidate(doc:Doc,board:string,origin:string):Candidate{
  let kind:Kind="unclassified-link";
  try{
    const url=new URL(doc.url), host=url.hostname.toLowerCase();
    const accepted=(boardDomains[board]??[]).some(domain=>host===domain||host.endsWith("."+domain)) &&
      (host!=="cdn.sanity.io" || url.pathname.startsWith("/files/p28bar15/green/"));
    if(contextual.test(doc.label)||origin==="related A Level only") kind="context-only";
    else if(accepted && host==="learning.cambridgeinternational.org" && url.hash.startsWith("#module-")) kind="guest-download-page";
    else if(accepted && url.protocol==="https:") kind=/\.pdf$/i.test(url.pathname)?"official-document-candidate":"official-page-candidate";
  }catch{/* malformed URL is not promoted */}
  return {...doc,origin,kind,futureEditionPossible:latestEra.test(doc.label)};
}
const priorities:Record<Kind,number>={"official-document-candidate":0,"official-page-candidate":1,"guest-download-page":2,"unclassified-link":3,"context-only":4};
const routeRows=new Map<string,{level:string;slug:string;subject:string;board:Board}>();
const discrepancies:string[]=[];
for(const level of Object.keys(subjects.levelLabels)){
  for(const subject of [...new Set<string>(subjects.allSubjectsForLevel(level))]){
    if(subject===subjects.OTHER_SUBJECTS_LABEL) continue;
    const slug:string=subjects.slugify(subject);
    const resolvedSubject=subjects.resolveSubjectForLevel(level,slug);
    if(!resolvedSubject){discrepancies.push(level+"/"+slug+": listing exists but page resolver rejects");continue;}
    const visible=subjects.examBoardsFor(level,subject) as Board[];
    const actual=subjects.examBoardsFor(level,resolvedSubject) as Board[];
    for(const board of visible){
      const route=level+"/"+slug+"/"+board.code;
      if(!actual.some(b=>b.code===board.code)){discrepancies.push(route+": listing board does not resolve");continue;}
      routeRows.set(route,{level,slug,subject:resolvedSubject,board});
    }
  }
}
for(const g of subjects.ibGroups){
  for(const s of g.subjects){
    for(const b of s.levels){
      const route="ib/"+subjects.slugify(s.name)+"/"+b;
      if(!routeRows.has(route)) discrepancies.push(route+": IB grouped listing advertises an unresolved board level");
    }
  }
}
const duplicates:Record<string,string[]>={};
const uiUrls=new Map<string,string[]>();
const rows=[...routeRows].sort(([a],[b])=>a.localeCompare(b)).map(([route,{level,slug,subject,board}])=>{
  const exactSpecs=(getSpecificationDocs(level,slug,board.code) as Doc[]);
  const seen=new Set<string>();
  const candidates:Candidate[]=[];
  function add(doc:Doc,origin:string){
    if(!doc.url || seen.has(doc.url))return;
    seen.add(doc.url);candidates.push(candidate(doc,board.code,origin));
  }
  exactSpecs.forEach(doc=>add(doc,"route specification resolver"));
  knownPublicDownloads[route]?.forEach(doc=>add(doc,"verified download inventory"));
  const addition=addedQualifications.find(a=>a.level===level&&subjects.slugify(a.subject)===slug&&a.board.code===board.code);
  const officialLink=currentQualificationSpecifications[route]?.source ?? addition?.source;
  if(officialLink) add({label:"Board listing / qualification validation",url:officialLink},"qualification catalogue source");
  if(level==="as-level") (getSpecificationDocs("a-level",slug,board.code) as Doc[]).forEach(doc=>add(doc,"related A Level only"));
  const variants=overview?.(level,slug,board.code);
  const retired=retiredQualifications.some((r:{route:string})=>r.route===route);
  for(const doc of exactSpecs){
    if(!uiUrls.has(doc.url)) uiUrls.set(doc.url,[]);
    uiUrls.get(doc.url)!.push(route);
  }
  candidates.sort((a,b)=>priorities[a.kind]-priorities[b.kind]);
  const candidateCount=(kind:Kind)=>candidates.filter(c=>c.kind===kind).length;
  return {
    route,level,subject,board:board.name,boardCode:board.code, retiredFlag:retired,
    catalogueCode:addition?.syllabusCode??null,
    routeNote:getQualificationNote(level,slug,board.code)??null,
    overviewVariants:variants?.length??0,
    sourceStatus:candidateCount("official-document-candidate")?"official-document-candidate":
      candidateCount("guest-download-page")?"guest-download-page":
      candidateCount("official-page-candidate")?"official-page-candidate":
      candidateCount("unclassified-link")?"unclassified-link":
      candidates.length?"context-only":"none",
    exactRouteSpecLinks:exactSpecs.length,
    officialDocumentCandidates:candidateCount("official-document-candidate"),
    firstCandidate:candidates.find(c=>priorities[c.kind]<=2)?.url??null,
    candidates,
    assessmentReview:variants?.length?"overview-exists-review-independently":"pending-human-verification",
    checksRequired:[
      "Match board, route level, qualification title and exact specification/syllabus code.",
      "Match specification issue / year / exam series and grading or assessment variant.",
      "Record document page, assessment components, exact durations/marks/weights, and board-specific exceptions.",
      "Verify syllabus topics/choices and paper mappings, coursework/practical obligations and regional eligibility before publication.",
    ],
  };
});
for(const [url,routes] of uiUrls) if(routes.length>1) duplicates[url]=routes;
const summary={
  scope:"Active routable qualification/board variants from the app catalogue; excluded universal Other Subjects catch-all; matching links are candidates, not content verification.",
  siteOverviewDataPresent:!!overview,
  total: rows.length,
  routeDiscrepancies:[...new Set(discrepancies)].sort(),
  retiredStillRoutable:rows.filter(r=>r.retiredFlag).map(r=>r.route),
  overviewRoutes:rows.filter(r=>r.overviewVariants>0).length,
  overviewVariants:rows.reduce((n,r)=>n+r.overviewVariants,0),
  distinctUrls:uiUrls.size,
  duplicateUrls:Object.keys(duplicates).length,
  byLevel:Object.keys(subjects.levelLabels).map(level=>{
    const group=rows.filter(r=>r.level===level);
    return {level,routes:group.length,withOverview:group.filter(r=>r.overviewVariants>0).length,
      noRouteSpec:group.filter(r=>!r.exactRouteSpecLinks).length,
      officialDocumentCandidate:group.filter(r=>r.sourceStatus==="official-document-candidate").length,
      officialPageCandidate:group.filter(r=>r.sourceStatus==="official-page-candidate").length,
      guestDownloadPage:group.filter(r=>r.sourceStatus==="guest-download-page").length,
      unclassifiedLink:group.filter(r=>r.sourceStatus==="unclassified-link").length,
      contextOnly:group.filter(r=>r.sourceStatus==="context-only").length,
      noEvidence:group.filter(r=>r.sourceStatus==="none").length};
  }),
};
const csv=(values:unknown[])=>values.map(x=>'"'+String(x??"").replace(/"/g,'""')+'"').join(",");
mkdirSync(output,{recursive:true});
writeFileSync(join(output,"summary.json"),JSON.stringify(summary,null,2)+"\n");
writeFileSync(join(output,"route-audit.json"),JSON.stringify(rows,null,2)+"\n");
writeFileSync(join(output,"shared-source-urls.json"),JSON.stringify(duplicates,null,2)+"\n");
writeFileSync(join(output,"route-audit.csv"),[
  csv(["route","level","subject","board","board code","catalogue code","overview variants","source status","route spec links","official document candidates","first source candidate","assessment evidence status"]),
  ...rows.map(r=>csv([r.route,r.level,r.subject,r.board,r.boardCode,r.catalogueCode,r.overviewVariants,r.sourceStatus,r.exactRouteSpecLinks,r.officialDocumentCandidates,r.firstCandidate,r.assessmentReview])),
].join("\n")+"\n");
console.table(summary.byLevel);console.log(JSON.stringify({...summary,byLevel:undefined},null,2));
