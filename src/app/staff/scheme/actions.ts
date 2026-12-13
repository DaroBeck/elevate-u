"use server";

import { revalidatePath } from "next/cache";
import { parseCourseTopics, type CourseSubtopic } from "@/lib/course";
import { parseMasteryTopics, type MasterySubtopicT } from "@/lib/mastery";
import {
  parseRevisionTopics,
  type RnSubtopic,
  type RnTopic,
} from "@/lib/revisionNotes";
import { parseTopicalTopics, type TqSubtopic } from "@/lib/topicalQuestions";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { can } from "@/lib/roles";
import { getStaffRole } from "@/lib/roles.server";
import { describeSaveError } from "@/lib/saveError";
import { reconcileToScheme, toSchemeNodes } from "@/lib/schemeSync";

export type SchemeResult = { ok: boolean; message: string };

// Edit the topic/subtopic outline once and apply it verbatim everywhere: the
// Scheme of Work is the master, and every content type's structure is
// reconciled to exactly match it — same topics/subtopics/order — while carrying
// each existing subtopic's content (notes, questions, lessons, question sets)
// onto the matching node.
export async function saveSchemeAndSync(input: {
  level: string;
  subjectSlug: string;
  boardCode: string;
  topics: RnTopic[];
}): Promise<SchemeResult> {
  const role = await getStaffRole();
  if (!can(role, "edit")) {
    return { ok: false, message: "You don't have permission to edit topics." };
  }
  if (!isDatabaseConfigured) {
    return { ok: false, message: "Connect a database (set DATABASE_URL) first." };
  }

  const { level, subjectSlug, boardCode } = input;
  if (!level || !subjectSlug || !boardCode) {
    return { ok: false, message: "Pick a level, subject and board first." };
  }

  // Normalise the master (drop blank titles).
  const master = parseRevisionTopics(input.topics)
    .map((t) => ({
      ...t,
      title: t.title.trim(),
      subtopics: t.subtopics.filter((s) => s.title.trim() !== ""),
    }))
    .filter((t) => t.title !== "");

  const schemeNodes = toSchemeNodes(master);

  const where = {
    level_subjectSlug_boardCode: { level, subjectSlug, boardCode },
  };
  const base = { level, subjectSlug, boardCode };

  try {
    // 1) Scheme of Work — the master outline. Saved verbatim (this is the
    //    canonical source the other editors sync from).
    await prisma.schemeSet.upsert({
      where,
      update: { topics: master },
      create: { ...base, topics: master },
    });

    // 2) Reconcile all four content types to match the scheme verbatim,
    //    carrying each existing subtopic's content onto the matching node.
    const [rnRow, courseRow, masteryRow, tqRow] = await Promise.all([
      prisma.revisionNoteSet.findUnique({ where }),
      prisma.courseSet.findUnique({ where }),
      prisma.masterySet.findUnique({ where }),
      prisma.topicalQuestionSet.findUnique({ where }),
    ]);

    const rnTopics = reconcileToScheme(
      parseRevisionTopics(rnRow?.topics),
      schemeNodes,
      (id, title): RnSubtopic => ({ id, title, html: "" }),
      (id, title, subtopics) => ({ id, title, subtopics }),
    );
    const courseTopics = reconcileToScheme(
      parseCourseTopics(courseRow?.topics),
      schemeNodes,
      (id, title): CourseSubtopic => ({ id, title, lessons: [] }),
      (id, title, subtopics) => ({ id, title, subtopics }),
    );
    const masteryTopics = reconcileToScheme(
      parseMasteryTopics(masteryRow?.topics),
      schemeNodes,
      (id, title): MasterySubtopicT => ({ id, title, pages: [] }),
      (id, title, subtopics) => ({ id, title, subtopics }),
    );
    const tqTopics = reconcileToScheme(
      parseTopicalTopics(tqRow?.topics),
      schemeNodes,
      (id, title): TqSubtopic => ({ id, title, sets: [] }),
      (id, title, subtopics) => ({ id, title, subtopics }),
    );

    await Promise.all([
      prisma.revisionNoteSet.upsert({
        where,
        update: { topics: rnTopics },
        create: { ...base, topics: rnTopics },
      }),
      prisma.courseSet.upsert({
        where,
        update: { topics: courseTopics },
        create: { ...base, topics: courseTopics },
      }),
      prisma.masterySet.upsert({
        where,
        update: { topics: masteryTopics },
        create: { ...base, topics: masteryTopics },
      }),
      prisma.topicalQuestionSet.upsert({
        where,
        update: { topics: tqTopics },
        create: { ...base, topics: tqTopics },
      }),
    ]);

    for (const p of [
      "revision-notes",
      "course",
      "subject-mastery",
      "question-bank",
      "topic-practice",
      "scheme",
    ]) {
      revalidatePath(`/staff/${p}`);
    }
    revalidatePath(`/${level}/${subjectSlug}/${boardCode}`, "layout");

    const topicCount = master.length;
    const subCount = master.reduce((n, t) => n + t.subtopics.length, 0);
    return {
      ok: true,
      message: `Saved ${topicCount} topics / ${subCount} subtopics and synced to Revision Notes, Subject Mastery, Course and Topical Questions.`,
    };
  } catch (error) {
    return { ok: false, message: describeSaveError(error) };
  }
}
