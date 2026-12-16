import { getCourseOverview } from "@/lib/courseOverview";
import { getSpecificationDocs } from "@/lib/specifications";
import { exactQualificationMatches, qualificationSearchCode, type CoursePickerSubject } from "@/lib/studyCoursePicker";
import { allSubjectsForLevel, examBoardsFor, levelLabels, OTHER_SUBJECTS_LABEL, slugify, subjectDisplayLabel, type Level } from "@/lib/subjects";
import type { NextRequest } from "next/server";

function qualificationCodes(level: Level, slug: string, board: string) {
  const specs = getCourseOverview(level, slug, board)?.map(({ code, name }) => ({ code, name })) ?? [];
  // For routes without an overview, only use codes stated by official document labels.
  if (!specs.length) {
    for (const doc of getSpecificationDocs(level, slug, board)) {
      const match = /^Specification\s+(?:[—–-]\s*)?([A-Z0-9]*\d[A-Z0-9]+)\b/i.exec(doc.label);
      if (match) specs.push({ code: match[1], name: doc.label });
    }
  }
  return Array.from(new Map(specs.filter(s => s.code).map(s => [s.code, s])).values());
}

const catalogue = new Map<Level, CoursePickerSubject[]>();
function forLevel(level: Level) {
  const cached = catalogue.get(level);
  if (cached) return cached;
  const subjects = allSubjectsForLevel(level).filter(name => name !== OTHER_SUBJECTS_LABEL).map(name => {
    const slug = slugify(name);
    return { slug, level, label: subjectDisplayLabel(level, name), boards: examBoardsFor(level, name).map(board => ({
      ...board, specifications: qualificationCodes(level, slug, board.code),
    })) };
  }).filter(subject => subject.boards.length > 0);
  catalogue.set(level, subjects);
  return subjects;
}

export function GET(request: NextRequest) {
  const requested = request.nextUrl.searchParams.get("level");
  if (requested && !Object.hasOwn(levelLabels, requested)) return Response.json([], { status: 400 });
  const subject = request.nextUrl.searchParams.get("subject");
  if (subject && (!requested || subject.length > 120 || !/^[a-z0-9-]+$/.test(subject))) return Response.json([], { status: 400 });
  const code = request.nextUrl.searchParams.get("code");
  if (code !== null && !qualificationSearchCode(code)) return Response.json([], { status: 400 });
  const levels = requested ? [requested as Level] : Object.keys(levelLabels) as Level[];
  const courses = levels.flatMap(forLevel).filter(row => !subject || row.slug === subject);
  return Response.json(code === null ? courses : exactQualificationMatches(courses, code), { headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=300" } });
}
