import type { Metadata } from "next";
import { parseMasteryTopics } from "@/lib/mastery";
import { parseRevisionTopics } from "@/lib/revisionNotes";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { toSchemeNodes, type SchemeNode } from "@/lib/schemeSync";
import { can } from "@/lib/roles";
import { getStaffRole } from "@/lib/roles.server";
import { PaperTargetPicker } from "../past-papers/PaperTargetPicker";
import { MasteryEditor } from "./MasteryEditor";

export const metadata: Metadata = {
  title: "Manage Subject Mastery | ElevateU Staff",
};

export default async function StaffMasteryPage({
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

  let initialTopics: ReturnType<typeof parseMasteryTopics> = [];
  let schemeNodes: SchemeNode[] = [];
  let dbError = false;
  if (hasTarget && isDatabaseConfigured) {
    try {
      const [mastery, scheme, rn] = await Promise.all([
        prisma.masterySet.findUnique({
          where: { level_subjectSlug_boardCode: { level, subjectSlug, boardCode } },
        }),
        prisma.schemeSet.findUnique({
          where: { level_subjectSlug_boardCode: { level, subjectSlug, boardCode } },
        }),
        prisma.revisionNoteSet.findUnique({
          where: { level_subjectSlug_boardCode: { level, subjectSlug, boardCode } },
        }),
      ]);
      initialTopics = parseMasteryTopics(mastery?.topics);
      schemeNodes = toSchemeNodes(parseRevisionTopics(scheme?.topics ?? rn?.topics));
    } catch {
      dbError = true;
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-foreground">
        Manage Subject Mastery
      </h1>
      <p className="mt-1 text-sm text-secondary">
        Build the scheme of work as Topics → Subtopics → Pages. Sync the outline
        from revision notes, then add pages (Learn, Exam-style, …) and
        multiple-choice questions. Learners earn XP for correct answers.
      </p>

      <PaperTargetPicker
        basePath="/staff/subject-mastery"
        initialLevel={level}
        initialSubject={subjectSlug}
        initialBoard={boardCode}
      />

      {!isDatabaseConfigured && (
        <p className="mt-4 rounded-xl border border-gold/30 bg-gold/5 px-4 py-3 text-sm text-secondary">
          A database isn&apos;t connected yet — set <code>DATABASE_URL</code> to
          enable saving.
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
            <MasteryEditor
              level={level}
              subjectSlug={subjectSlug}
              boardCode={boardCode}
              initialTopics={initialTopics}
              schemeNodes={schemeNodes}
            />
          ) : (
            <p className="mt-4 rounded-xl border border-white/10 bg-white/5 px-4 py-6 text-sm text-secondary">
              You need editor or admin access to change Subject Mastery.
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
