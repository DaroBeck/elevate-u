import type { Metadata } from "next";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { can } from "@/lib/roles";
import { getStaffRole } from "@/lib/roles.server";
import type { GradeBoundary, PaperResource } from "@/lib/pastPapers";
import { AddPaperSwitcher } from "./AddPaperSwitcher";
import { AllPapersTable } from "./AllPapersTable";
import { PaperRow } from "./PaperRow";
import { PaperTargetPicker } from "./PaperTargetPicker";
import { RecentPapers } from "./RecentPapers";

export const metadata: Metadata = { title: "Manage Past Papers | ElevateU Staff" };

export default async function StaffPastPapersPage({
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

  let papers: Awaited<ReturnType<typeof prisma.pastPaper.findMany>> = [];
  let allPapers: Awaited<ReturnType<typeof prisma.pastPaper.findMany>> = [];
  let dbError = false;
  if (isDatabaseConfigured) {
    try {
      allPapers = await prisma.pastPaper.findMany({
        orderBy: { updatedAt: "desc" },
      });
      if (hasTarget) {
        papers = await prisma.pastPaper.findMany({
          where: { level, subjectSlug, boardCode },
          orderBy: [{ year: "desc" }, { group: "asc" }],
        });
      }
    } catch {
      dbError = true;
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-foreground">Manage Past Papers</h1>
      <p className="mt-1 text-sm text-secondary">
        Pick a level, subject and board to view and add its papers. Files can be
        pasted as links (e.g. Google Drive) or uploaded to your R2 bucket.
      </p>

      <RecentPapers
        papers={allPapers.slice(0, 8).map((p) => ({
          id: p.id,
          level: p.level,
          subjectSlug: p.subjectSlug,
          boardCode: p.boardCode,
          year: p.year,
          group: p.group,
          title: p.title,
          isPublished: p.isPublished,
          updatedAt: p.updatedAt,
        }))}
      />

      <PaperTargetPicker
        initialLevel={level}
        initialSubject={subjectSlug}
        initialBoard={boardCode}
      />

      {!isDatabaseConfigured && (
        <p className="mt-4 rounded-xl border border-gold/30 bg-gold/5 px-4 py-3 text-sm text-secondary">
          A database isn&apos;t connected yet — set <code>DATABASE_URL</code> and
          run <code>npm run db:migrate</code> to enable saving papers. You can
          still explore the form below.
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

          <div className="mt-3 space-y-2">
            {papers.length === 0 ? (
              <p className="rounded-xl border border-white/10 bg-white/5 px-4 py-6 text-center text-sm text-secondary">
                No papers here yet.
              </p>
            ) : (
              papers.map((paper) => (
                <PaperRow
                  key={paper.id}
                  paper={{
                    id: paper.id,
                    year: paper.year,
                    session: paper.session,
                    group: paper.group,
                    title: paper.title,
                    code: paper.code,
                    maxMarks: paper.maxMarks,
                    variant: paper.variant,
                    legacy: paper.legacy,
                    modified: paper.modified,
                    questionPaper: paper.questionPaper,
                    markScheme: paper.markScheme,
                    examinerReport: paper.examinerReport,
                    extras: (paper.extras as PaperResource[] | null) ?? null,
                    gradeBoundaries:
                      (paper.gradeBoundaries as GradeBoundary[] | null) ?? null,
                    isPublished: paper.isPublished,
                  }}
                  level={level}
                  subjectSlug={subjectSlug}
                  boardCode={boardCode}
                  canEdit={can(role, "edit")}
                  canDelete={can(role, "delete")}
                  canPublish={can(role, "publish")}
                />
              ))
            )}
          </div>

          {can(role, "create") && (
            <AddPaperSwitcher
              level={level}
              subjectSlug={subjectSlug}
              boardCode={boardCode}
              canPublish={can(role, "publish")}
            />
          )}
        </div>
      ) : (
        <p className="mt-8 text-sm text-secondary">
          Choose a level, subject and board above to get started.
        </p>
      )}

      <AllPapersTable
        papers={allPapers.map((p) => ({
          id: p.id,
          level: p.level,
          subjectSlug: p.subjectSlug,
          boardCode: p.boardCode,
          year: p.year,
          group: p.group,
          title: p.title,
          isPublished: p.isPublished,
          createdAt: p.createdAt,
          updatedAt: p.updatedAt,
        }))}
      />
    </div>
  );
}
