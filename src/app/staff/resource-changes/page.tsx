import type { Metadata } from "next";
import Link from "next/link";
import { getStaffActor, requireStaffResourceAdmin } from "@/lib/staffAdminMode.server";
import { staffInboxPreviewRequest } from "@/lib/staffInboxPreviewAuth";
import { parseReport, publicReplacement, reportStates } from "@/lib/resourceInbox";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { changeFileFilter, changeFileFilters, changeFileLabel, changeReportStatus, recentResourceLimit, resourceChangesPath } from "@/lib/staffResourceChanges";
import { inboxPath, isReportId, resourceReportName } from "../resource-reports/store";

export const metadata: Metadata = { title: "Resource Changes | ElevateU Admin", robots: { index: false, follow: false } };

const card = "min-w-0 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-4 sm:p-5";
const selectStyle = "min-h-11 rounded-xl border border-[var(--surface-border)] bg-primary px-3 text-base";
const rowLink = "inline-flex min-h-10 items-center font-semibold text-accent underline underline-offset-4";
const time = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/London" });

async function getChanges(field: ReturnType<typeof changeFileFilter>, status?: string) {
  const [replacements, reviewed] = await Promise.all([
    prisma.paperLinkOverride.findMany({
      where: field ? { field } : {},
      orderBy: [{ updatedAt: "desc" }, { reportId: "desc" }, { field: "asc" }],
      take: recentResourceLimit,
      select: { level: true, subject: true, board: true, paperHash: true, field: true, reportId: true, url: true, updatedAt: true },
    }),
    prisma.resourceReportTriage.findMany({
      where: { report: { name: resourceReportName }, ...(status ? { status } : {}) },
      orderBy: [{ updatedAt: "desc" }, { reportId: "desc" }],
      take: recentResourceLimit,
      select: { reportId: true, status: true, updatedAt: true, report: { select: { message: true } } },
    }),
  ]);
  const ids = [...new Set(replacements.map(row => row.reportId).filter(isReportId))];
  const reports = ids.length ? await prisma.suggestion.findMany({
    where: { name: resourceReportName, id: { in: ids } },
    select: { id: true, message: true },
  }) : [];
  return { replacements, reviewed, reportById: new Map(reports.map(report => [report.id, parseReport(report.message)])) };
}

export default async function ResourceChanges({ searchParams }: { searchParams: Promise<Record<string,string|string[]|undefined>> }) {
  if (await staffInboxPreviewRequest() && !(await getStaffActor())?.role) return null;
  await requireStaffResourceAdmin(true);
  const params = await searchParams;
  const field = changeFileFilter(params.file);
  const status = changeReportStatus(params.status)?.[0];
  const data = isDatabaseConfigured ? await getChanges(field, status).catch(() => null) : null;

  return (
    <div className="space-y-5">
      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-accent">Admin tools</p>
        <h1 className="mt-1 text-3xl font-extrabold">Resource Changes</h1>
        <p className="mt-2 text-sm text-secondary">See saved file replacements and the latest report updates. Open the original report to review or undo a fix.</p>
      </header>

      {!data ? <p role="status" className={card}>The report database is unavailable. No changes were made.</p> : <>
        <form action={resourceChangesPath} className="flex flex-wrap items-end gap-3">
          <label className="grid gap-1 text-sm font-semibold">Replacement file
            <select name="file" defaultValue={typeof field === "string" ? field : field ? "attachments" : ""} className={selectStyle}>
              <option value="">All files</option>
              {changeFileFilters.map(([key,label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-sm font-semibold">Report status
            <select name="status" defaultValue={status ?? ""} className={selectStyle}>
              <option value="">All statuses</option>
              {reportStates.map(([key,label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </label>
          <button className="min-h-11 rounded-xl border border-[var(--surface-border)] px-3 text-sm font-semibold hover:border-accent">Apply filters</button>
          {(field || status) && <Link href={resourceChangesPath} className={rowLink}>Clear filters</Link>}
        </form>
        <div className="grid gap-4 lg:grid-cols-2">
          <section className={card} aria-labelledby="saved-replacements">
            <h2 className="font-bold" id="saved-replacements">Saved replacements</h2>
            <p className="mt-1 text-xs text-secondary">The latest {recentResourceLimit} saved file replacements. A restored link drops out of this list.</p>
            {data.replacements.length ? <ul className="mt-3 divide-y divide-[var(--surface-border)]">
              {data.replacements.map(row => {
                const report = data.reportById.get(row.reportId);
                const url = publicReplacement(row.url);
                return <li key={[row.level,row.subject,row.board,row.paperHash,row.field].join(":")} className="break-words py-3">
                  <p className="font-semibold">{report?.course || [row.level,row.subject.replaceAll("-"," "),row.board.toUpperCase()].join(" · ")}</p>
                  <p className="text-sm text-secondary">{[report?.item, changeFileLabel(row.field), time.format(row.updatedAt)].filter(Boolean).join(" · ")}</p>
                  <div className="flex flex-wrap gap-x-4 text-sm">
                    {report && <Link href={inboxPath + "/" + row.reportId} className={rowLink}>Original report</Link>}
                    {url && <a href={url} target="_blank" rel="noopener noreferrer" className={rowLink}>Open replacement ↗</a>}
                  </div>
                </li>;
              })}
            </ul> : <p className="mt-4 text-sm text-secondary">No saved replacements match these filters.</p>}
          </section>
          <section className={card} aria-labelledby="recent-report-updates">
            <h2 className="font-bold" id="recent-report-updates">Recent report updates</h2>
            <p className="mt-1 text-xs text-secondary">The latest status or note update for each report, up to {recentResourceLimit} reports.</p>
            {data.reviewed.length ? <ul className="mt-3 divide-y divide-[var(--surface-border)]">
              {data.reviewed.map(row => {
                const report = parseReport(row.report.message);
                const label = changeReportStatus(row.status)?.[1] ?? "Updated";
                return <li key={row.reportId} className="break-words py-3">
                  <p className="font-semibold">{report.course || "Resource report"}</p>
                  <p className="text-sm text-secondary">{[label, report.item || report.section, time.format(row.updatedAt)].filter(Boolean).join(" · ")}</p>
                  {isReportId(row.reportId) && <Link href={inboxPath + "/" + row.reportId} className={rowLink + " text-sm"}>Open report</Link>}
                </li>;
              })}
            </ul> : <p className="mt-4 text-sm text-secondary">No reviewed reports match these filters.</p>}
          </section>
        </div>
        <p className="text-xs text-secondary">This shows the current records, not a full history of every edit.</p>
      </>}
      <Link href={inboxPath} className={rowLink + " text-sm"}>Go to Resource Inbox</Link>
    </div>
  );
}
