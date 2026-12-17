import { getCourseStudyOptions } from "@/lib/courseStudyOptions.server";
import type { Metadata } from "next";
import { parseRevisionTopics } from "@/lib/revisionNotes";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { can } from "@/lib/roles";
import { getStaffRole } from "@/lib/roles.server";
import { PaperTargetPicker } from "../past-papers/PaperTargetPicker";
import { RevisionNotesEditor } from "./RevisionNotesEditor";

export const metadata: Metadata = {
  title: "Manage Revision Notes | ElevateU Staff",
};

export default async function StaffRevisionNotesPage({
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

  let initialExamCode = "";
  let initialTopics: ReturnType<typeof parseRevisionTopics> = [];
  let dbError = false;
  if (hasTarget && isDatabaseConfigured) {
    try {
      const row = await prisma.revisionNoteSet.findUnique({
        where: {
          level_subjectSlug_boardCode: { level, subjectSlug, boardCode },
        },
      });
      initialExamCode = row?.examCode ?? "";
      initialTopics = parseRevisionTopics(row?.topics);
    } catch {
      dbError = true;
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-foreground">
        Manage Revision Notes
      </h1>
      <p className="mt-1 text-sm text-secondary">
        Pick a level, subject and board, then build the notes as Topics →
        Subtopics. The first subtopic is free; the rest need Silver membership.
      </p>

      <PaperTargetPicker
        basePath="/staff/revision-notes"
        initialLevel={level}
        initialSubject={subjectSlug}
        initialBoard={boardCode}
      />

      {!isDatabaseConfigured && (
        <p className="mt-4 rounded-xl border border-gold/30 bg-gold/5 px-4 py-3 text-sm text-secondary">
          A database isn&apos;t connected yet — set <code>DATABASE_URL</code> to
          enable saving notes.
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
            <RevisionNotesEditor
              level={level}
              subjectSlug={subjectSlug}
              boardCode={boardCode}
              initialExamCode={initialExamCode}
              initialTopics={initialTopics}
              noteOptions={await getCourseStudyOptions(level,subjectSlug,boardCode)}
            />
          ) : (
            <p className="mt-4 rounded-xl border border-white/10 bg-white/5 px-4 py-6 text-sm text-secondary">
              You need editor or admin access to change revision notes.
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
