import type { Metadata } from "next";
import { parseBlocks } from "@/lib/contentOverview";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { can } from "@/lib/roles";
import { getStaffActor, staffAdminModeActive } from "@/lib/staffAdminMode.server";
import { overviewVersion } from "@/lib/contentOverviewDiff";
import { listOverviewHistory, overviewHistoryInstalled, overviewRow, type OverviewHistoryItem } from "./history";
import { PaperTargetPicker } from "../past-papers/PaperTargetPicker";
import { ContentOverviewEditor } from "./ContentOverviewEditor";

export const metadata: Metadata = {
  title: "Manage Course Overview | ElevateU Staff",
};

export default async function StaffContentOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ level?: string; subject?: string; board?: string }>;
}) {
  const actor = await getStaffActor();
  const role = actor?.role ?? null;
  const showHistory = role === "admin" && await staffAdminModeActive();
  const sp = await searchParams;
  const level = (sp.level ?? "").trim();
  const subjectSlug = (sp.subject ?? "").trim();
  const boardCode = (sp.board ?? "").trim();
  const hasTarget = Boolean(level && subjectSlug && boardCode);

  let initialBlocks: ReturnType<typeof parseBlocks> = [];
  let dbError = false;
  let initialVersion = overviewVersion();
  let history: OverviewHistoryItem[] | undefined;
  let historyReadError = false;
  if (hasTarget && isDatabaseConfigured && can(role, "edit")) {
    const target = { level, subjectSlug, boardCode };
    try {
      const row = await overviewRow(prisma, target);
      initialBlocks = parseBlocks(row?.blocks);
      initialVersion = overviewVersion(row);
      if (showHistory) {
        try {
          if (await overviewHistoryInstalled(prisma)) history = await listOverviewHistory(prisma, target, initialBlocks);
        } catch {
          historyReadError = true;
        }
      }
    } catch {
      dbError = true;
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-foreground">
        Manage Course Overview
      </h1>
      <p className="mt-1 text-sm text-secondary">
        Pick a level, subject and board to edit the additional content shown on its
        public Course Overview. The exam-board summary and topics are not edited here.
      </p>

      <PaperTargetPicker
        basePath="/staff/content-overview"
        initialLevel={level}
        initialSubject={subjectSlug}
        initialBoard={boardCode}
      />

      {!isDatabaseConfigured && (
        <p className="mt-4 rounded-xl border border-gold/30 bg-gold/5 px-4 py-3 text-sm text-secondary">
          A database isn&apos;t connected yet — set <code>DATABASE_URL</code> to
          enable saving content.
        </p>
      )}
      {dbError && (
        <p className="mt-4 rounded-xl border border-gold/30 bg-gold/5 px-4 py-3 text-sm text-secondary">
          Couldn&apos;t reach the database.
        </p>
      )}

      {hasTarget ? (
        <div className="mt-8">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-secondary">
            {level} / {subjectSlug} / {boardCode}
          </h2>

          {can(role, "edit") ? (
            <ContentOverviewEditor
              key={JSON.stringify([level, subjectSlug, boardCode])}
              level={level}
              subjectSlug={subjectSlug}
              boardCode={boardCode}
              initialBlocks={initialBlocks}
              initialVersion={initialVersion}
              showHistory={showHistory}
              history={history}
              historyReadError={historyReadError}
              canPublish={isDatabaseConfigured && !dbError}
            />
          ) : (
            <p className="mt-4 rounded-xl border border-white/10 bg-white/5 px-4 py-6 text-sm text-secondary">
              You need editor or admin access to change the content overview.
            </p>
          )}
        </div>
      ) : (
        <p className="mt-8 text-sm text-secondary">
          Choose a level, subject and board above to get started.
        </p>
      )}
    </div>
  );
}
