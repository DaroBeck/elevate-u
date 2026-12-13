import { aqaGcseBiology, edexcelInternationalBiology } from "./biology";
import { aqaALevelHistory } from "./history";
import { apOverviews } from "./ap";
import { cambridgeOverviews } from "./cambridge";
import { courseOverviewsAqaGcse } from "./gcse-aqa-batch";
import { extraCourseOverviewsAqaGcse } from "./gcse-aqa-extra";
import { getIbLanguageOverview } from "./ibLanguages";
import { pearsonOverviews } from "./pearson";
import { aqaLevel2FurtherMathematics, ocrLevel3FsmqAdditionalMathematics, wjecLevel3Criminology } from "./verifiedLevel2And3";
import ukStem from "./uk-stem.json";
import type { CourseOverviewVariant } from "./model";

const overviews: Readonly<Record<string, CourseOverviewVariant[]>> = {
  "gcse/biology/aqa": aqaGcseBiology,
  "igcse/biology/edexcel": edexcelInternationalBiology,
  "a-level/history/aqa": aqaALevelHistory,
  "level-2/further-maths/aqa": aqaLevel2FurtherMathematics,
  "level-3/additional-maths/ocr": ocrLevel3FsmqAdditionalMathematics,
  "level-3/criminology/wjec": wjecLevel3Criminology,
  ...courseOverviewsAqaGcse,
  ...extraCourseOverviewsAqaGcse,
  ...apOverviews,
  ...cambridgeOverviews,
  ...pearsonOverviews,
  ...ukStem,
};

export function getCourseOverview(level: string, subject: string, board: string): CourseOverviewVariant[] | undefined {
  return overviews[`${level}/${subject}/${board}`] ?? (level === "ib" ? getIbLanguageOverview(subject, board) : undefined);
}

export const courseOverviewExplicitRoutes = Object.keys(overviews);
