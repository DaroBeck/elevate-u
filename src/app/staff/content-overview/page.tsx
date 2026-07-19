import type { Metadata } from "next";
import { parseBlocks } from "@/lib/contentOverview";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { can } from "@/lib/roles";
import { getStaffRole } from "@/lib/roles.server";
import { PaperTargetPicker } from "../past-papers/PaperTargetPicker";
import { ContentOverviewEditor } from "./ContentOverviewEditor";

export const metadata: Metadata = {
  title: "Manage Content Overview | ElevateU Staff",
};

export default async function StaffContentOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ level?: string; subject?: string; board?: string }>;
}) {
  const role = await getStaffRole();
  const sp = await searchParams;
  const level = (sp.level ?? "").trim();
  const subjectSlug = (sp.subject ?? "").trim();
  const boardCode = (sp.board ?? "").trim();
  const hasTarget = Boolean(level && subjectSlug && boardCode);

  let initialBlocks: ReturnType<typeof parseBlocks> = [];
  let dbError = false;
  if (hasTarget && isDatabaseConfigured) {
    try {
      const row = await prisma.contentOverview.findUnique({
        where: {
          level_subjectSlug_boardCode: { level, subjectSlug, boardCode },
        },
      });
      initialBlocks = parseBlocks(row?.blocks);
    } catch {
      dbError = true;
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-foreground">
        Manage Content Overview
      </h1>
      <p className="mt-1 text-sm text-secondary">
        Pick a level, subject and board, then author the Content Overview embed
        shown (as a toggle) on that subject page — text, images and more.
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
              level={level}
              subjectSlug={subjectSlug}
              boardCode={boardCode}
              initialBlocks={initialBlocks}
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
