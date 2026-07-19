import type { Metadata } from "next";
import { parseRevisionTopics, type RnTopic } from "@/lib/revisionNotes";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { can } from "@/lib/roles";
import { getStaffRole } from "@/lib/roles.server";
import { PaperTargetPicker } from "../past-papers/PaperTargetPicker";
import { SchemeEditor } from "./SchemeEditor";

export const metadata: Metadata = {
  title: "Scheme of Work | ElevateU Staff",
};

export default async function StaffSchemePage({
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

  let initialTopics: RnTopic[] = [];
  let dbError = false;
  if (hasTarget && isDatabaseConfigured) {
    try {
      const key = {
        level_subjectSlug_boardCode: { level, subjectSlug, boardCode },
      };
      const scheme = await prisma.schemeSet.findUnique({ where: key });
      if (scheme?.topics) {
        initialTopics = parseRevisionTopics(scheme.topics);
      } else {
        // No scheme saved yet — seed it from existing revision-notes topics.
        const rn = await prisma.revisionNoteSet.findUnique({ where: key });
        initialTopics = parseRevisionTopics(rn?.topics);
      }
    } catch {
      dbError = true;
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-foreground">Scheme of Work</h1>
      <p className="mt-1 text-sm text-secondary">
        Set the topic &amp; subtopic structure once. This is the master — saving
        adds any new topics/subtopics into Revision Notes, Subject Mastery,
        Course and Topical Questions (keeping their content), and each editor can
        also &ldquo;Sync from scheme of work&rdquo; on its own.
      </p>

      <PaperTargetPicker
        basePath="/staff/scheme"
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
            <SchemeEditor
              level={level}
              subjectSlug={subjectSlug}
              boardCode={boardCode}
              initialTopics={initialTopics}
            />
          ) : (
            <p className="mt-4 rounded-xl border border-white/10 bg-white/5 px-4 py-6 text-sm text-secondary">
              You need editor or admin access to edit the scheme of work.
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
