import { aeaMathematicsQualification } from "./aeaMathematics";
import { currentQualificationAdditions } from "./currentQualifications";
import data from "./paperArchives/qualification-catalog-additions.json";

type AddedQualification = {
  level: string;
  subject: string;
  board: { code: string; name: string };
  docs: { label: string; url: string }[];
  source: string;
  syllabusCode?: string;
};

export const addedQualifications: ReadonlyArray<AddedQualification> = [...currentQualificationAdditions, ...data, aeaMathematicsQualification];
