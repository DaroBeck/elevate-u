import type { Metadata } from "next";
import Link from "next/link";
import { requireStaffResourceAdmin } from "@/lib/staffAdminMode.server";
import { exactCoverageCourses } from "@/lib/courseCoverageCatalogue";
import { getIndexedBankData } from "@/lib/questionBankIndexed";
import type { BulkBank } from "@/lib/questionBankBulkRelease";
import { resourcePreflight, catalogueLinkTargets } from "@/lib/resourcePreflight";
import linkChecks from "@/lib/staffGapData/link-checks.json";
import { bankTopics, catalogueRoute, selectedCourseData } from "./data";
import BulkRelease from "./BulkRelease";
import LinkChecks from "./LinkChecks";
export const metadata:Metadata={title:"Resource preflight | ElevateU Admin",robots:{index:false,follow:false}};
export default async function ResourcePreflightPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}) {
  await requireStaffResourceAdmin(true);
  const params=await searchParams;
  const route=typeof params.course==="string"&&catalogueRoute(params.course)?params.course:"gcse/biology/aqa";
  const data=selectedCourseData(route), baseline=getIndexedBankData(route) as BulkBank|undefined;
  const topics=baseline?Object.fromEntries(await Promise.all(Object.keys(baseline).map(async r=>[r,await bankTopics(r)]))):{};
  const findings=resourcePreflight(route,data.specs,data.papers,data.questions,new Map((linkChecks.broken as {url:string;status:number}[]).map(x=>[x.url,x.status])),topics[route]?new Set(topics[route]):undefined);
  return <div className="space-y-5">
    <header><p className="text-xs font-semibold uppercase tracking-wider text-brain">Admin View</p><h1 className="mt-1 text-3xl font-extrabold">Resource preflight</h1>
      <p className="mt-2 text-sm text-secondary">Review exact course resources and prepare a validated release before publishing.</p></header>
    <form action="/staff/resource-preflight" className="flex flex-wrap items-end gap-3">
      <label className="grid flex-1 gap-1 text-sm font-semibold">Course route
        <input name="course" className="min-h-11 rounded-xl border border-[var(--surface-border)] bg-primary px-3" list="preflight-courses" defaultValue={route} required/>
        <datalist id="preflight-courses">{exactCoverageCourses().map(course=><option key={course.path} value={course.path.slice(1)}>{course.subject} · {course.boardName}</option>)}</datalist>
      </label><button type="submit" className="min-h-11 rounded-xl bg-accent px-4 text-sm font-semibold text-primary">Open course</button>
    </form>
    <section className="space-y-3 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-4">
      <h2 className="text-xl font-bold">Current static catalogue</h2>
      <p className="text-sm text-secondary">Checks the current build, not drafts in a hosted staff database. Listed is not verified. {data.specs.length} specification links · {data.papers.length} paper records · {data.questions.length} question parts.</p>
      <p className="font-semibold">{findings.length} findings · {findings.filter(i=>i.state==="dead").length} recorded broken links · {findings.filter(i=>i.state==="missing").length} confirmed missing companions</p>
      <p className="text-xs text-secondary">Prior link check: {linkChecks.checkedAt.slice(0,10)} ({linkChecks.checked} links). Crop inspection checks indexed metadata; uploaded WebPs receive byte, checksum, dimensions and actual decode checks. No claim every existing image has been downloaded and inspected.</p>
      {findings.length>0?<ul className="max-h-96 space-y-2 overflow-y-auto">{findings.slice(0,300).map((f,i)=><li key={i} className="rounded-lg border border-[var(--surface-border)] p-2 text-sm"><strong>{f.label}</strong><br/>{f.detail}{f.url?.startsWith("/")&&!f.url.startsWith("//")&&<><br/><Link href={f.url} className="text-accent underline">View exact resource</Link></>}</li>)}</ul>:<p>No issues detected by these checks; manual completeness review is still required.</p>}
      {findings.length>300&&<p className="text-sm text-secondary">First 300 findings shown. Open the repair queue for detailed paging.</p>}
      <div className="flex flex-wrap gap-4 text-sm"><Link className="font-semibold text-accent underline" href="/staff/repair-queue">Repair queue</Link><Link className="font-semibold text-accent underline" href="/staff/resource-coverage/catalogue">Coverage catalogue</Link></div>
    </section>
    <LinkChecks key={route} route={route} total={catalogueLinkTargets(data.specs,data.papers,data.questions).length}/>
    {baseline?<BulkRelease key={route} route={route} baseline={baseline} topics={topics}/>:<p className="rounded-xl border border-[var(--surface-border)] p-4 text-sm">No existing cropped question-bank index for this exact route. Create and verify the source bank before preparing a bulk correction.</p>}
  </div>
}
