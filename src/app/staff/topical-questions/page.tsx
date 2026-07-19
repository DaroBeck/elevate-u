import type { Metadata } from "next";
import { parseRevisionTopics } from "@/lib/revisionNotes";
import { parseTopicalTopics } from "@/lib/topicalQuestions";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { toSchemeNodes, type SchemeNode } from "@/lib/schemeSync";
import { can } from "@/lib/roles";
import { getStaffRole } from "@/lib/roles.server";
import { PaperTargetPicker } from "../past-papers/PaperTargetPicker";
import { TopicalQuestionsEditor } from "./TopicalQuestionsEditor";

export const metadata: Metadata = {
  title: "Manage Topical Questions | ElevateU Staff",
};

export default async function StaffTopicalQuestionsPage({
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

  let initialTopics: ReturnType<typeof parseTopicalTopics> = [];
  let schemeNodes: SchemeNode[] = [];
  let dbError = false;
  if (hasTarget && isDatabaseConfigured) {
    try {
      const [tq, scheme, rn] = await Promise.all([
        prisma.topicalQuestionSet.findUnique({
          where: {
            level_subjectSlug_boardCode: { level, subjectSlug, boardCode },
          },
        }),
        prisma.schemeSet.findUnique({
          where: {
            level_subjectSlug_boardCode: { level, subjectSlug, boardCode },
          },
        }),
        prisma.revisionNoteSet.findUnique({
          where: {
            level_subjectSlug_boardCode: { level, subjectSlug, boardCode },
          },
        }),
      ]);
      initialTopics = parseTopicalTopics(tq?.topics);
      schemeNodes = toSchemeNodes(parseRevisionTopics(scheme?.topics ?? rn?.topics));
    } catch {
      dbError = true;
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-foreground">
        Manage Topical Questions
      </h1>
      <p className="mt-1 text-sm text-secondary">
        Pick a level, subject and board. Sync the topic outline from revision
        notes, then add question sets (paper, mark scheme, model answers,
        video) to each subtopic.
      </p>

      <PaperTargetPicker
        basePath="/staff/topical-questions"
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
            <TopicalQuestionsEditor
              level={level}
              subjectSlug={subjectSlug}
              boardCode={boardCode}
              initialTopics={initialTopics}
              schemeNodes={schemeNodes}
            />
          ) : (
            <p className="mt-4 rounded-xl border border-white/10 bg-white/5 px-4 py-6 text-sm text-secondary">
              You need editor or admin access to change topical questions.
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
