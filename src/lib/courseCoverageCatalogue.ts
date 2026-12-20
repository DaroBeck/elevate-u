import { getCourseOverview } from "./courseOverview";
import { getQualificationNote } from "./currentQualifications";
import { flattenCourseLessons } from "./course";
import { fsmqFullCourseKey, getPublishedFsmqCourse } from "./fsmqFullCoursePreview";
import { getGradeBoundaryNotice } from "./gradeBoundaryNotices";
import { getGradeBoundarySeries } from "./gradeBoundarySeries";
import { getExactPastPapers } from "./paperCatalog";
import { archiveDocumentStatuses } from "./paperDocumentAvailability";
import { archiveSittingKey, archiveYearKey, compareArchiveSittings, isExamSitting } from "./paperPractice";
import { pastPaperKey, type PastPaper, type SubjectPastPapers } from "./pastPapers";
import { getIndexedQuestionRefs, hasIndexedQuestions } from "./questionBankIndexed";
import { getQuestionBankPilot } from "./questionBankPilot";
import { getRolloutQuestionRefs } from "./questionBankRollout";
import { getSpecificationDocs, syllabusExamYears, type SpecDoc } from "./specifications";
import { resourceLink } from "./staffCoverage";
import linkChecks from "./staffGapData/link-checks.json";
import { verifiedStaffReleases } from "./staffResourceGaps";
import { allSubjectsForLevel, examBoardsFor, levelLabels, OTHER_SUBJECTS_LABEL, slugify, type Level } from "./subjects";
import { fsmqPracticeMetadata } from "./topicPracticeFsmq";

const home = "https://elevate-u-one.vercel.app";
const missing = "Missing on ElevateU";
const checking = "Needs verification";
const listed = "Listed";
export const coverageStatuses = [listed, checking, missing] as const;
export type CoverageStatus = typeof coverageStatuses[number];
export const coverageTabs = [
  { id: "past-papers", label: "Past papers", key: "pastPapers" },
  { id: "specifications", label: "Specifications", key: "specifications" },
  { id: "other-resources", label: "Other resources", key: "otherResources" },
] as const;
export type CoverageTab = typeof coverageTabs[number]["id"];
export type CoverageCourse = {level:Level; subject:string; slug:string; board:string; boardName:string; path:string};
export type CoverageSheetRow = Record<string,string|number>;
export const coverageScope =
  "Static ElevateU catalogue in this build. Staff-only/database additions, student progress and unpublished materials are not included. Listed means linked or installed here, not independently checked for every publisher or sitting.";
export const healthScope =
  `Stored link sample: ${linkChecks.checkedAt.slice(0,10)}, ${linkChecks.checked} June 2025 publisher PDFs checked, ${linkChecks.uncertain} unverified. Only recorded 404/410s are shown as broken. This does not recheck every link.`;

type Evidence = { label:string; source?:string };
type SpecEntry = SpecDoc & { type:"Direct PDF"|"Source page"|"Related or supporting"; specYear:string; edition:string; examYears:string; firstTeaching:string; firstAssessment:string };
type LinkSummary = { years:number[]; range:string; sittings:string[]; papers:number };
type PastPapersCoverage = {
  status:CoverageStatus; current:LinkSummary; legacy:LinkSummary; specimen:number; sample:number; practice:number;
  specimenBundles:number; sampleBundles:number; practiceBundles:number; modified:number; limited:number; attachmentsOnly:number; collections:number; schemes:number; reports:number; extras:number;
  records:number; components:string[]; variants:string[]; source?:string; legacySource?:string; archiveNote?:string;
  confirmed:Evidence[]; broken:Evidence[]; furtherCheck:Evidence[]; unreleased:number; notApplicable:number;
};
type SpecificationCoverage = {
  status:CoverageStatus; entries:SpecEntry[]; direct:number; sourcePages:number; firstTeaching:string[]; firstAssessment:string[]; examYears:string[]; specYears:string[]; editions:string[];
  primary?:SpecEntry; codes:string[]; broken:Evidence[];
};
type OtherCoverage = { status:CoverageStatus; overview:string; boundaries:string; boundariesLink?:string; questionBank:string; frequency:string;
  practice:string; fullCourse:string; revisionNotes:string; checklist:string; flashcards:string; mindMaps:string; blurt:string; mastery:string; mocks:string; modelAnswers:string };
export type CoverageRow = { course:CoverageCourse; pastPapers:PastPapersCoverage; specifications:SpecificationCoverage; otherResources:OtherCoverage };

const byName = (a:string,b:string)=>a.localeCompare(b,"en-GB",{numeric:true});
const unique = <T,>(items:readonly T[])=>[...new Set(items)];
const strings = (items:readonly string[])=>unique(items.filter(Boolean)).sort(byName);
const join = (items:readonly string[])=>items.join("; ");
const brokenChecks = new Map((linkChecks.broken as {url:string;status:number}[]).filter(x=>x.status===404||x.status===410).map(x=>[x.url,x.status]));
const knownReleased = new Map<string,typeof verifiedStaffReleases[number][]>();
for(const row of verifiedStaffReleases){
  const entries=knownReleased.get(row.route) ?? [];
  entries.push(row);
  knownReleased.set(row.route,entries);
}
// Exact original-board releases found in the board/qualification partner archives.
const legacyReleaseEvidence:Readonly<Record<string,readonly {year:number;code:string;source:string}[]>>={
  "/level-3/additional-maths/ocr":Array.from({length:11},(_,index)=>({
    year:2003+index,code:"6993/01",source:index===10
      ? "https://mei.org.uk/resource/ocr-fsmq-advanced-level-6993-01-additional-mathematics-2013/"
      : "https://mei.org.uk/resource/page/13/",
  })),
};
const sourceCheck = (url:string|undefined) => Boolean(url && brokenChecks.has(url));
const componentCode = (code:string) => code.toUpperCase().replace(/\s+/g,"").replace(/^(?:H645[/-])?(Y\d{3})(?:[/-]01)?$/,"$1");
const thresholdYear = (year:number) => Number.isInteger(year) && year >= 1900 && year <= 2100;

export function exactCoverageCourses():CoverageCourse[] {
  const rows = new Map<string,CoverageCourse>();
  for(const level of Object.keys(levelLabels) as Level[]){
    for(const subject of [...allSubjectsForLevel(level)].sort(byName)){
      if(subject===OTHER_SUBJECTS_LABEL)continue;
      const slug=slugify(subject);
      for(const board of [...examBoardsFor(level,subject)].sort((a,b)=>byName(a.name,b.name))){
        const path=`/${level}/${slug}/${board.code}`;
        rows.set(path,{level,subject,slug,board:board.code,boardName:board.name,path});
      }
    }
  }
  return [...rows.values()];
}

function dateField(label:string,pattern:RegExp){
  return unique(Array.from(label.matchAll(pattern),match=>match[1])).join("; ");
}
// Dates come from these exact publisher documents and their qualification pages.
const verifiedDateFields:Partial<Record<string,{specYear?:string;edition:string;firstTeaching:string;firstAssessment:string}>>={
  "https://www.ocr.org.uk/Images/457916-specification-from-2018-.pdf":{
    edition:"Version 2.0 (June 2026)",firstTeaching:"September 2018",firstAssessment:"2019",
  },
  "https://cdn.sanity.io/files/p28bar15/green/510eb7c76df13be23292df4392de95eb32b0d30f.pdf":{
    edition:"Version 1.0 (21 April 2016)",firstTeaching:"September 2016",firstAssessment:"May/June 2018",
  },
};
export function describeSpecification(doc:SpecDoc):SpecEntry {
  const related=/related|replacement|withdrawn|archive|legacy|specimen|assessment materials|teaching guide|official language and level list/i.test(doc.label);
  const direct=/\.pdf(?:[?#]|$)/i.test(doc.url);
  const tail=(doc.url.split(/[?#]/,1)[0].split("/").pop() ?? "").replace(/%20/g," ").replace(/[-_]+/g," ");
  const verified=verifiedDateFields[doc.url];
  const dateLabel=doc.label.replace(/\u00a0/g," ");
  const firstTeaching=dateField(dateLabel,/\b(?:first teaching(?: from)?|teaching from)\s+((?:[A-Za-z]+\s+)?(?:19|20)\d{2})\b/gi);
  const firstAssessment=dateField(dateLabel,/\b(?:first assessments?|first exams?|first examination(?:s)?)\s+((?:[A-Za-z]+(?:\/[A-Za-z]+)?\s+)?(?:19|20)\d{2})\b/gi);
  const specYear=dateField(dateLabel,/\b(?:specification|edition|guide)\s+(?:\(\s*)?(?:(?:for|from)\s+)?((?:19|20)\d{2})\b/gi)
    || dateField(tail,/\bspecification from\s+((?:19|20)\d{2})\b/gi)
    || dateField(dateLabel,/\b((?:19|20)\d{2})\s+(?:qualification specification|specification edition)\b/gi);
  const datedSource = {...doc,url:doc.url.replace(/%20/g," ")};
  const years=syllabusExamYears(datedSource);
  return {...doc,type:related ? "Related or supporting" : direct ? "Direct PDF" : "Source page",specYear:verified?.specYear??specYear,edition:verified?.edition??"",
    examYears: years ? years[0]===years[1] ? String(years[0]) : `${years[0]}–${years[1]}` : "",
    firstTeaching:verified?.firstTeaching??firstTeaching,firstAssessment:verified?.firstAssessment??firstAssessment};
}

function dateSummary(papers:readonly PastPaper[]):LinkSummary {
  const years=unique(papers.map(p=>p.year).filter(thresholdYear)).sort((a,b)=>a-b);
  return {papers:papers.length, years, range:years.length===0?"":years.length===1?String(years[0]):`${years[0]}–${years.at(-1)}`,
    sittings: unique(papers.map(archiveSittingKey)).sort((a,b)=>compareArchiveSittings(a,b,"oldest"))};
}

function exactPapers(papers:readonly PastPaper[]){
  const uniquePapers=new Map<string,PastPaper>();
  for(const paper of papers){
    const key=pastPaperKey(paper);
    const old=uniquePapers.get(key);
    uniquePapers.set(key,old?{...old,
      questionPaper:resourceLink(old.questionPaper)?old.questionPaper:paper.questionPaper,
      markScheme:resourceLink(old.markScheme)?old.markScheme:paper.markScheme,
      examinerReport:resourceLink(old.examinerReport)?old.examinerReport:paper.examinerReport,
      extras:[...new Map([...(old.extras??[]),...(paper.extras??[])].map(x=>[x.url,x])).values()],
      documentAvailability:{...paper.documentAvailability,...old.documentAvailability}
    }:paper);
  }
  return [...uniquePapers.values()];
}
const documentNames = {questionPaper:"Question paper",markScheme:"Mark scheme",examinerReport:"Examiner report"} as const;
export function describePapers(course:CoverageCourse,archive:SubjectPastPapers|undefined):PastPapersCoverage {
  const papers=exactPapers(archive?.papers ?? []);
  const question=papers.filter(p=>resourceLink(p.questionPaper));
  const limited=(p:PastPaper)=>Boolean(p.assessmentType);
  // A reverse chronology with gaps is still a span, not proof of all years.
  const real=question.filter(p=>!p.modified && !limited(p) && isExamSitting(archiveSittingKey(p)));
  const current=dateSummary(real.filter(p=>!p.legacy));
  const legacy=dateSummary(real.filter(p=>p.legacy));
  const countKind=(kind:string)=>question.filter(p=>!p.modified && archiveYearKey(p)===kind).length;
  const collections=(archive?.collections??[]).filter(r=>resourceLink(r.url));
  const bundles=(pattern:RegExp)=>collections.filter(r=>pattern.test(r.label)).length;
  const confirmed:Evidence[]=[];
  const broken:Evidence[]=[];
  const furtherCheck:Evidence[]=[];
  let unreleased=0,notApplicable=0;
  for(const paper of papers){
    const description=[archiveSittingKey(paper),paper.code || paper.title].join(" · ");
    for(const [key,label] of Object.entries(documentNames) as [keyof typeof documentNames,string][]){
      if(sourceCheck(paper[key]))broken.push({label:`${description}: ${label}`,source:paper[key]});
    }
    for(const extra of paper.extras??[])if(sourceCheck(extra.url))broken.push({label:`${description}: ${extra.label}`,source:extra.url});
    // Normalize invalid link strings so they do not mask the recorded status.
    const linkFields=Object.fromEntries(Object.keys(documentNames).map(field=>{
      const key=field as keyof typeof documentNames;
      return [key,resourceLink(paper[key])?paper[key]:undefined];
    }));
    for(const status of archiveDocumentStatuses({...paper,...linkFields},false)){
      const label=`${description}: ${documentNames[status.document]}`;
      if(status.state==="missing")confirmed.push({label,source:status.source});
      else if(status.state==="not-released")unreleased++;
      else if(status.state==="not-applicable")notApplicable++;
      else {
        // A linked question, scheme or report establishes a real record;
        // a missing companion link does not prove the board released it.
        if((resourceLink(paper.questionPaper)||resourceLink(paper.markScheme)||resourceLink(paper.examinerReport)))furtherCheck.push({label});
      }
    }
  }
  for(const source of [archive?.source,archive?.legacySource,...collections])
    if(source && sourceCheck(source.url))broken.push({label:source.label,source:source.url});
  const currentComponents=new Map<string,PastPaper[]>();
  for(const p of papers){
    if(p.legacy||p.modified||limited(p)||!p.code||!isExamSitting(archiveSittingKey(p)))continue;
    if(/\b(?:answer book(?:let)?|insert|erratum|correction|formulae? booklet)\b/i.test(p.title))continue;
    const key=archiveSittingKey(p)+"|"+componentCode(p.code);
    const values=currentComponents.get(key)??[];
    values.push(p);currentComponents.set(key,values);
  }
  for(const release of knownReleased.get(course.path)??[]){
    const matches=currentComponents.get(release.session+"|"+componentCode(release.code))??[];
    if(!matches.some(p=>resourceLink(p.questionPaper))){
      confirmed.push({label:`${release.session} · ${release.code}: released question paper not listed`,source:release.source});
    }
  }
  for(const release of legacyReleaseEvidence[course.path]??[]){
    const matches=papers.filter(p=>p.legacy&&!p.modified&&!limited(p)&&p.year===release.year&&isExamSitting(archiveSittingKey(p))&&Boolean(p.code)&&componentCode(p.code??"")===componentCode(release.code));
    const absent=[!matches.some(p=>resourceLink(p.questionPaper)) ? "question paper" : "",!matches.some(p=>resourceLink(p.markScheme)) ? "mark scheme" : ""].filter(Boolean);
    if(absent.length)confirmed.push({label:`${release.year} · ${release.code}: released legacy ${absent.join(" and ")} not listed`,source:release.source});
  }
  const specs=getQualificationNote(course.level,course.slug,course.board);
  const source=archive?.source?.url;
  return {
    status:confirmed.length||broken.length ? missing : (!question.length||furtherCheck.length) ? checking : listed,
    current,legacy,specimen:countKind("specimen"),sample:countKind("sample"),practice:countKind("practice"),
    specimenBundles:bundles(/\bspecimen\b/i),sampleBundles:bundles(/\bsample\b/i),practiceBundles:bundles(/\bpractice\b/i),
    modified:question.filter(p=>p.modified).length, limited:question.filter(limited).length,
    attachmentsOnly:papers.filter(p=>!resourceLink(p.questionPaper)&&(resourceLink(p.markScheme)||resourceLink(p.examinerReport)||(p.extras??[]).some(e=>resourceLink(e.url)))).length,
    collections:collections.length,schemes:papers.filter(p=>resourceLink(p.markScheme)).length,reports:papers.filter(p=>resourceLink(p.examinerReport)).length,
    extras:unique(papers.flatMap(p=>(p.extras??[]).filter(r=>resourceLink(r.url)).map(r=>r.url))).length,
    records:papers.length,components:strings(real.map(p=>p.group)),variants:strings([...(archive?.variants??[]),...real.map(p=>p.variant??"")]),
    source:resourceLink(source)?source:undefined,legacySource:resourceLink(archive?.legacySource?.url)?archive?.legacySource?.url:undefined,
    archiveNote:[specs?.text,archive?.archiveNote].filter(Boolean).join(" ")||undefined,
    confirmed,broken,furtherCheck,unreleased,notApplicable,
  };
}

function coverageForSpecifications(course:CoverageCourse):SpecificationCoverage {
  const {level,slug,board}=course;
  const exact = getSpecificationDocs(level,slug,board).filter(doc=>resourceLink(doc.url));
  const related = level==="as-level" ? getSpecificationDocs("a-level",slug,board).filter(doc=>resourceLink(doc.url)) : [];
  const exactUrls=new Set(exact.map(doc=>doc.url));
  const entries=[...exact.map(describeSpecification),...related.filter(doc=>!exactUrls.has(doc.url)).map(doc=>describeSpecification({...doc,label:`Related A Level: ${doc.label}`}))];
  const linkedDirect=entries.filter(e=>e.type==="Direct PDF");
  const sourcePages=entries.filter(e=>e.type==="Source page");
  const broken=entries.filter(e=>sourceCheck(e.url)).map(e=>({label:e.label,source:e.url}));
  const usable=entries.filter(e=>e.type!=="Related or supporting");
  return {
    status:broken.length||!entries.length ? missing : !linkedDirect.length ? checking : listed,
    entries,direct:linkedDirect.length,sourcePages:sourcePages.length,primary:linkedDirect[0]??sourcePages[0]??entries[0],
    firstTeaching:strings(usable.map(e=>e.firstTeaching)),firstAssessment:strings(usable.map(e=>e.firstAssessment)),examYears:strings(usable.map(e=>e.examYears)),specYears:strings(usable.map(e=>e.specYear)),editions:strings(usable.map(e=>e.edition)),
    codes:strings((getCourseOverview(level,slug,board)??[]).map(v=>v.code)),
    broken,
  };
}

function describeOtherResources(course:CoverageCourse):OtherCoverage {
  const {level,slug,board,path}=course;
  const overview=getCourseOverview(level,slug,board)??[];
  const grade=getGradeBoundarySeries(level,slug,board);
  const numeric=grade?.sittings.filter(s=>"marks" in s&&s.marks.some(mark=>mark!==null)) ?? [];
  const numericCount=unique(numeric.map(s=>s.sitting)).length;
  const notice=getGradeBoundaryNotice(level,slug,board);
  const indexed=hasIndexedQuestions(level,slug,board);
  const refs=indexed ? getIndexedQuestionRefs(level,slug,board) : [...getQuestionBankPilot(level,slug,board),...getRolloutQuestionRefs(level,slug,board)];
  const full=getPublishedFsmqCourse(path.slice(1));
  const lessonCount=full ? flattenCourseLessons(full).length : 0;
  const hasRecordings=full && flattenCourseLessons(full).some(({lesson})=>!!lesson.videoUrl);
  return {
    status:!overview.length?missing:(!numericCount&&!notice)?checking:listed,
    overview:overview.length?`${overview.length} ${overview.length===1?"overview":"overview variants"}`:"No catalogue overview",
    boundaries:numericCount?`${numericCount} sitting${numericCount===1?"":"s"} with numeric boundaries`:notice ? "Official guidance or availability notice" : "No catalogue grade boundaries",
    boundariesLink:numericCount&&grade?.summaryPdf ? grade.summaryPdf : notice?.action.href,
    questionBank:refs.length?`${refs.length} ${indexed?"indexed question parts":"question references"}`:"Topics only",
    frequency:refs.some(q=>q.codes.length>0&&q.sitting)?"Tagged question parts available":"No tagged parts in catalogue",
    practice:path===`/${fsmqFullCourseKey}`?`${fsmqPracticeMetadata.length} packs, with worked solutions`:"Topics only",
    fullCourse:lessonCount?`${lessonCount} lesson outlines${hasRecordings?"":"; no recordings"}`:"Syllabus outline",
    revisionNotes:"Syllabus outline; published files not audited",checklist:"Syllabus checklist",flashcards:"Topic outline",mindMaps:"Topic outline",blurt:"Topic recall tool",
    mastery:"No preset content; staff publications not audited",mocks:"No preset mocks",modelAnswers:"No preset worked-paper archive",
  };
}

export function buildCoverageCatalogue():CoverageRow[] {
  return exactCoverageCourses().map(course=>({
    course,
    specifications:coverageForSpecifications(course),
    pastPapers:describePapers(course,getExactPastPapers(course.level,course.slug,course.board)),
    otherResources:describeOtherResources(course),
  }));
}

let catalogueCache:readonly CoverageRow[]|undefined;
export function getCoverageCatalogue(){
  return catalogueCache??=buildCoverageCatalogue();
}

export const coverageResourceFilters = {
  boundaries:"Grade Boundaries",
  questionBank:"Question Bank",
  frequency:"Topic Frequency",
  practice:"Topic Practice",
  fullCourse:"Full Course",
  revisionNotes:"Revision Notes",
} as const;
export type CoverageResourceFilter = keyof typeof coverageResourceFilters;
export function coverageResourceFilter(raw:string):CoverageResourceFilter|""{
  return Object.hasOwn(coverageResourceFilters,raw) ? raw as CoverageResourceFilter : "";
}
export function courseCoverageStatus(row:CoverageRow,tab:CoverageTab,resource:CoverageResourceFilter|""=""):CoverageStatus {
  if(tab==="past-papers")return row.pastPapers.status;
  if(tab==="specifications")return row.specifications.status;
  if(!resource)return row.otherResources.status;
  const value=row.otherResources[resource];
  // No database-backed publication status is inferred from a catalogue template.
  if(resource==="revisionNotes" || (resource==="fullCourse"&&value==="Syllabus outline"))return checking;
  if(resource==="boundaries"&&value==="No catalogue grade boundaries")return checking;
  if((resource==="questionBank"||resource==="practice")&&value==="Topics only")return missing;
  if(resource==="frequency"&&value==="No tagged parts in catalogue")return checking;
  return listed;
}

export function filterCoverageCatalogue(rows:readonly CoverageRow[],filters:{level?:string;status?:string;query?:string;tab?:CoverageTab;resource?:CoverageResourceFilter|""}){
  const level=filters.level&&Object.hasOwn(levelLabels,filters.level)?filters.level:"";
  const tab=coverageTabs.find(t=>t.id===filters.tab)??coverageTabs[0];
  const status=coverageStatuses.find(s=>s===filters.status);
  const words=(filters.query??"").trim().slice(0,80).toLowerCase().split(/\s+/).filter(Boolean);
  return rows.filter(row=>{
    if(level&&row.course.level!==level || status&&courseCoverageStatus(row,tab.id,filters.resource)!==status)return false;
    const haystack=[row.course.subject,row.course.boardName,row.course.path,...row.specifications.codes].join(" ").toLowerCase();
    return words.every(word=>haystack.includes(word));
  });
}

const canonical = (path:string|undefined) => !path ? "" : path.startsWith("/") ? home+path : path;
const fixedColumns = (row:CoverageRow,status:CoverageStatus) => ({
  Level:levelLabels[row.course.level], Subject:row.course.subject, Board:row.course.boardName, Status:status, "Course URL":home+row.course.path,
});
const issueList = (items:readonly Evidence[]) => items.length ? items.map(x=>x.label).join("; ") : "";
/** Exactly one row per course on every sheet. No remote crawling or auth in export. */
export function catalogueSheets(rows:readonly CoverageRow[], date=new Date().toISOString().slice(0,10)){
  return {
    date, courseCount:rows.length, scope:coverageScope, linkChecks:healthScope,
    pastPapers:rows.map(row=>{
      const p=row.pastPapers;
      return {
        ...fixedColumns(row,p.status), "Current years":p.current.range, "Current sittings":p.current.sittings.length, "Current papers":p.current.papers,
        "Legacy years":p.legacy.range, "Legacy sittings":p.legacy.sittings.length, "Legacy papers":p.legacy.papers,
        "Legacy completeness":"Not verified",
        "Specimen papers":p.specimen, "Specimen bundles":p.specimenBundles, "Sample papers":p.sample, "Sample bundles":p.sampleBundles,
        "Practice papers":p.practice, "Practice bundles":p.practiceBundles, "Modified papers":p.modified, "Released sections / tasks":p.limited,
        "Mark schemes":p.schemes, "Examiner reports":p.reports, "Extra files":p.extras, "Collections":p.collections,
        "Supporting-only rows":p.attachmentsOnly, "Known missing":p.confirmed.length+p.broken.length, "Links to verify":p.furtherCheck.length,
        "Not publicly released":p.unreleased, "Known issues":issueList([...p.confirmed,...p.broken]), "Known issues evidence":join(strings([...p.confirmed,...p.broken].map(x=>canonical(x.source)))), "Archive note":p.archiveNote??"",
        "Catalogue components":join(p.components), "Variants / tiers":join(p.variants), "Current years listed":p.current.years.join(", "),
        "Legacy years listed":p.legacy.years.join(", "), "Archive URL":home+row.course.path+"/past-papers", "Official source":canonical(p.source), "Legacy source":canonical(p.legacySource),
      } satisfies CoverageSheetRow;
    }),
    specifications:rows.map(row=>{
      const s=row.specifications;
      return {
        ...fixedColumns(row,s.status), "Specification codes":join(s.codes), "Specification year stated":join(s.specYears),
        "Linked document edition stated":join(s.editions), "Syllabus exam years stated":join(s.examYears), "First teaching stated":join(s.firstTeaching), "First assessment stated":join(s.firstAssessment),
        "Direct specification PDFs":s.direct, "Official source pages":s.sourcePages, "Total linked documents":s.entries.length,
        "Primary document":s.primary?.label??"", "Primary source":canonical(s.primary?.url),
        "All document labels":s.entries.map(e=>e.label).join("; "), "Known issues":issueList(s.broken),
      } satisfies CoverageSheetRow;
    }),
    otherResources:rows.map(row=>{
      const x=row.otherResources;
      return {
        ...fixedColumns(row,x.status), "Course Overview":x.overview, "Grade Boundaries":x.boundaries, "Grade boundaries source":canonical(x.boundariesLink),
        "Question Bank":x.questionBank, "Topic Frequency":x.frequency, "Topic Practice":x.practice, "Full Course":x.fullCourse,
        "Revision Notes":x.revisionNotes, "Learning Checklist":x.checklist, Flashcards:x.flashcards, "Mind Maps":x.mindMaps, "Blurt Mode":x.blurt,
        "Subject Mastery":x.mastery,"Mock Papers":x.mocks,"Solved Papers":x.modelAnswers,
      } satisfies CoverageSheetRow;
    }),
  };
}

/** Escape text that spreadsheets would interpret as a formula, including from a publisher label. */
export function coverageCsv(rows:readonly CoverageSheetRow[], columns=Object.keys(rows[0]??{})){
  const cell=(value:string|number|undefined)=>{
    const raw=String(value??"");
    const safe=typeof value==="string"&&/^[\t\r\n ]*[=+@-]/.test(raw)?"'"+raw:raw;
    return '"'+safe.replaceAll('"','""')+'"';
  };
  return [columns.map(cell).join(","),...rows.map(row=>columns.map(key=>cell(row[key])).join(","))].join("\r\n")+"\r\n";
}
