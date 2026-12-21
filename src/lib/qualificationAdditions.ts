import { isPausedQualification } from "./qualificationFamilies";
import { aeaMathematicsQualification } from "./aeaMathematics";
import { currentQualificationAdditions } from "./currentQualifications";
import data from "./paperArchives/qualification-catalog-additions.json";
import btecCurrentSuites from "./paperArchives/btec-current-suites.json";
import btecContinuingNationals from "./paperArchives/btec-continuing-nationals.json";

type AddedQualification = {
  level: string;
  subject: string;
  board: { code: string; name: string };
  docs: { label: string; url: string }[];
  source: string;
  syllabusCode?: string;
  format?: string;
  note?: string;
};

export const allQualificationAdditions: ReadonlyArray<AddedQualification> = [...currentQualificationAdditions, ...btecCurrentSuites, ...btecContinuingNationals, ...data, aeaMathematicsQualification];

export const deferredQualifications = allQualificationAdditions.filter(row => isPausedQualification(row.level, row.subject, row.board.code));
export const addedQualifications = allQualificationAdditions.filter(row => !isPausedQualification(row.level, row.subject, row.board.code));
