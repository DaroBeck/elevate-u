import { validCourseRichText } from "./courseRichText";
import { examBoardsFor, levelLabels, resolveSubjectForLevel, type Level } from "./subjects";
import { courseResourceKinds, isCourseAttachmentUrl, toEmbedUrl, type CourseTopic } from "./course";

export function courseTarget(level: string, subjectSlug: string, boardCode: string) {
  if (!Object.hasOwn(levelLabels, level) || ![level, subjectSlug, boardCode].every(x => /^[a-z0-9][a-z0-9-]{0,99}$/.test(x))) return null;
  const subject = resolveSubjectForLevel(level as Level, subjectSlug);
  return subject && examBoardsFor(level as Level, subject).some(b => b.code === boardCode)
    ? {level, subjectSlug, boardCode} : null;
}

const title = (v: unknown) => typeof v === "string" && !!v.trim() && v.length <= 200;
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const list = (v: unknown, max: number): v is unknown[] => Array.isArray(v) && v.length <= max;

const objectives = (value: unknown) => value === undefined || (list(value, 30) && value.every(item => typeof item === "string" && item.length <= 350 && !!item.trim()));

export function validCourseDraft(value: unknown): value is CourseTopic[] {
  const ids = new Set<string>();
  function node(v: unknown): v is Record<string, unknown> {
    if (!object(v) || !title(v.title) || typeof v.id !== "string" || !/^[a-zA-Z0-9_-]{1,100}$/.test(v.id) || ids.has(v.id)) return false;
    ids.add(v.id); return true;
  }
  return list(value, 150) && value.every(t => node(t) && list(t.subtopics, 100) && t.subtopics.every(s =>
    node(s) && objectives(s.objectives) && validCourseRichText(s.richObjectives) && list(s.lessons, 100) && s.lessons.every(l => node(l) && l.id !== "course-description" && objectives(l.objectives) && validCourseRichText(l.richObjectives) && validCourseRichText(l.richDescription) &&
      (l.videoUrl === undefined || (typeof l.videoUrl === "string" && l.videoUrl.length <= 2048 && !!toEmbedUrl(l.videoUrl))) &&
      (l.description === undefined || (typeof l.description === "string" && l.description.length < 8000)) &&
      list(l.resources, 40) && l.resources.every(r => object(r) && title(r.label) && (r.kind === undefined || courseResourceKinds.some(kind => kind === r.kind)) && isCourseAttachmentUrl(r.url)))));
}
