import Link from "next/link";
import { CourseView } from "./CourseView";
import { courseTarget } from "@/lib/courseEditorial";
import { getMembershipTier } from "@/lib/membership.server";
import { getDisplayCourse } from "@/lib/courseStore";
import { staffAdminModeActive } from "@/lib/staffAdminMode.server";
import { getFsmqFullCoursePreview, ocrFsmqSpecificationPdf } from "@/lib/fsmqFullCoursePreview";
import { courseForViewer, type Course } from "@/lib/course";
import type { StudySubject } from "@/lib/studyWorkspace";

export default async function FullCourseWorkspace({ courseKey, subjectName = "", boardName = "", studySubject, course }: {
  courseKey: string; subjectName?: string; boardName?: string; studySubject?: StudySubject; course?: Course;
}) {
  const [level, subject, board, extra] = courseKey.split("/");
  if (extra !== undefined || !level || !subject || !board) return null;
  const target = courseTarget(level, subject, board);
  if (!target) return null;
  const [content, canEdit, tier] = await Promise.all([course ?? getDisplayCourse(level, subject, board), staffAdminModeActive(), getMembershipTier()]);
  const hasAuthoredCourse = Boolean(content.description?.trim()) || content.topics.some(topic =>
    topic.subtopics.some(chapter => chapter.title.trim() || chapter.lessons.length));
  const demo = !hasAuthoredCourse ? getFsmqFullCoursePreview(courseKey) : undefined;
  const locked = !canEdit && tier !== "master" && content.topics.some(t => t.subtopics.some(s => s.lessons.length));
  const editQuery = new URLSearchParams({level, subject, board});
  return <>
    {canEdit && <Link className="mt-4 inline-block rounded-full border border-accent/40 px-4 py-2 text-sm font-semibold text-accent" href={`/staff/course?${editQuery}`}>Edit course in Admin View</Link>}
    <CourseView locked={locked} course={locked ? {topics: []} : courseForViewer(demo ?? content, Boolean(demo))} preview={Boolean(demo)} specificationPdf={demo ? ocrFsmqSpecificationPdf : undefined} subjectName={subjectName} boardName={boardName} studySubject={studySubject} />
  </>;
}
