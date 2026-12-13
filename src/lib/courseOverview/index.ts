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
import { aqaSixthFormOverviews } from "./aqa-sixth-form-overviews";
import { cambridgeAsA } from "./cambridgeAsA";
import { ocrGcseOverviews } from "./ocrGcse";
import { pearsonWave2 } from "./pearsonWave2";
import { vocationalScienceOverviews } from "./vocationalScience";
import { vocationalMathsOverviews } from "./vocationalMaths";
import ibScienceMaths from "./ib-sciences-maths.json";
import ibHumanities from "./ib-psychology-economics-history.json";
import apWave21 from "./ap-wave2-1.json";
import apWave22 from "./ap-wave2-2.json";
import apWave23 from "./ap-wave2-3.json";
import { cambridgeIgcseWave2 } from "./cambridgeIgcseWave2";
import { aqaOtherSixthFormOverviews } from "./aqa-other";
import { vocationalFoodOverviews } from "./vocationalFood";
import ibExtra from "./ib-extra.json";
import oxfordAqaWave2 from "./oxford-aqa-wave2.json";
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
  ...aqaSixthFormOverviews,
  ...cambridgeAsA,
  ...ocrGcseOverviews,
  ...pearsonWave2,
  ...vocationalMathsOverviews,
  ...vocationalScienceOverviews,
  ...ibScienceMaths,
  ...ibHumanities,
  ...apWave21,
  ...apWave22,
  ...apWave23,
  ...cambridgeIgcseWave2,
  ...aqaOtherSixthFormOverviews,
  ...oxfordAqaWave2,
  ...vocationalFoodOverviews,
  ...ibExtra,
};

export function getCourseOverview(level: string, subject: string, board: string): CourseOverviewVariant[] | undefined {
  return overviews[`${level}/${subject}/${board}`] ?? (level === "ib" ? getIbLanguageOverview(subject, board) : undefined);
}

export const courseOverviewExplicitRoutes = Object.keys(overviews);
