import { NextResponse } from "next/server";
import { getGradeBoundarySeries } from "@/lib/gradeBoundarySeries";
import { gradeRowsForCourse, suggestedGrades } from "@/lib/deskGrades";

import { getExactPastPapers } from "@/lib/paperCatalog";

export function GET(request: Request) {
  const path = new URL(request.url).searchParams.get("course") ?? "";
  const course = /^\/(gcse|igcse|o-level|as-level|a-level|ib|ap|level-2|level-3)\/([a-z0-9-]{1,110})\/([a-z0-9-]{1,55})$/.exec(path);
  if (!course) return NextResponse.json({error:"Invalid course"},{status:400});
  const series = getGradeBoundarySeries(course[1],course[2],course[3]);
  const rows = gradeRowsForCourse(path,series,getExactPastPapers(course[1],course[2],course[3])?.papers);
  const grades = rows.length ? [...new Set(rows.flatMap(row=>row.thresholds.map(([name])=>name)))] : suggestedGrades(path);
  return NextResponse.json({rows,grades},{headers:{"Cache-Control":"public, max-age=300"}});
}
