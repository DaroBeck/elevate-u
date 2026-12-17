import { DocumentLink } from "@/components/shared/DocumentLink";
import type { Metadata } from "next";
import Link from "next/link";
import { requireStaffResourceAdmin } from "@/lib/staffAdminMode.server";
import { getDisplayPastPapers } from "@/lib/pastPapersStore";
import { getSpecificationDocs } from "@/lib/specifications";
import { getQualificationNote } from "@/lib/currentQualifications";
import { levelLabels, resolveSubjectForLevel, examBoardsFor } from "@/lib/subjects";
import { coreResourceCourses, summariseCoverage } from "@/lib/staffCoverage";
import { pastPaperKey } from "@/lib/pastPapers";
import { archivePaperHash } from "@/lib/paperLinkOverrides";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { collectResourceGaps, verifiedStaffReleases, type BrokenCheck } from "@/lib/staffResourceGaps";
import linkChecks from "@/lib/staffGapData/link-checks.json";
import { inboxPath, resourceReportName } from "../resource-reports/store";

export const metadata: Metadata = { title: "Resource coverage | Staff | ElevateU", robots: { index: false, follow: false } };


const panel = "rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-4 sm:p-5";
const linkStyle = "inline-flex min-h-10 items-center font-semibold text-accent underline underline-offset-4";
const coveragePath = "/staff/resource-coverage";
const labels = { unlisted: "Officially released · not listed", missing: "Missing file", broken: "Confirmed broken link", reported: "Reported · needs verification" };
const queuePageSize = 30;
async function readRecentReports() {
  if (!isDatabaseConfigured) return null;
  const rows = await prisma.suggestion.findMany({
    where: { name: resourceReportName }, orderBy: [{createdAt:"desc"},{id:"desc"}], take: 400,
    select: { id: true, message: true, resourceTriage: {select: {status: true}} },
  }).catch(() => null);
  return rows?.map(row => ({ id: row.id, message: row.message, status: row.resourceTriage?.status })) ?? null;
}

export default async function ResourceCoveragePage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}) {
  await requireStaffResourceAdmin(true);
  const params = await searchParams;
  const filter = typeof params.level === "string" ? params.level : "";
  const view = params.view === "all" ? "all" : "review";
  const year = new Date().getUTCFullYear();
  const kind = typeof params.gap === "string" && Object.hasOwn(labels, params.gap) ? params.gap : "";
  const page = typeof params.page === "string" && /^\d{1,3}$/.test(params.page) ? Math.max(1, Number(params.page)) : 1;
  const reportsPromise = readRecentReports();
  const validRoutes = coreResourceCourses.flatMap(([level,subject,board], rank) => {
    const name = resolveSubjectForLevel(level,subject);
    const examBoard = name && examBoardsFor(level,name).find(candidate => candidate.code === board);
    return name && examBoard ? [{level,subject,board,name,examBoard,rank}] : [];
  });
  async function loadRow(route: typeof validRoutes[number]) {
      const { level, subject, board } = route;
      const archive = await getDisplayPastPapers(level,subject,board);
      const docs = getSpecificationDocs(level,subject,board);
      const papers = (archive?.papers ?? []).filter(paper => level !== "a-level" || paper.qualificationLevel !== "as-level");
      const coverage = summariseCoverage(docs,papers,year);
      const note = getQualificationNote(level,subject,board)?.text ?? archive?.archiveNote;
      return { ...route, ...coverage, papers, source: archive?.source?.url, note, key:`/${level}/${subject}/${board}` };
  }
  const rows: Awaited<ReturnType<typeof loadRow>>[] = [];
  // Limit concurrent catalogue reads on small database pools.
  for (let offset = 0; offset < validRoutes.length; offset += 6) {
    rows.push(...await Promise.all(validRoutes.slice(offset, offset + 6).map(loadRow)));
  }
  const matches = rows.filter(row => !filter || row.level === filter);
  const needsReview = (row:typeof rows[number]) => !row.spec || !row.recentCount || row.missingSchemes.length > 0 || row.missingPapers.length > 0;
  const visible = matches.filter(row => view === "all" || needsReview(row)).sort((a,b) => Number(needsReview(b)) - Number(needsReview(a)) || a.rank - b.rank);
  const reports = await reportsPromise;
  const checkedFailures: {url:string; status:number}[] = linkChecks.broken;
  const broken = checkedFailures.filter((x): x is BrokenCheck => x.status === 404 || x.status === 410);
  const queue = collectResourceGaps(matches, verifiedStaffReleases, broken, reports ?? [], archivePaperHash, year)
    .filter(item => !kind || item.kind === kind);
  const queuePageCount = Math.max(1, Math.ceil(queue.length / queuePageSize));
  const shownPage = Math.min(page, queuePageCount);
  const shownGaps = queue.slice((shownPage - 1) * queuePageSize, shownPage * queuePageSize);
  const nextHref = (target: number) => coveragePath + "?" + new URLSearchParams({level:filter, view, gap:kind, page:String(target)}) + "#fix-first";
  return (
    <div className="space-y-5">
      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-brain">Staff tools</p>
        <h1 className="mt-1 text-3xl font-extrabold">Resource coverage</h1>
        <p className="mt-2 max-w-3xl text-sm text-secondary">See what ElevateU links for {rows.length} core GCSE, IGCSE and A Level courses. This is an editorial shortlist, not a traffic ranking.</p>
        <Link className={linkStyle + " mt-2 text-sm"} href={coveragePath + "/catalogue"}>Browse coverage for every course</Link>
      </header>
      <p className={panel + " text-sm text-secondary"}>Recent means {year-2} onward. Checks exclude specimens, legacy and modified papers. Only explicitly verified releases can be flagged as an unlisted sitting; catalogue presence is not proof a link works. A course page instead of a direct PDF may be intentional.</p>
      <form action={coveragePath} className="flex flex-wrap items-end gap-3">
        <label className="grid gap-1 text-sm font-semibold">Qualification
          <select name="level" defaultValue={filter} className="min-h-11 rounded-xl border border-[var(--surface-border)] bg-primary px-3 text-base">
            <option value="">All qualifications</option>
            {[...new Set(validRoutes.map(row=>row.level))].map(level=><option key={level} value={level}>{levelLabels[level]}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-sm font-semibold">Show
          <select name="view" defaultValue={view} className="min-h-11 rounded-xl border border-[var(--surface-border)] bg-primary px-3 text-base">
            <option value="review">Needs review</option><option value="all">All checked courses</option>
          </select>
        </label>
        <label className="grid gap-1 text-sm font-semibold">Gap type
          <select name="gap" defaultValue={kind} className="min-h-11 rounded-xl border border-[var(--surface-border)] bg-primary px-3 text-base">
            <option value="">All gap types</option>
            {Object.entries(labels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>
        <button className="min-h-11 rounded-xl border border-[var(--surface-border)] px-3 text-sm font-semibold hover:border-accent">Apply filters</button>
      </form>
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {[[matches.length,"Courses checked"],[matches.filter(x=>!x.spec).length,"No direct PDF identified"],[matches.filter(x=>x.missingSchemes.length).length,"Courses with missing schemes"],[matches.filter(x=>!x.recentCount).length,"No recent papers linked"]].map(([count,label])=>
          <div key={label} className={panel}><strong className="block text-2xl tabular-nums">{count}</strong><span className="text-sm text-secondary">{label}</span></div>)}
      </div>
      <section id="fix-first" className="space-y-3" aria-labelledby="gaps-heading">
        <div className="flex flex-wrap items-center justify-between gap-1">
          <h2 className="text-xl font-bold" id="gaps-heading">Fix first · {queue.length}</h2>
          <Link href={inboxPath} className={linkStyle + " text-sm"}>Resource Inbox</Link>
        </div>
        <p className="text-sm text-secondary">Flagship courses first. Release checks cover {verifiedStaffReleases.length} publicly listed OCR components across June 2024 and June 2025.
          {linkChecks.checkedAt ? ` The ${linkChecks.checkedAt.slice(0,10)} link sample checked ${linkChecks.checked} June 2025 publisher PDFs; ${linkChecks.uncertain} could not be verified.` : " No publisher-link check is recorded yet."}
          {reports === null ? " Report history isn’t available here right now." : " Exact matches include the latest 400 reports and their triage states."}
        </p>
        {shownGaps.length ? <ul className="grid gap-2">{shownGaps.map(item => {
          const [level, subject, board] = item.route.slice(1).split("/");
          const papersQuery = new URLSearchParams({ session: item.session, ...(item.code ? { q:item.code } : {}) });
          const searchQuery = new URLSearchParams({ level, subject, board });
          return <li key={item.key} className={panel}>
            <p className="text-xs font-semibold uppercase tracking-wide text-accent">{labels[item.kind]}</p>
            <h3 className="mt-1 font-bold">{item.name} · {item.session}{item.code ? " · " + item.code : ""}</h3>
            <p className="text-sm text-secondary">{item.label}{item.httpStatus ? ` · HTTP ${item.httpStatus} on two checks` : ""}</p>
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm">
              {item.url && <DocumentLink className={linkStyle} href={item.url}>Current file ↗</DocumentLink>}
              {item.source && <DocumentLink className={linkStyle} href={item.source}>Exam board source ↗</DocumentLink>}
              <Link className={linkStyle} href={item.route + "/past-papers?" + papersQuery}>Check learner listing</Link>
              <Link className={linkStyle} href={"/staff/past-papers?" + searchQuery}>Manage course papers</Link>
              {item.reports.map(report => <Link key={report.id} className={linkStyle} href={inboxPath + "/" + report.id + "#repair-file"}>Report ({report.status.replaceAll("-", " ")})</Link>)}
            </div>
          </li>;
        })}</ul> : <p className={panel + " text-sm text-secondary"}>No gaps flagged in this scope. This is not a complete archive or link-health audit.</p>}
        {queuePageCount > 1 && <nav className="flex flex-wrap items-center gap-4 text-sm" aria-label="Fix first pages">
          <span>Page {shownPage} of {queuePageCount}</span>
          {shownPage > 1 && <Link className={linkStyle} href={nextHref(shownPage - 1)}>Previous</Link>}
          {shownPage < queuePageCount && <Link className={linkStyle} href={nextHref(shownPage + 1)}>Next</Link>}
        </nav>}
      </section>
      <h2 className="font-bold">{view === "all" ? "Checked courses" : "Review queue"} · {visible.length}</h2>
      {visible.length ? <ul className="grid gap-3">{visible.map(row=>{
        const queue = [
          ...row.missingSchemes.map(paper => ({ paper, missing: "Mark scheme not linked" })),
          ...row.missingPapers.map(paper => ({ paper, missing: "Question paper not linked" })),
        ];
        return <li key={row.key} className={panel}>
          <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
            <div>
              <p className="text-xs font-semibold text-accent">{levelLabels[row.level]} · {row.examBoard.name}</p>
              <h3 className="text-lg font-bold">{row.name}</h3>
            </div>
            <span className="text-xs text-secondary">{needsReview(row) ? "Needs review" : "No gaps flagged by this check"}</span>
          </div>
          <div className="mt-2 grid gap-2 text-sm text-secondary sm:grid-cols-3">
            <p><strong className="block text-foreground">Specification</strong>{row.spec ? "Direct PDF linked" : row.specCount ? "No direct PDF identified" : "No syllabus link listed"}</p>
            <p><strong className="block text-foreground">Latest linked sitting</strong>{row.latest ?? "None found"} · {row.recentCount} recent {row.recentCount === 1 ? "paper" : "papers"}</p>
            <p><strong className="block text-foreground">Known recent file gaps</strong>{row.missingSchemes.length} mark scheme{row.missingSchemes.length === 1 ? "" : "s"} · {row.missingPapers.length} question paper{row.missingPapers.length === 1 ? "" : "s"}</p>
          </div>
          {row.note && <p className="mt-2 text-xs text-secondary">{row.note}</p>}
          {queue.length > 0 && <details className="mt-2 text-sm">
            <summary className="min-h-10 cursor-pointer py-2 font-semibold">See exact files to check ({queue.length})</summary>
            <ul className="space-y-1 pl-4 list-disc">
              {queue.map(({paper,missing})=><li key={pastPaperKey(paper)+missing}>{paper.session} · {paper.title}{paper.code ? ` · ${paper.code}` : ""} · {missing}</li>)}
            </ul>
          </details>}
          <div className="mt-2 flex flex-wrap gap-x-4">
            <Link href={row.key} className={linkStyle}>Course and specification</Link>
            <Link href={row.key+"/past-papers"} className={linkStyle}>Public papers</Link>
            <Link href={"/staff/past-papers?"+new URLSearchParams({level:row.level, subject:row.subject, board:row.board})} className={linkStyle}>Manage papers</Link>
          </div>
        </li>;
      })}</ul> : <p className={panel+" text-sm text-secondary"}>No courses match these filters. Choose “All checked courses” to see coverage.</p>}
    </div>
  );
}
