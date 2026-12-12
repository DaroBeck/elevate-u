import driveAuditAdditions from "./paperArchives/addons/official-gap-fixes.json";
import apPublic from "./paperArchives/addons/ap-public.json";
import ibSamples from "./paperArchives/addons/ib-public.json";
import { getIbAssessmentGuide } from "./paperArchives/ibAssessmentGuides";
import cambridgeIgcse from "./paperArchives/addons/cambridge-igcse.json";
import cambridgeOLevel from "./paperArchives/addons/cambridge-o-level.json";
import edexcelIgcse1 from "./paperArchives/addons/edexcel-igcse-1.json";
import edexcelIgcse2 from "./paperArchives/addons/edexcel-igcse-2.json";
import edexcelIgcse3 from "./paperArchives/addons/edexcel-igcse-3.json";
import oxfordAqaIgcse from "./paperArchives/addons/oxfordaqa-igcse.json";
import ocrGcseAdditions from "./paperArchives/addons/ocr-gcse.json";
import edexcelGcseAdditions from "./paperArchives/addons/edexcel-gcse.json";
import wjecGcseAdditions from "./paperArchives/addons/wjec-gcse.json";
import eduqasGcseAdditions from "./paperArchives/addons/eduqas-gcse.json";
import aqaAccessibility from "./paperArchives/addons/aqa-accessibility.json";
import aqaGcseCatalog from "./paperArchives/gcse/aqa.json";
import ocrGcseCatalog from "./paperArchives/gcse/ocr.json";
import edexcelGcseCatalog from "./paperArchives/gcse/edexcel.json";
import wjecGcseCatalog from "./paperArchives/gcse/wjec.json";
import eduqasGcseCatalog from "./paperArchives/gcse/eduqas.json";
import { pastPaperKey, type SubjectPastPapers } from "./pastPapers";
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
const supplements: Catalog[] = [aqaAccessibility as Catalog, ocrGcseAdditions as Catalog, edexcelGcseAdditions as Catalog, wjecGcseAdditions as Catalog, eduqasGcseAdditions as Catalog, cambridgeIgcse as Catalog, cambridgeOLevel as Catalog, edexcelIgcse1 as Catalog, edexcelIgcse2 as Catalog, edexcelIgcse3 as Catalog, oxfordAqaIgcse as Catalog, ibSamples as Catalog, apPublic as Catalog, driveAuditAdditions as Catalog];

export function mergePaperArchives(...archives: Array<SubjectPastPapers | undefined>): SubjectPastPapers | undefined {
  const active = archives.filter((archive): archive is SubjectPastPapers => Boolean(archive));
  if (active.length === 0) return undefined;
  if (active.length === 1) return active[0];
  const combined: SubjectPastPapers = { papers: [] };
  const duplicateUrls = new Set(active.flatMap((archive) => archive.duplicateQuestionPaperUrls ?? []));
  const seen = new Map<string, number>();
  const keys = new Set<string>();
  for (const archive of active) {
    combined.source ??= archive.source;
    combined.legacySource ??= archive.legacySource;
    combined.archiveNote ??= archive.archiveNote;
    if (archive.variants?.length) {
      combined.variants = [...new Set([...(combined.variants ?? []), ...archive.variants])];
    }
    for (const paper of archive.papers) {
      if (paper.questionPaper && duplicateUrls.has(paper.questionPaper)) continue;
      const link = paper.questionPaper ?? paper.markScheme ?? paper.examinerReport;
      const duplicate = link ? seen.get(link) : undefined;
      if (duplicate !== undefined) {
        const existing = combined.papers[duplicate];
        const extras = [...new Map([...(existing.extras ?? []), ...(paper.extras ?? [])].map((item) => [item.url, item])).values()];
        const material = paper.metadataCorrection || (paper.modified && !existing.modified) ? { ...existing, ...paper } : existing;
        combined.papers[duplicate] = {
          ...material, markScheme: existing.markScheme ?? paper.markScheme,
          examinerReport: existing.examinerReport ?? paper.examinerReport,
          ...(extras.length ? { extras } : {}),
        };
        keys.add(pastPaperKey(combined.papers[duplicate]));
        continue;
      }
      if (link) seen.set(link, combined.papers.length);
      const stable = pastPaperKey(paper);
      const entry = keys.has(stable) && link ? { ...paper, id: link } : paper;
      keys.add(pastPaperKey(entry));
      combined.papers.push(entry);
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
  return mergePaperArchives(pastPapers[key], ...supplements.map((catalog) => catalog[key])) ?? (level === "ib" ? getIbAssessmentGuide(subjectSlug, boardCode) : undefined);
}
