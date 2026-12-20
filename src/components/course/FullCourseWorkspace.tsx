import Link from "next/link";
import { CourseView } from "./CourseView";
import { courseTarget } from "@/lib/courseEditorial";
import { getMembershipTier } from "@/lib/membership.server";
import { getDisplayCourse } from "@/lib/courseStore";
import { staffAdminModeActive } from "@/lib/staffAdminMode.server";
import { getPublishedFsmqCourse, ocrFsmqSpecificationPdf } from "@/lib/fsmqFullCoursePreview";
import { courseForViewer, flattenCourseLessons, type Course } from "@/lib/course";
import { getCourseOverview } from "@/lib/courseOverview";
import { buildBankOutline } from "@/lib/questionBank";
import { getBankSpecificationDetails } from "@/lib/questionBankSpecDetails";
import { courseTemplateFromSyllabus } from "@/lib/courseTemplate";
import type { StudySubject } from "@/lib/studyWorkspace";

export default async function FullCourseWorkspace({ courseKey, subjectName = "", boardName = "", studySubject, course }: {
  courseKey: string; subjectName?: string; boardName?: string; studySubject?: StudySubject; course?: Course;
}) {
  const [level, subject, board, extra] = courseKey.split("/");
  if (extra !== undefined || !level || !subject || !board) return null;
  if (!courseTarget(level, subject, board)) return null;

  const [content, canEdit, tier] = await Promise.all([course ?? getDisplayCourse(level, subject, board), staffAdminModeActive(), getMembershipTier()]);
  const published = content.topics.some(section => section.subtopics.some(chapter => chapter.title.trim() || chapter.lessons.length));
  const authored = published || Boolean(content.description?.trim());
  const lessonCount = flattenCourseLessons(content).length;
  const publicCourse = authored ? undefined : getPublishedFsmqCourse(courseKey);
  const locked = !canEdit && tier !== "master" && lessonCount > 0;
  const useTemplate = !publicCourse && (!published || locked);

  const variants = useTemplate ? getCourseOverview(level, subject, board) : undefined;
  const template = useTemplate ? courseTemplateFromSyllabus(
    buildBankOutline(variants, level, subject, board, await getBankSpecificationDetails(level, subject, board))) : undefined;
  const summary = variants?.length === 1 ? variants[0].summary : undefined;
  const display = template ? {...template.course, description: (!locked && content.description) || summary}
    : courseForViewer(publicCourse ?? content);
  const editQuery = new URLSearchParams({level, subject, board});
  return <>
    {canEdit && <Link className="mt-4 inline-block rounded-full border border-accent/40 px-4 py-2 text-sm font-semibold text-accent" href={`/staff/course?${editQuery}`}>Edit course in Admin View</Link>}
    <CourseView locked={locked} course={display} syllabus={template?.syllabus}
      courseTitle={publicCourse ? "OCR FSMQ Additional Maths" : undefined} showRecordingStatus={Boolean(publicCourse)}
      specificationPdf={publicCourse ? ocrFsmqSpecificationPdf : undefined} subjectName={subjectName} boardName={boardName} studySubject={studySubject} />
  </>;
}
