import aqaAccessibility from "./paperArchives/addons/aqa-accessibility.json";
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

// A smaller enrichment manifest can add newly verified material without having to
// replace a board's existing archive. Existing score keys remain stable.
type Catalog = Readonly<Record<string, SubjectPastPapers>>;
const supplements: Catalog[] = [aqaAccessibility as Catalog];

export function mergePaperArchives(...archives: Array<SubjectPastPapers | undefined>): SubjectPastPapers | undefined {
  const active = archives.filter((archive): archive is SubjectPastPapers => Boolean(archive));
  if (active.length === 0) return undefined;
  if (active.length === 1) return active[0];
  const combined: SubjectPastPapers = { papers: [] };
  const seen = new Set<string>();
  for (const archive of active) {
    combined.source ??= archive.source;
    combined.legacySource ??= archive.legacySource;
    if (archive.variants?.length) {
      combined.variants = [...new Set([...(combined.variants ?? []), ...archive.variants])];
    }
    for (const paper of archive.papers) {
      const link = paper.questionPaper ?? paper.markScheme ?? paper.examinerReport;
      if (link && seen.has(link)) continue;
      if (link) seen.add(link);
      combined.papers.push(paper);
    }
  }
  return combined;
}

export function getPastPapers(
  level: string,
  subjectSlug: string,
  boardCode: string,
): SubjectPastPapers | undefined {
  const key = `${level}/${subjectSlug}/${boardCode}`;
  return mergePaperArchives(pastPapers[key], ...supplements.map((catalog) => catalog[key]));
}
