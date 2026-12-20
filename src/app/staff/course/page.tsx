import type { Metadata } from "next";
import { parseCourse, type Course } from "@/lib/course";
import { getFsmqCourseStarter } from "@/lib/fsmqFullCoursePreview";
import { parseRevisionTopics } from "@/lib/revisionNotes";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { toSchemeNodes, type SchemeNode } from "@/lib/schemeSync";
import { requireStaffResourceAdmin } from "@/lib/staffAdminMode.server";
import { courseTarget } from "@/lib/courseEditorial";
import { PaperTargetPicker } from "../past-papers/PaperTargetPicker";
import { CourseEditor } from "./CourseEditor";

export const metadata: Metadata = { title: "Manage Course | ElevateU Staff" };

export default async function StaffCoursePage({
  searchParams,
}: {
  searchParams: Promise<{ level?: string; subject?: string; board?: string }>;
}) {
  await requireStaffResourceAdmin(true);
  const sp = await searchParams;
  const level = (sp.level ?? "").trim();
  const subjectSlug = (sp.subject ?? "").trim();
  const boardCode = (sp.board ?? "").trim();
  const hasTarget = Boolean(courseTarget(level, subjectSlug, boardCode));

  let initialCourse: Course = {topics: []};
  let schemeNodes: SchemeNode[] = [];
  let dbError = false;
  let version = "new";
  if (hasTarget && isDatabaseConfigured) {
    try {
      const [course, scheme, rn] = await Promise.all([
        prisma.courseSet.findUnique({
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
      initialCourse = parseCourse(course?.topics);
      version = course?.updatedAt.toISOString() ?? "new";
      schemeNodes = toSchemeNodes(parseRevisionTopics(scheme?.topics ?? rn?.topics));
    } catch {
      dbError = true;
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-foreground">Manage Course</h1>
      <p className="mt-1 text-sm text-secondary">
        Pick a level, subject and board, then build the course as Sections → chapters → lessons. Each lesson has an embedded video and resources.
      </p>

      <PaperTargetPicker
        basePath="/staff/course"
        initialLevel={level}
        initialSubject={subjectSlug}
        initialBoard={boardCode}
      />

      {!isDatabaseConfigured && (
        <p className="mt-4 rounded-xl border border-gold/30 bg-gold/5 px-4 py-3 text-sm text-secondary">
          A database isn&apos;t connected yet — set <code>DATABASE_URL</code> to
          enable saving the course.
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
          {isDatabaseConfigured && !dbError ? (
            <CourseEditor
              key={`${level}/${subjectSlug}/${boardCode}/${version}`}
              version={version}
              level={level}
              subjectSlug={subjectSlug}
              boardCode={boardCode}
              initialCourse={initialCourse}
              starter={getFsmqCourseStarter(`${level}/${subjectSlug}/${boardCode}`)}
              schemeNodes={schemeNodes}
            />
          ) : (
            <p className="mt-4 rounded-xl border border-white/10 bg-white/5 px-4 py-6 text-sm text-secondary">
              The editor needs a working database before it can save or publish.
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
