import { getCourseStudyOptions } from "@/lib/courseStudyOptions.server";
import { emptySubjectDefaultOptions } from "@/lib/studySubjectDefaults";
import { examBoardsFor, resolveSubjectForLevel, type Level } from "@/lib/subjects";
import type { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  const path = request.nextUrl.searchParams.get("course") ?? "";
  if (path.length > 210 || !/^\/(?:gcse|igcse|o-level)\/[a-z0-9-]+\/[a-z0-9-]+$/.test(path)) return Response.json(emptySubjectDefaultOptions);
  const [, level, subject, board] = path.split("/");
  const name = resolveSubjectForLevel(level as Level, subject);
  if (!name || !examBoardsFor(level as Level, name).some(item => item.code === board)) {
    return Response.json(emptySubjectDefaultOptions, { status: 404 });
  }
  return Response.json(await getCourseStudyOptions(level, subject, board), {
    headers: { "Cache-Control": "public, max-age=300" },
  });
}
