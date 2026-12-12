import aqaGcseCatalog from "./paperArchives/gcse/aqa.json";
import ocrGcseCatalog from "./paperArchives/gcse/ocr.json";
import edexcelGcseCatalog from "./paperArchives/gcse/edexcel.json";
import wjecGcseCatalog from "./paperArchives/gcse/wjec.json";
import eduqasGcseCatalog from "./paperArchives/gcse/eduqas.json";
import type { SubjectPastPapers } from "./pastPapers";
import { aqaGcseBiology } from "./paperArchives/aqaGcseBiology";
import { ocrFsmq } from "./paperArchives/ocrFsmq";
import { aqaFurtherMaths } from "./paperArchives/aqaFurtherMaths";
import { wjecAdditionalMaths } from "./paperArchives/wjecAdditionalMaths";

// Papers are managed in the database via the staff back-office; this static
// map is kept as an optional fallback/seed source.
const pastPapers: Record<string, SubjectPastPapers> = {
  ...aqaGcseCatalog,
  ...ocrGcseCatalog,
  ...edexcelGcseCatalog,
  ...wjecGcseCatalog,
  ...eduqasGcseCatalog,
  "gcse/biology/aqa": aqaGcseBiology,
  "level-3/additional-maths/ocr": ocrFsmq,
  "level-2/further-maths/aqa": aqaFurtherMaths,
  "level-2/additional-maths/wjec": wjecAdditionalMaths,
};

export function getPastPapers(
  level: string,
  subjectSlug: string,
  boardCode: string,
): SubjectPastPapers | undefined {
  return pastPapers[`${level}/${subjectSlug}/${boardCode}`];
}
