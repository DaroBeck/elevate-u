import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import { requireStaffResourceAdmin } from "@/lib/staffAdminMode.server";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import { coursePath, parseReport, reportStates, validPaperDocument } from "@/lib/resourceInbox";
import { repairQuestionHref } from "@/lib/staffRepairQueue";
import { findContentType } from "@/lib/subjectContent";
import { archivedPaperForReport, getResourceReport, inboxPath, isReportId, resourceReportName, validatedRoute } from "../store";
import { loadResourceHistory } from "../history";
import { RepairForm, Triage } from "../ReportControls";

export const metadata:Metadata={title:"Review resource report | ElevateU Staff",robots:{index:false,follow:false}};
const card="min-w-0 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-4 sm:p-5";
const linkStyle="inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-accent underline";
const editors:Record<string,string>={
  "past-papers":"past-papers", "grade-boundaries":"grade-boundaries", overview:"content-overview", "revision-notes":"revision-notes",
  "full-course":"course", "subject-mastery":"subject-mastery", "topic-practice":"topical-questions",
};
export default async function ResourceReportDetail({params}:{params:Promise<{id:string}>}){
  await requireStaffResourceAdmin(true);
  const {id}=await params;
  if(!isReportId(id))notFound();
  if(!isDatabaseConfigured)return <p role="status">The report database isn’t configured.</p>;
  let readOnly=false;
  let row;
  try {row=await getResourceReport(id);}
  catch {
    readOnly=true;
    try {
      const raw=await prisma.suggestion.findFirst({where:{id,name:resourceReportName},select:{id:true,message:true,createdAt:true}});
      row=raw&&{...raw,resourceTriage:null};
    } catch {return <p role="status">Can’t reach the report database. Try again later.</p>;}
  }
  if(!row)notFound();
  const report=parseReport(row.message);
  const route=validatedRoute(report);
  const resourcePage=route&&coursePath(route)+(route.section&&findContentType(route.section)?"/"+route.section:"");
  const publicPage=resourcePage&&route?.section==="question-bank"&&report.questionId ? repairQuestionHref(resourcePage,report.questionId)??resourcePage : resourcePage;
  const section=route?.section ?? (report.section==="Specification / syllabus"?"specification":report.section==="Course overview"?"overview":undefined);
  const editor=route&&section&&Object.hasOwn(editors,section)?"/staff/"+editors[section]+"?"+
    new URLSearchParams({level:route.level,subject:route.subject,board:route.board}):undefined;
  const match=await archivedPaperForReport(report);
  const lockedDocument=report.document&&validPaperDocument(report.document)?report.document:undefined;
  let docs: {field:string;label:string;url?:string;override:boolean}[]|undefined;
  if(match&&!readOnly){
    try {
      const overrides=await prisma.paperLinkOverride.findMany({where:match.key,select:{field:true,url:true,originalUrl:true}});
      docs=match.documents.filter(doc=>!lockedDocument||doc.field===lockedDocument).map(doc=>{
        const override=overrides.find(row=>row.field===doc.field&&row.originalUrl===(doc.url??null));
        return {...doc,url:override?.url??doc.url,override:Boolean(override)};
      });
    } catch {readOnly=true;}
  }
  const history=match&&!readOnly?await loadResourceHistory(match.key).catch(()=>undefined):undefined;
  const status=row.resourceTriage?.status??"open";
  return <div className="grid gap-4">
    <Link href={inboxPath} className={linkStyle+" justify-self-start"}><ArrowLeft size={16} aria-hidden="true"/> Back to resource inbox</Link>
    <header>
      <p className="text-xs font-semibold uppercase tracking-wider text-brain">{report.kind||"Resource report"} · {reportStates.find(([value])=>value===status)?.[1]??"Open"}</p>
      <h1 className="mt-1 break-words text-2xl font-extrabold">{report.course||"Resource report"}</h1>
      <p className="mt-1 text-sm text-secondary">{report.section} · Reported {row.createdAt.toLocaleDateString("en-GB",{dateStyle:"medium",timeZone:"Europe/London"})}</p>
    </header>
    <div className="grid gap-4 md:grid-cols-2">
      <section className={card}>
        <h2 className="font-bold">What was reported</h2>
        {report.item&&<p className="mt-2 break-words text-sm"><strong>Document or sitting:</strong> {report.item}</p>}
        <p className="my-3 whitespace-pre-wrap break-words text-sm text-secondary">{report.details||"No extra details."}</p>
        <div className="flex flex-wrap gap-x-4">
          {(match?.filteredPage||publicPage)&&<Link className={linkStyle} href={match?.filteredPage||publicPage!}>{match?.filteredPage?"Open exact sitting in archive":"Open affected page"} <ArrowUpRight size={14} aria-hidden="true"/></Link>}
          {editor&&<Link className={linkStyle} href={editor}>Open staff editor <ArrowUpRight size={14} aria-hidden="true"/></Link>}
        </div>
      </section>
      <section className={card}>
        <h2 className="mb-3 font-bold">Triage</h2>
        {readOnly?<p className="text-sm text-secondary">Report history is available. Status changes and publishing need the inbox database tables.</p>
          :<Triage key={row.resourceTriage?.updatedAt.toISOString()??"initial"} id={id} status={status} note={row.resourceTriage?.note??""}/>}
      </section>
      {!readOnly&&<section id="repair-file" className={card+" scroll-mt-32 md:col-span-2"}>
        <h2 className="font-bold">Fix a paper link</h2>
        {docs?.length&&match?<>
          <p className="my-2 text-sm text-secondary">Matched to {match.paper.session} · {match.paper.title}. Publishing changes just this document on the public archive and resolves this report.</p>
          <RepairForm id={id} docs={docs} initialField={lockedDocument} history={history?.map(event=>({...event,createdAt:event.createdAt.toISOString()}))}/>
        </>:<p className="mt-2 text-sm text-secondary">{section==="past-papers"?"This report doesn’t identify a single paper. Use the course’s staff editor or ask the student to report the exact row and file.":"This isn’t a paper-link report. Use the affected page or the relevant staff editor to check it, then update its status here."}</p>}
      </section>}
    </div>
  </div>;
}
