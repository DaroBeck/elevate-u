import { aqaGcseBiology, edexcelInternationalBiology } from "./biology";
import { aqaALevelHistory } from "./history";
import type { CourseOverviewVariant } from "./model";

const pilots = new Map<string, CourseOverviewVariant[]>([
  ["gcse/biology/aqa", aqaGcseBiology],
  ["igcse/biology/edexcel", edexcelInternationalBiology],
  ["a-level/history/aqa", aqaALevelHistory],
]);

export function getCourseOverview(level: string, subject: string, board: string): CourseOverviewVariant[] | undefined {
  return pilots.get(`${level}/${subject}/${board}`);
}
