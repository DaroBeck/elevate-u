import Link from "next/link";
import { Inbox } from "lucide-react";
import type { Metadata } from "next";
import type { Prisma } from "@prisma/client";
import { canAccessStaffResources } from "@/lib/roles";
import { previewInboxActor, staffInboxPreviewRequest } from "@/lib/staffInboxPreviewAuth";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import { reportStates } from "@/lib/resourceInbox";
import { rankInbox, reportedFileLabel } from "@/lib/resourceInboxPriority";
import { inboxPath, inboxStaff, resourceReportName } from "./store";

export const metadata:Metadata={title:"Resource inbox | ElevateU Staff",robots:{index:false,follow:false}};
const pageSize=25;
const priorityWindow=400;
const pill="rounded-full border border-[var(--surface-border)] px-3 py-2 text-sm font-semibold hover:bg-[var(--surface-strong)]";
export default async function ResourceInbox({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
  if(await staffInboxPreviewRequest() && !canAccessStaffResources((await previewInboxActor())?.role))return null;
  await inboxStaff();
  const params=await searchParams;
  const filter=reportStates.some(([value])=>value===params.status)?String(params.status):params.status==="all"?"all":"open";
  const query=typeof params.q==="string"?params.q.trim().slice(0,120):"";
  const order=params.order==="newest"||(filter==="resolved"||filter==="dismissed")?"newest":"priority";
  const page=typeof params.page==="string"&&/^\d{1,4}$/.test(params.page)?Math.max(1,Number(params.page)):1;
  const base:Prisma.SuggestionWhereInput={name:resourceReportName,...(query?{message:{contains:query,mode:"insensitive"}}:{})};
  const allData={select:{id:true,message:true,createdAt:true},orderBy:[{createdAt:"desc"},{id:"desc"}],skip:order==="priority"?0:(page-1)*pageSize,take:order==="priority"?priorityWindow+1:pageSize+1} as const;
  const pagination={...allData,orderBy:[...allData.orderBy]};
  let offline=!isDatabaseConfigured;
  let limited=false;
  let rows:{id:string;message:string;createdAt:Date;resourceTriage?:{status:string}|null}[]=[];
  if(!offline){
    try{
      const status:Prisma.SuggestionWhereInput=filter==="all"?{}:filter==="open"
        ?{OR:[{resourceTriage:{is:null}},{resourceTriage:{is:{status:"open"}}}]}:{resourceTriage:{is:{status:filter}}};
      rows=await prisma.suggestion.findMany({...pagination,where:{...base,...status},select:{...allData.select,resourceTriage:{select:{status:true}}}});
    }catch{
      try {
        limited=true;
        rows=filter==="all"||filter==="open"?await prisma.suggestion.findMany({...pagination,where:base}):[];
      }catch{offline=true;}
    }
  }
  const orderRows=rankInbox(order==="priority"?rows.slice(0,priorityWindow):rows,order);
  const offset=order==="priority"?(page-1)*pageSize:0;
  const visible=orderRows.slice(offset,offset+pageSize);
  const hasNext=order==="priority"?orderRows.length>offset+pageSize:rows.length>pageSize;
  const link=(nextStatus:string,nextPage=1)=>inboxPath+"?"+new URLSearchParams({status:nextStatus,order,...(query?{q:query}:{}),...(nextPage>1?{page:String(nextPage)}:{})});
  return <div className="space-y-5">
    <header>
      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent"><Inbox size={16} aria-hidden="true"/> Staff tools</p>
      <h1 className="mt-1 text-3xl font-extrabold">Resource inbox</h1>
      <p className="mt-1 text-sm text-secondary">Find missing and broken resources, track what’s being fixed, and review link replacements before publishing.</p>
    </header>
    <form className="flex flex-wrap gap-2" action={inboxPath}>
      <input type="hidden" name="status" value={filter}/>
      <label className="min-w-0 flex-1 basis-52 text-sm font-semibold">Search reports<input type="search" name="q" defaultValue={query} maxLength={120} placeholder="e.g. AQA Biology, June 2025, mark scheme" className="mt-1 block min-h-11 w-full rounded-xl border border-[var(--surface-border)] bg-primary px-3 text-base"/></label>
      <label className="text-sm font-semibold">Sort<select name="order" defaultValue={order} className="mt-1 block min-h-11 rounded-xl border border-[var(--surface-border)] bg-primary px-3 text-base">
        <option value="priority">Fix first</option><option value="newest">Newest first</option>
      </select></label>
      <button className={pill+" self-end min-h-11"}>Apply</button>
      {query&&<Link href={inboxPath+"?status="+filter} className={pill+" inline-flex min-h-11 items-center self-end"}>Clear</Link>}
    </form>
    <nav aria-label="Report status" className="flex flex-wrap gap-2">
      {[...reportStates,["all","All"]].map(([key,label])=><Link key={key} href={link(key)} aria-current={key===filter?"page":undefined}
        className={pill+(key===filter?" border-accent text-accent":" text-secondary")}>{label}</Link>)}
    </nav>
    {!offline&&order==="priority"&&<p className="text-xs text-secondary">Fix first uses repeat reports for the same file, core courses and whether students are missing a question paper or mark scheme. This is not a traffic ranking.{rows.length>priorityWindow&&" Showing priority within the latest 400 results; switch to Newest first for older reports."}</p>}
    {offline ? <p role="status" className="rounded-xl border border-gold/30 p-4">Can’t reach the report database. Try again later.</p> : <>
      {limited&&<p role="status" className="rounded-xl border border-gold/30 p-4">Read-only mode. Status tracking and publishing need the inbox database tables.</p>}
      {visible.length?<ul className="grid gap-3">
        {visible.map(({row,report,reports,isCore,exact})=>{
          const status=reportStates.find(([id])=>id===(row.resourceTriage?.status??"open"))?.[1]??"Open";
          const file=reportedFileLabel(report.document);
          return <li key={row.id} className="min-w-0"><Link href={inboxPath+"/"+row.id+(exact?"#repair-file":"")} className="block rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-4 hover:border-accent">
            <p className="flex flex-wrap items-center justify-between gap-2 text-xs text-secondary"><span>{status} · {report.kind||"Report"}</span><time dateTime={row.createdAt.toISOString()}>{row.createdAt.toLocaleDateString("en-GB",{dateStyle:"medium",timeZone:"Europe/London"})}</time></p>
            <p className="mt-1 break-words font-bold">{report.course||"Resource report"}</p>
            <p className="break-words text-sm text-secondary">{[report.section,report.item,file].filter(Boolean).join(" · ")}</p>
            <p className="mt-1 line-clamp-2 break-words text-sm">{report.details}</p>
            <p className="mt-2 flex flex-wrap gap-2 text-xs text-accent"><span>{exact?"Review exact file":"Review context"}</span>{isCore&&<span>· Core course</span>}{reports>1&&order==="priority"&&<span>· {reports} reports for this file</span>}</p>
          </Link></li>;
        })}
      </ul>:<p className="rounded-xl border border-[var(--surface-border)] p-5 text-sm text-secondary">{query?"No reports match that search.":"No reports in this view."}</p>}
      {(page>1||hasNext)&&<nav aria-label="Inbox pages" className="flex gap-2">
        {page>1&&<Link className={pill} href={link(filter,page-1)}>Previous page</Link>}
        {hasNext&&<Link className={pill} href={link(filter,page+1)}>Next page</Link>}
      </nav>}
    </>}
  </div>;
}
