import { DocumentLink } from "@/components/shared/DocumentLink";
import Link from "next/link";
import {
  coverageScope, coverageStatuses, coverageTabs, filterCoverageCatalogue, healthScope,
  courseCoverageStatus, coverageResourceFilter, coverageResourceFilters,
  type CoverageRow, type CoverageStatus, type CoverageTab,
} from "@/lib/courseCoverageCatalogue";
import { levelLabels } from "@/lib/subjects";

const path="/staff/resource-coverage/catalogue";
const filterClass="min-h-11 w-full min-w-0 rounded-xl border border-[var(--surface-border)] bg-primary px-3 text-base";
const panel="min-w-0 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-4 sm:p-5";
const linkClass="inline-flex min-h-10 items-center font-semibold text-accent underline underline-offset-4";
const pageSize=20;
const showValue=(value:string|number|undefined,fallback="Not stated")=>value===undefined||value===""?fallback:value;

function Stat({name,children}:{name:string;children:React.ReactNode}){
  return <div className="min-w-0"><dt className="text-xs font-semibold text-secondary">{name}</dt><dd className="mt-1 break-words text-sm text-foreground">{children}</dd></div>;
}

function PapersDetails({row}:{row:CoverageRow}){
  const p=row.pastPapers;
  const confirmed=[...p.confirmed,...p.broken];
  return <>
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      <Stat name="Current papers">{p.current.range ? `${p.current.range} · ${p.current.papers} papers · ${p.current.sittings.length} sittings`:"No standard papers listed"}</Stat>
      <Stat name="Legacy papers">{p.legacy.range ? `${p.legacy.range} · ${p.legacy.papers} papers · ${p.legacy.sittings.length} sittings`:"None listed"}<span className="block text-xs text-secondary">Completeness not verified</span></Stat>
      <Stat name="Specimens, samples and practice">{p.specimen} specimen · {p.sample} sample · {p.practice} practice{p.collections>0&&<span className="block text-xs text-secondary">{p.specimenBundles} specimen, {p.sampleBundles} sample and {p.practiceBundles} practice bundles linked</span>}</Stat>
      <Stat name="Companion files">{p.schemes} mark schemes · {p.reports} examiner reports · {p.extras} separate extras</Stat>
      <Stat name="Other materials">{p.modified} modified · {p.limited} released sections or tasks · {p.attachmentsOnly} supporting-only records</Stat>
      <Stat name="Gaps">{confirmed.length} confirmed on site · {p.furtherCheck.length} links to verify{p.unreleased>0&&<span className="block text-xs text-secondary">{p.unreleased} not publicly released when checked</span>}</Stat>
    </dl>
    {p.archiveNote&&<p className="mt-3 text-sm text-secondary">{p.archiveNote}</p>}
    <details className="mt-2 text-sm">
      <summary className="min-h-11 cursor-pointer py-2.5 font-semibold">Sittings, components and gaps</summary>
      <dl className="grid gap-2 text-sm sm:grid-cols-2">
        <Stat name="Current sittings listed">{showValue(p.current.sittings.join(" · "),"No listed sittings")}</Stat>
        <Stat name="Legacy sittings listed">{showValue(p.legacy.sittings.join(" · "),"No listed sittings")}</Stat>
        <Stat name="Components with papers">{showValue(p.components.join(" · "),"None listed")}</Stat>
        <Stat name="Variants / tiers listed">{showValue(p.variants.join(" · "),"No labelled variants")}</Stat>
      </dl>
      {confirmed.length>0&&<div className="mt-3">
        <p className="font-semibold">Confirmed gaps on ElevateU</p>
        <ul className="mt-1 list-disc space-y-1 pl-5 text-secondary">{confirmed.map((item,i)=>
          <li key={i}>{item.label}{item.source&&<> · <DocumentLink className="text-accent underline" href={item.source}>Evidence</DocumentLink></>}</li>)}</ul>
      </div>}
      {p.furtherCheck.length>0&&<details className="mt-3">
        <summary className="min-h-11 cursor-pointer py-2 font-semibold">Links to verify ({p.furtherCheck.length})</summary>
        <p className="text-secondary">These companion links are not in the catalogue. It is not known whether the board released them.</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-secondary">{p.furtherCheck.map((item,i)=><li key={i}>{item.label}</li>)}</ul>
      </details>}
    </details>
    <div className="mt-2 flex flex-wrap gap-x-4">
      <Link href={row.course.path+"/past-papers"} className={linkClass}>Open Past Papers</Link>
      {p.source&&<DocumentLink className={linkClass} href={p.source}>Official assessment source</DocumentLink>}
      {p.legacySource&&<DocumentLink className={linkClass} href={p.legacySource}>Legacy source</DocumentLink>}
    </div>
  </>;
}

function SpecificationDetails({row}:{row:CoverageRow}){
  const s=row.specifications;
  return <>
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      <Stat name="Specification codes">{showValue(s.codes.join(" · "))}</Stat>
      <Stat name="Documents and sources">{s.direct} direct spec PDFs · {s.sourcePages} source pages{(s.entries.length-s.direct-s.sourcePages)>0&&<span className="block text-xs text-secondary">{s.entries.length-s.direct-s.sourcePages} related or supporting</span>}</Stat>
      <Stat name="Specification year stated">{showValue(s.specYears.join(" · "))}</Stat>
      <Stat name="Linked document edition stated">{showValue(s.editions.join(" · "))}</Stat>
      <Stat name="Syllabus exam years stated">{showValue(s.examYears.join(" · "))}</Stat>
      <Stat name="First teaching stated">{showValue(s.firstTeaching.join(" · "))}</Stat>
      <Stat name="First assessment stated">{showValue(s.firstAssessment.join(" · "))}</Stat>
    </dl>
    {s.entries.length>0&&<details className="mt-2 text-sm">
      <summary className="min-h-11 cursor-pointer py-2.5 font-semibold">View {s.entries.length} linked documents and sources</summary>
      <ul className="space-y-2">
        {s.entries.map(doc=><li key={doc.url} className="rounded-lg border border-[var(--surface-border)] px-3 text-secondary">
          <DocumentLink className={linkClass+" break-words"} href={doc.url}>{doc.label}</DocumentLink>
          <p className="pb-2 text-xs">{[
            doc.type,doc.specYear&&`Spec year: ${doc.specYear}`,doc.edition&&`Edition: ${doc.edition}`,doc.examYears&&`Exam years: ${doc.examYears}`,
            doc.firstTeaching&&`Teaching: ${doc.firstTeaching}`,doc.firstAssessment&&`Assessment: ${doc.firstAssessment}`,
            s.broken.some(b=>b.source===doc.url)&&"Confirmed broken link",
          ].filter(Boolean).join(" · ")}</p>
        </li>)}
      </ul>
    </details>}
    <div className="mt-1 flex flex-wrap gap-x-4"><Link href={row.course.path} className={linkClass}>Open course and specifications</Link>
      {s.primary&&<DocumentLink href={s.primary.url} className={linkClass}>Open primary source</DocumentLink>}
    </div>
  </>;
}

function OtherDetails({row}:{row:CoverageRow}){
  const x=row.otherResources;
  const fields=[
    ["Course Overview",x.overview,""], ["Grade Boundaries",x.boundaries,"grade-boundaries"], ["Question Bank",x.questionBank,"question-bank"],
    ["Topic Frequency",x.frequency,"topic-frequency"], ["Topic Practice",x.practice,"topic-practice"], ["Full Course",x.fullCourse,"full-course"],
    ["Revision Notes",x.revisionNotes,"revision-notes"], ["Learning Checklist",x.checklist,"learning-checklist"], ["Flashcards",x.flashcards,"flashcards"],
    ["Mind Maps",x.mindMaps,"mindmaps"], ["Blurt Mode",x.blurt,"blurt-mode"], ["Subject Mastery",x.mastery,"subject-mastery"],
    ["Mock Papers",x.mocks,"mock-papers"], ["Solved Papers",x.modelAnswers,"solved-papers-model-answers"],
  ];
  return <>
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">{fields.slice(0,6).map(([name,text,sub])=>
      <Stat key={name} name={name}><Link href={row.course.path+(sub?"/"+sub:"")} className="underline decoration-[var(--surface-border)] underline-offset-4 hover:text-accent">{text}</Link></Stat>)}</dl>
    <details className="mt-2 text-sm">
      <summary className="min-h-11 cursor-pointer py-2.5 font-semibold">See all subject resources</summary>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">{fields.slice(6).map(([name,text,sub])=>
        <Stat key={name} name={name}><Link href={row.course.path+"/"+sub} className="underline decoration-[var(--surface-border)] underline-offset-4 hover:text-accent">{text}</Link></Stat>)}</dl>
    </details>
  </>;
}

export function CoverageCatalogueView({rows,params}:{rows:readonly CoverageRow[];params:Record<string,string|string[]|undefined>}){
  const scalar=(key:string)=>typeof params[key]==="string"?params[key]:"";
  const tab=coverageTabs.find(t=>t.id===scalar("tab"))??coverageTabs[0];
  const filter=Object.hasOwn(levelLabels,scalar("level"))?scalar("level"):"";
  const selectedStatus=coverageStatuses.find(s=>s===scalar("status"))??"";
  const q=scalar("q").trim().slice(0,80);
  const resource=tab.id==="other-resources"?coverageResourceFilter(scalar("resource")):"";
  const matches=filterCoverageCatalogue(rows,{level:filter,status:selectedStatus,query:q,tab:tab.id,resource});
  const maxPage=Math.max(1,Math.ceil(matches.length/pageSize));
  const selectedPage=/^\d{1,4}$/.test(scalar("page")) ? Number(scalar("page")) : 1;
  const currentPage=Math.max(1,Math.min(selectedPage,maxPage));
  const start=(currentPage-1)*pageSize;
  const href=({tabId=tab.id,level=filter,status=selectedStatus,pageNumber=1}:{tabId?:CoverageTab;level?:string;status?:CoverageStatus|"";pageNumber?:number})=>{
    const query=new URLSearchParams({tab:tabId});
    if(level)query.set("level",level);
    if(status)query.set("status",status);
    if(q)query.set("q",q);
    if(tabId==="other-resources"&&resource)query.set("resource",resource);
    if(pageNumber!==1)query.set("page",String(pageNumber));
    return path+"?"+query.toString();
  };
  const exportHref=href({}).replace(path,path+"/export");
  return <div className="min-w-0 max-w-6xl space-y-5">
    <header>
      <p className="text-xs font-semibold uppercase tracking-wider text-brain">Admin View</p>
      <h1 className="mt-1 text-3xl font-extrabold">Resource coverage catalogue</h1>
      <p className="mt-2 max-w-3xl text-sm text-secondary">See what each of {rows.length.toLocaleString("en-GB")} courses includes, and separate verified gaps from links still to check.</p>
      <Link href="/staff/resource-coverage" className={linkClass+" text-sm"}>Fix first queue and recent reports</Link>
    </header>
    <nav aria-label="Resource categories" className="flex flex-wrap gap-2">
      {coverageTabs.map(t=><Link key={t.id} href={href({tabId:t.id,status:""})} aria-current={t.id===tab.id?"page":undefined}
        className={`inline-flex min-h-11 items-center rounded-xl border px-3 text-sm font-semibold ${t.id===tab.id?"border-accent bg-accent/15 text-accent":"border-[var(--surface-border)] hover:border-accent"}`}>{t.label}</Link>)}
    </nav>
    <form action={path} className={panel+" grid items-end gap-3 sm:grid-cols-2 xl:grid-cols-4"}>
      <input name="tab" type="hidden" value={tab.id}/>
      <label className="min-w-0 text-sm font-semibold">Course or code
        <input name="q" type="search" placeholder="e.g. Biology, AQA, H645" defaultValue={q} maxLength={80} className={filterClass+" mt-1"}/>
      </label>
      <label className="min-w-0 text-sm font-semibold">Qualification
        <select name="level" defaultValue={filter} className={filterClass+" mt-1"}>
          <option value="">All levels</option>
          {Object.entries(levelLabels).map(([id,label])=><option key={id} value={id}>{label}</option>)}
        </select>
      </label>
      {tab.id==="other-resources"&&<label className="min-w-0 text-sm font-semibold">Resource
        <select name="resource" defaultValue={resource} className={filterClass+" mt-1"}>
          <option value="">All resources</option>
          {Object.entries(coverageResourceFilters).map(([key,label])=><option key={key} value={key}>{label}</option>)}
        </select>
      </label>}
      <label className="min-w-0 text-sm font-semibold">Status
        <select name="status" defaultValue={selectedStatus} className={filterClass+" mt-1"}>
          <option value="">All statuses</option>{coverageStatuses.map(s=><option key={s}>{s}</option>)}
        </select>
      </label>
      <button className="min-h-11 rounded-xl border border-accent px-4 text-sm font-semibold hover:bg-accent/15">Apply filters</button>
    </form>
    <details className={panel+" text-sm text-secondary"}>
      <summary className="cursor-pointer text-sm font-semibold text-foreground">What the statuses mean</summary>
      <p className="mt-2">{coverageScope}</p>
      <ul className="mt-2 list-disc space-y-1 pl-5">
        <li><strong>Listed:</strong> a resource is present. This is not a guarantee of completeness.</li>
        <li><strong>Needs verification:</strong> the catalogue lacks a direct link or a companion file, or has no linked papers; the publication situation is uncertain.</li>
        <li><strong>Missing on ElevateU:</strong> a specific gap is confirmed, or the selected catalogue-only resource has no published content. An outline isn’t counted as content.</li>
      </ul>
      <p className="mt-2">Paper ranges count linked standard question papers only. They do not imply every year or component is covered. Samples, modified papers and released sections are counted separately. The A Level row counts A Level publications only, even where the learner page also displays AS papers.</p>
      <p className="mt-2">{healthScope}</p>
    </details>
    <div className="flex flex-wrap items-center justify-between gap-x-4">
    <p className="text-sm text-secondary">{matches.length ? `Showing ${start+1}–${Math.min(start+pageSize,matches.length)} of ${matches.length.toLocaleString("en-GB")} courses`:"No courses match these filters"}</p>
      <a href={exportHref} className={linkClass+" text-sm"} download>Download filtered CSV</a>
    </div>
    <ul className="space-y-3">{matches.slice(start,start+pageSize).map(row=>
      <li key={row.course.path} className={panel}>
        <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-accent">{levelLabels[row.course.level]} · {row.course.boardName}</p>
            <h2 className="break-words text-lg font-bold">{row.course.subject}</h2>
          </div>
          <span className="rounded-full border border-[var(--surface-border)] px-2.5 py-1 text-xs font-semibold text-secondary">{courseCoverageStatus(row,tab.id,resource)}</span>
        </div>
        {resource&&<p className="mb-3 text-sm text-secondary"><strong>{coverageResourceFilters[resource]}:</strong> {row.otherResources[resource]}</p>}
        {tab.id==="past-papers"?<PapersDetails row={row}/>:tab.id==="specifications"?<SpecificationDetails row={row}/>:<OtherDetails row={row}/>}
      </li>)}</ul>
    {maxPage>1&&<nav aria-label="Catalogue pages" className="flex flex-wrap items-center gap-4">
      {currentPage>1&&<Link href={href({pageNumber:currentPage-1})} className={linkClass}>Previous</Link>}
      <span className="text-sm text-secondary">Page {currentPage} of {maxPage}</span>
      {currentPage<maxPage&&<Link href={href({pageNumber:currentPage+1})} className={linkClass}>Next</Link>}
    </nav>}
  </div>;
}

