import type { Metadata } from "next";
import Link from "next/link";
import { requireStaffResourceAdmin } from "@/lib/staffAdminMode.server";
import { readNativeResourceUsage } from "@/lib/resourceUsage.server";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { inspectBankQuality } from "@/lib/questionBankQuality";
import { bankTopicCodeIndex } from "@/lib/questionBankIndex";
import { buildBankOutline } from "@/lib/questionBank";
import { getCourseOverview } from "@/lib/courseOverview";
import { getBankSpecificationDetails } from "@/lib/questionBankSpecDetails";
import { getIndexedQuestionRefs, indexedQuestionRoutes } from "@/lib/questionBankIndexed";
import { getDisplayPastPapers } from "@/lib/pastPapersStore";
import { archiveSittingKey } from "@/lib/paperPractice";
import { paperDocuments } from "@/lib/resourceInbox";
import { coreResourceCourses } from "@/lib/staffCoverage";
import {
  indexedRepairs, parseRepairUsage, rankRepairs, repairCategories, reportedRepairs,
  type RepairCategory, type RepairFinding,
} from "@/lib/staffRepairQueue";
import linkChecks from "@/lib/staffGapData/link-checks.json";
import type { BrokenCheck } from "@/lib/staffResourceGaps";
import { inboxPath, resourceReportName, validatedRoute } from "../resource-reports/store";

export const metadata: Metadata = { title: "Repair queue | ElevateU Admin", robots: { index: false, follow: false } };
const route = "/staff/repair-queue";
const panel = "rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-4";
const action = "inline-flex min-h-11 items-center font-semibold text-accent underline underline-offset-4";
const size = 25;

async function recentReports() {
  if (!isDatabaseConfigured) return null;
  return prisma.suggestion.findMany({
    where: { name: resourceReportName, OR: [{ resourceTriage: { is: null } }, { resourceTriage: { is: { status: { in: ["open", "in-review"] } } } }] },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 401,
    select: { id: true, message: true, resourceTriage: { select: { status: true } } },
  }).catch(() => null);
}

async function checkedSourceFailures(): Promise<RepairFinding[]> {
  const checked = new Map((linkChecks.broken as BrokenCheck[])
    .filter(check => check.status === 404 || check.status === 410).map(check => [check.url, check.status]));
  if (!checked.size) return [];
  const found = new Map<string, RepairFinding>();
  // Match only the current listed file; superseded or repaired URLs drop out.
  // This reads our catalogue and never sends network requests to source URLs.
  for (const [level, subject, board] of coreResourceCourses) {
    const page = "/" + [level, subject, board, "past-papers"].join("/");
    const archive = await getDisplayPastPapers(level, subject, board);
    for (const paper of archive?.papers ?? []) for (const doc of paperDocuments(paper)) {
      const status = doc.url && checked.get(doc.url);
      if (!status) continue;
      const item = [archiveSittingKey(paper), paper.code ?? paper.title, doc.label].join(" · ");
      const id = [page, item, doc.url].join("|");
      found.set(id, { id, category: "link", page, item, evidence: `HTTP ${status} on ${linkChecks.checkedAt.slice(0, 10)}; still listed in the archive.`,
        status: "confirmed", reportIds: [], href: page });
    }
  }
  return [...found.values()];
}

export default async function RepairQueue({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaffResourceAdmin(true);
  const filters = await searchParams;
  const supplied = typeof filters.type === "string" ? filters.type : "";
  const category = Object.hasOwn(repairCategories, supplied) ? supplied as RepairCategory : undefined;
  const pageNumber = typeof filters.page === "string" && /^\d{1,4}$/.test(filters.page) ? Math.max(1, +filters.page) : 1;
  const externalUsage = parseRepairUsage(process.env.STAFF_REPAIR_USAGE_JSON);
  const [reports, checked, nativeUsage] = await Promise.all([recentReports(), checkedSourceFailures(), externalUsage ? null : readNativeResourceUsage()]);
  const indexed = (await Promise.all(indexedQuestionRoutes().map(async key => {
    const [level, subject, board] = key.split("/");
    const rows = getIndexedQuestionRefs(level, subject, board);
    const path = `/${key}/question-bank`;
    const details = await getBankSpecificationDetails(level, subject, board);
    const outlines = buildBankOutline(getCourseOverview(level, subject, board), level, subject, board, details);
    const knownCodes = new Set(outlines.flatMap(outline => [...bankTopicCodeIndex(outline).keys()]));
    return [...indexedRepairs(path, rows), ...inspectBankQuality(path, rows, knownCodes)];
  }))).flat();
  const usage = externalUsage ?? nativeUsage ?? undefined;
  const findings = [...checked, ...indexed, ...reportedRepairs(
    (reports ?? []).slice(0, 400).map(row => ({ ...row, status: row.resourceTriage?.status })), row => Boolean(validatedRoute(row)),
  )];
  const matching = rankRepairs(findings.filter(item => !category || item.category === category), usage);
  const pageCount = Math.max(1, Math.ceil(matching.length / size));
  const page = Math.min(pageNumber, pageCount);
  const visible = matching.slice((page - 1) * size, page * size);
  const navigate = (type: string, next = 1) => route + "?" + new URLSearchParams({ type, page: String(next) });
  return <div className="space-y-5">
    <header>
      <p className="text-xs font-semibold uppercase tracking-wider text-brain">Admin View</p>
      <h1 className="mt-1 text-3xl font-extrabold">Repair queue</h1>
      <p className="mt-2 max-w-3xl text-sm text-secondary">Review Question Bank crops, numbering, context, topic tags, mark schemes and tier matches, missing inserts and broken links. Check the evidence before making an edit.</p>
      <div className="flex flex-wrap gap-x-4"><Link className={action} href={inboxPath}>Open Resource Inbox</Link>
        <Link className={action} href="/staff/resource-coverage#fix-first">See resource coverage</Link></div>
    </header>
    <div className={panel + " space-y-2 text-sm text-secondary"}>
      <p>{usage ? `Ranked by available aggregate page views (${usage.from} to ${usage.through}). No traffic figure is shown for pages without counts.`
        : "No page-view data is available yet. Confirmed issues come first; report counts are not traffic estimates."}</p>
      <p>Source checks last ran {linkChecks.checkedAt.slice(0, 10)} across {linkChecks.checked} selected links. Quality checks flag duplicate crops, numbering, possible missing context and unmatched topic tags. Visual signals are suggestions for review, not proof; absence from the queue does not mean a resource is complete.</p>
      {!reports && <p role="status">The Resource Inbox isn’t available. Only catalogue and index checks are shown.</p>}
      {reports && reports.length > 400 && <p>Showing reports from the latest 400 unresolved submissions.</p>}
    </div>
    <nav aria-label="Filter repair queue" className="flex flex-wrap gap-2">
      <Link href={navigate("")} aria-current={!category ? "page" : undefined} className={action}>All ({findings.length})</Link>
      {Object.entries(repairCategories).map(([id, label]) => <Link key={id} href={navigate(id)} aria-current={category === id ? "page" : undefined} className={action}>
        {label} ({findings.filter(item => item.category === id).length})
      </Link>)}
    </nav>
    {visible.length ? <ol className="space-y-2">{visible.map(item => {
      const views = usage?.views.get(item.page);
      return <li key={item.id} className={panel + " min-w-0"}>
        <p className="text-sm text-secondary">{repairCategories[item.category]} · {item.status === "confirmed" ? "Confirmed by source check" : item.status === "unavailable" ? "Not indexed · needs review" : "Needs review"}
          {views !== undefined ? ` · ${views.toLocaleString("en-GB")} page views` : ""}</p>
        <h2 className="mt-1 break-words font-bold">{item.item}</h2>
        <p className="mt-1 break-all text-xs text-secondary">{item.page}</p>
        <p className="mt-2 text-sm text-secondary">{item.evidence}</p>
        <div className="flex flex-wrap gap-x-4">
          {item.href && <Link className={action} href={item.href}>View affected resource</Link>}
          {item.href?.includes("/question-bank?item=") && <Link className={action} href={"/staff/question-bank-editor?"+new URLSearchParams({route:item.page.slice(1).replace(/\/question-bank$/, ""),item:item.href.split("?item=")[1]})}>Review in Question Bank editor</Link>}
          {item.reportIds.map((id, index) => <Link key={id} className={action} href={inboxPath + "/" + id}>
            {item.reportIds.length === 1 ? "Review report" : `Review report ${index + 1}`}
          </Link>)}
        </div>
      </li>;
    })}</ol> : <p className={panel}>No findings in this view. Reports and future source checks can still surface gaps.</p>}
    {pageCount > 1 && <nav className="flex items-center gap-4 text-sm" aria-label="Repair queue pages">
      {page > 1 && <Link className={action} href={navigate(category ?? "", page - 1)}>Previous</Link>}
      <span>Page {page} of {pageCount}</span>
      {page < pageCount && <Link className={action} href={navigate(category ?? "", page + 1)}>Next</Link>}
    </nav>}
  </div>;
}
