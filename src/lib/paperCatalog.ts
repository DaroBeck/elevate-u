import pearsonInternationalGcseDec22 from "./paperArchives/addons/pearson-international-igcse-dec22.json";
import pearsonInternationalAsDec22 from "./paperArchives/addons/pearson-international-as-level-dec22.json";
import pearsonInternationalADec22 from "./paperArchives/addons/pearson-international-a-level-dec22.json";
import btecVerifiedPublicResourcesDec22 from "./paperArchives/addons/btec-verified-public-resources-dec22.json";
import tLevelNcfeDec22 from "./paperArchives/addons/t-level-ncfe-support-dec22.json";
import tLevelEngineeringDec22 from "./paperArchives/addons/t-level-engineering-dec22.json";
import tLevelPublicAssessments from "./paperArchives/addons/t-levels-public-assessments-20261220.json";
import { aeaMathematicsRoute } from "./aeaMathematics";
import aeaMathematicsPapers from "./paperArchives/aeaMathematics.json";
import { cataloguePaperEnrichments, fillVerifiedPaperAttachments } from "./paperArchives/catalogue-paper-enrichments";
import newCourses0 from "./paperArchives/addons/new-courses-aqa-1.json";
import newCourses1 from "./paperArchives/addons/new-courses-cambridge-1.json";
import newCourses2 from "./paperArchives/addons/new-courses-cambridge-variants-1.json";
import newCourses3 from "./paperArchives/addons/new-courses-ccea-1.json";
import newCourses4 from "./paperArchives/addons/new-courses-coursework-1.json";
import newCourses5 from "./paperArchives/addons/new-courses-ib-1.json";
import newCourses6 from "./paperArchives/addons/new-courses-made-for-wales-1.json";
import newCourses7 from "./paperArchives/addons/new-courses-ocr-cyber-1.json";
import newCourses8 from "./paperArchives/addons/new-courses-ocr-1.json";
import newCourses9 from "./paperArchives/addons/new-courses-oxfordaqa-1.json";
import newCourses10 from "./paperArchives/addons/new-courses-pearson-1.json";
import newCourses11 from "./paperArchives/addons/new-courses-wjec-qualifiers-1.json";
import newCourses12 from "./paperArchives/addons/new-courses-wjec-tech-1.json";
import sqaPastPapers from "./paperArchives/addons/sqa-past-papers.json";
import sqaSchoolOriginals from "./paperArchives/addons/scottish-school-originals.json";
import btecAccessibilityPacks from "./paperArchives/addons/btec-public-accessibility-packs-dec20.json";
import btecPublicPapers from "./paperArchives/addons/btec-public-papers-dec20.json";
import sqaStudySupport from "./paperArchives/addons/scottish-official-study-support-dec21.json";
import sqaSpecimensAndReports from "./paperArchives/addons/scottish-current-specimens-and-reports-20261220.json";
import { addedQualifications } from "./qualificationAdditions";
import { slugify } from "./subjects";
import asa0 from "./paperArchives/addons/asa-aqa-1.json";
import asa1 from "./paperArchives/addons/asa-aqa-2.json";
import asa2 from "./paperArchives/addons/asa-aqa-3.json";
import asa3 from "./paperArchives/addons/asa-ocr-1.json";
import asa4 from "./paperArchives/addons/asa-ocr-2.json";
import asa5 from "./paperArchives/addons/asa-ocr-3.json";
import asa6 from "./paperArchives/addons/asa-cambridge-1.json";
import asa7 from "./paperArchives/addons/asa-wjec-1.json";
import asa8 from "./paperArchives/addons/asa-eduqas-1.json";
import asa9 from "./paperArchives/addons/asa-edexcel-1.json";
import asa10 from "./paperArchives/addons/asa-edexcel-2.json";
import asa11 from "./paperArchives/addons/asa-edexcel-ial-1.json";
import asa12 from "./paperArchives/addons/asa-edexcel-ial-2.json";
import { examBoardsFor, resolveSubjectForLevel } from "./subjects";
import driveAuditAdditions from "./paperArchives/addons/official-gap-fixes.json";
import ocrAsComputing2017 from "./paperArchives/addons/ocr-as-computer-science-2017.json";
import ocrMei2013 from "./paperArchives/addons/ocr-mei-2013-official.json";
import cambridgeLegacyVerified from "./paperArchives/addons/cambridge-legacy-verified.json";
import historicalCambridgeExams from "./paperArchives/addons/cambridge-historical-exams.json";
import cceaClearedExams from "./paperArchives/addons/ccea-cleared-exams.json";
import ocrLegacyBiologyComputerScience from "./paperArchives/addons/ocr-legacy-biocs-official.json";
import ocrLegacyConfirmedAttachments from "./paperArchives/addons/ocr-legacy-biology-enrichments.json";
import aqaAppliedPublicExams from "./paperArchives/addons/aqa-applied-general-public.json";
import legacyAqaArchive from "./paperArchives/addons/legacy-aqa-fep.json";
// Exam-board PDFs gathered from tryplumi.app that the board archives above lack.
import plumiAdditions from "./paperArchives/addons/plumi-additions.json";
// Listening recordings: board files, Pearson ZIPs joined into one track, and
// full papers rebuilt from per-question clips, all served from the R2 mirror.
import aqaLegacyListeningTranscripts from "./paperArchives/addons/aqa-legacy-listening-transcripts.json";
import listeningAudio from "./paperArchives/addons/listening-audio.json";
// Board-original copies (unaltered AQA/OCR PDFs, found on freeexampapers.com)
// of papers whose only Plumi copy carried a revision site's watermark.
import recoveredOriginals from "./paperArchives/addons/recovered-originals.json";
import sameFileAliases from "./paperArchives/same-file-aliases.json";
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
import wjecGcseLegacyReports from "./paperArchives/addons/wjec-gcse-legacy-reports.json";
import { fillWjecGcseMathsLegacyReports } from "./paperArchives/wjecGcseMathsLegacyReports";
import eduqasGcseAdditions from "./paperArchives/addons/eduqas-gcse.json";
import aqaAccessibility from "./paperArchives/addons/aqa-accessibility.json";
import aqaGcseCatalog from "./paperArchives/gcse/aqa.json";
import ocrGcseCatalog from "./paperArchives/gcse/ocr.json";
import edexcelGcseCatalog from "./paperArchives/gcse/edexcel.json";
import wjecGcseCatalog from "./paperArchives/gcse/wjec.json";
import eduqasGcseCatalog from "./paperArchives/gcse/eduqas.json";
import aqaLegacySpeaking from "./paperArchives/addons/aqa-legacy-speaking.json";
import aqaLegacyModernLanguageModified from "./paperArchives/addons/aqa-legacy-modern-language-modified.json";
import aqaPhysicsLegacySpecimens from "./paperArchives/addons/aqa-physics-legacy-verified.json";
import aqaBiologyLegacySpecial from "./paperArchives/addons/aqa-biology-legacy-special.json";
import verifiedLegacyDocuments from "./paperArchives/addons/free-exam-papers-legacy-papers.json";
import pearsonEarlyInternational from "./paperArchives/addons/pearson-gcse-international-legacy.json";
import pearsonPreReform from "./paperArchives/addons/pearson-gcse-pre-reform-papers.json";
import pearsonPreReformGceBackfill from "./paperArchives/addons/pearson-gce-2008-publisher-backfill.json";
import pearsonPreReformBackfill from "./paperArchives/addons/pearson-gcse-pre-reform-publisher-backfill.json";
import pearsonGcseLegacyMaths from "./paperArchives/addons/pearson-gcse-legacy-maths.json";
import { mergeVerifiedLegacyDocuments } from "./paperArchives/mergeLegacyDocuments";
import { addPearsonLegacySubject, hasPearsonLegacySubject } from "./paperArchives/pearsonLegacySubject";
import { addPearsonModularMaths, isPearsonModularMathArchive } from "./paperArchives/pearsonModularMaths";
import { pastPaperKey, placeLegacyPapers, type PastPaper, type SubjectPastPapers } from "./pastPapers";
import { aqaGcseBiology } from "./paperArchives/aqaGcseBiology";
import { ocrFsmq } from "./paperArchives/ocrFsmq";
import { ocrFoundations, ocrFoundationsArchive } from "./paperArchives/ocrFsmqRoutes";
import { aqaFurtherMaths } from "./paperArchives/aqaFurtherMaths";
import { wjecAdditionalMaths } from "./paperArchives/wjecAdditionalMaths";
import { addVerifiedTimings } from "./paperArchives/verifiedPaperTimings";

// Papers are managed in the database via the staff back-office; this static
// map is kept as an optional fallback/seed source.
const pastPapers: Record<string, SubjectPastPapers> = {
  [aeaMathematicsRoute]: aeaMathematicsPapers as SubjectPastPapers,
  ...aqaGcseCatalog,
  ...ocrGcseCatalog,
  ...edexcelGcseCatalog,
  ...wjecGcseCatalog,
  ...eduqasGcseCatalog,
  "gcse/biology/aqa": aqaGcseBiology,
  "level-3/additional-maths/ocr": ocrFsmq,
  [ocrFoundations.slice(1)]: ocrFoundationsArchive,
  "level-2/further-maths/aqa": aqaFurtherMaths,
  "level-2/additional-maths/wjec": wjecAdditionalMaths,
};

// A smaller enrichment manifest can add newly verified material without having to
// replace a board's existing archive. Existing score keys remain stable.
type Catalog = Readonly<Record<string, SubjectPastPapers>>;
const supplements: Catalog[] = [tLevelPublicAssessments as Catalog, tLevelEngineeringDec22 as Catalog, tLevelNcfeDec22 as Catalog, btecVerifiedPublicResourcesDec22 as Catalog, pearsonInternationalGcseDec22 as Catalog, pearsonInternationalAsDec22 as Catalog, pearsonInternationalADec22 as Catalog, newCourses0 as Catalog, newCourses1 as Catalog, newCourses2 as Catalog, newCourses3 as Catalog, newCourses4 as Catalog, newCourses5 as Catalog, newCourses6 as Catalog, newCourses7 as Catalog, newCourses8 as Catalog, newCourses9 as Catalog, newCourses10 as Catalog, newCourses11 as Catalog, newCourses12 as Catalog, sqaPastPapers as Catalog, sqaSpecimensAndReports as Catalog, sqaStudySupport as Catalog, btecPublicPapers as Catalog, btecAccessibilityPacks as Catalog, asa0 as Catalog, asa1 as Catalog, asa2 as Catalog, asa3 as Catalog, asa4 as Catalog, asa5 as Catalog, asa6 as Catalog, asa7 as Catalog, asa8 as Catalog, asa9 as Catalog, asa10 as Catalog, asa11 as Catalog, asa12 as Catalog, aqaAccessibility as Catalog, aqaBiologyLegacySpecial as Catalog, aqaLegacySpeaking as Catalog, aqaLegacyModernLanguageModified as Catalog, aqaPhysicsLegacySpecimens as Catalog, ocrGcseAdditions as Catalog, edexcelGcseAdditions as Catalog, wjecGcseAdditions as Catalog, wjecGcseLegacyReports as Catalog, eduqasGcseAdditions as Catalog, cambridgeIgcse as Catalog, cambridgeOLevel as Catalog, cataloguePaperEnrichments, edexcelIgcse1 as Catalog, edexcelIgcse2 as Catalog, edexcelIgcse3 as Catalog, oxfordAqaIgcse as Catalog, ibSamples as Catalog, apPublic as Catalog, driveAuditAdditions as Catalog, ocrMei2013 as Catalog, ocrAsComputing2017 as Catalog, cambridgeLegacyVerified as Catalog, historicalCambridgeExams as Catalog, cceaClearedExams as Catalog, ocrLegacyBiologyComputerScience as Catalog, ocrLegacyConfirmedAttachments as Catalog, aqaAppliedPublicExams as Catalog, recoveredOriginals as Catalog, plumiAdditions as Catalog, listeningAudio as Catalog, aqaLegacyListeningTranscripts as Catalog, legacyAqaArchive as Catalog];

// Question-paper links whose file is byte-for-byte the same as another
// listed paper's (one paper reached through two links, e.g. a board's link and
// a Plumi copy, or an old and a new board address). Each maps to the link kept.
const sameFile: Record<string, string> = sameFileAliases;

export function mergePaperArchives(...archives: Array<SubjectPastPapers | undefined>): SubjectPastPapers | undefined {
  const active = archives.filter((archive): archive is SubjectPastPapers => Boolean(archive));
  if (active.length === 0) return undefined;
  if (active.length === 1 && !active[0].papers.some((paper) => paper.questionPaper && sameFile[paper.questionPaper])) return active[0];
  const combined: SubjectPastPapers = { papers: [] };
  const duplicateUrls = new Set(active.flatMap((archive) => archive.duplicateQuestionPaperUrls ?? []));
  const seen = new Map<string, number>();
  const keys = new Set<string>();
  const aliased = new Set<number>();
  for (const archive of active) {
    combined.source ??= archive.source;
    combined.legacySource ??= archive.legacySource;
    combined.archiveNote ??= archive.archiveNote;
    if (archive.legacySpecs?.length) {
      combined.legacySpecs = [...new Map([...(combined.legacySpecs ?? []), ...archive.legacySpecs].map(spec => [spec.id, spec])).values()];
    }
    if (archive.collections?.length) {
      combined.collections = [...new Map([...(combined.collections ?? []), ...archive.collections].map(link => [link.url, link])).values()];
    }
    if (archive.variants?.length) {
      combined.variants = [...new Set([...(combined.variants ?? []), ...archive.variants])];
    }
    for (const listed of archive.papers) {
      if (listed.questionPaper && duplicateUrls.has(listed.questionPaper)) continue;
      const kept = listed.questionPaper ? sameFile[listed.questionPaper] : undefined;
      const paper = kept ? { ...listed, questionPaper: kept } : listed;
      const link = paper.questionPaper ?? paper.markScheme ?? paper.examinerReport;
      const duplicate = link ? seen.get(link) : undefined;
      if (duplicate !== undefined) {
        const existing = combined.papers[duplicate];
        const extras = [...new Map([...(existing.extras ?? []), ...(paper.extras ?? [])].map((item) => [item.url, item])).values()];
        // The listing whose own link was kept describes the paper; the other only fills gaps.
        const preferIncoming = aliased.has(duplicate) && !kept;
        if (preferIncoming) aliased.delete(duplicate);
        const [main, other] = preferIncoming ? [paper, existing] : [existing, paper];
        const material = preferIncoming ? main : paper.metadataCorrection || (paper.modified && !existing.modified) ? { ...existing, ...paper } : existing;
        combined.papers[duplicate] = {
          ...material, markScheme: main.markScheme ?? other.markScheme,
          examinerReport: main.examinerReport ?? other.examinerReport,
          ...(extras.length ? { extras } : {}),
        };
        keys.add(pastPaperKey(combined.papers[duplicate]));
        continue;
      }
      if (kept) aliased.add(combined.papers.length);
      if (link) seen.set(link, combined.papers.length);
      const stable = pastPaperKey(paper);
      const entry = keys.has(stable) && link ? { ...paper, id: link } : paper;
      keys.add(pastPaperKey(entry));
      combined.papers.push(entry);
    }
  }
  return combined;
}

export function supportsAsArchive(subjectSlug: string, boardCode: string): boolean {
  const subject = resolveSubjectForLevel("as-level", subjectSlug);
  return Boolean(subject && examBoardsFor("as-level", subject).some((board) => board.code === boardCode));
}

export function tagPaperQualification(archive: SubjectPastPapers | undefined, level: string): SubjectPastPapers | undefined {
  if (!archive || (level !== "as-level" && level !== "a-level")) return archive;
  return {
    ...archive,
    papers: archive.papers
      .filter((paper) => level !== "as-level" || paper.qualificationLevel !== "a-level")
      .map((paper) => ({ ...paper, qualificationLevel: paper.qualificationLevel ?? level })),
  };
}

export function combineALevelArchives(full: SubjectPastPapers | undefined, as: SubjectPastPapers | undefined): SubjectPastPapers | undefined {
  if (!as?.papers.length) return full;
  // A shared component is shown once, under AS, rather than advertised as an
  // extra A-level-only paper. The A-level qualification source remains primary.
  const result = mergePaperArchives(as, full);
  if (!result) return result;
  return {
    ...result,
    source: full?.source ?? as.source,
    legacySource: full?.legacySource ?? as.legacySource,
    legacySpecs: result.legacySpecs,
    archiveNote: full?.archiveNote && full.papers.length
      ? full.archiveNote
      : full?.papers.length
        ? "This page includes both AS and A Level materials where the board publishes them."
        : "Public AS papers are linked below. No separate A Level papers are linked here yet.",
  };
}

// Ofqual lists these former AQA AS specifications as withdrawn in August 2021.
const withdrawnAqaAS = new Set(["accounting", "art-and-design", "design-and-technology", "drama-and-theatre", "english-language-and-literature", "law", "media-studies", "music", "physical-education"]);
 
export function getExactPastPapers(
  level: string,
  subjectSlug: string,
  boardCode: string,
): SubjectPastPapers | undefined {
  const key = `${level}/${subjectSlug}/${boardCode}`;
  const base = mergePaperArchives(pastPapers[key], ...supplements.map((catalog) => catalog[key]), (sqaSchoolOriginals as Catalog)[key]);
  const legacyDocuments = (verifiedLegacyDocuments as Readonly<Record<string, PastPaper[]>>)[key];
  const earlyPearson = (pearsonEarlyInternational as Readonly<Record<string, readonly PastPaper[]>>)[key];
  const verified = key === "gcse/mathematics/edexcel"
    ? [...(legacyDocuments ?? []), ...pearsonGcseLegacyMaths]
    : earlyPearson ? [...(legacyDocuments ?? []), ...earlyPearson] : legacyDocuments;
  const preReform = (pearsonPreReform as Readonly<Record<string, readonly PastPaper[]>>)[key];
  const preReformBackfill = (pearsonPreReformBackfill as Readonly<Record<string, readonly PastPaper[]>>)[key];
  const preReformGce = (pearsonPreReformGceBackfill as Readonly<Record<string, readonly PastPaper[]>>)[key];
  const officialLegacy = mergeVerifiedLegacyDocuments(base, [...(verified ?? []), ...(preReform ?? []), ...(preReformBackfill ?? []), ...(preReformGce ?? [])]);
  const fullKey = level === "as-level" && isPearsonModularMathArchive(key) ? `a-level/${subjectSlug}/${boardCode}` : undefined;
  const fullFallback = fullKey ? mergePaperArchives(pastPapers[fullKey], ...supplements.map((catalog) => catalog[fullKey])) : undefined;
  const enrichedArchive = fillVerifiedPaperAttachments(key, addVerifiedTimings(key, addPearsonModularMaths(key, officialLegacy && placeLegacyPapers(officialLegacy), fullFallback)));
  const archive = key === "gcse/mathematics/wjec" && enrichedArchive
    ? fillWjecGcseMathsLegacyReports(enrichedArchive) : enrichedArchive;
  if (archive && level === "as-level" && boardCode === "aqa" && withdrawnAqaAS.has(subjectSlug)) {
    archive.archiveNote = "AQA withdrew this AS qualification in 2021. No public question-paper PDFs were verified for it. The separate A Level archive is linked below.";
  }
  if (archive && level === "gcse" && boardCode === "aqa" && ["french", "german", "spanish"].includes(subjectSlug)) {
    archive.archiveNote = archive.papers.some(paper => paper.legacy)
      ? "AQA removed its public legacy question papers on 1 December 2026. The older papers listed here are archived copies of AQA's original files."
      : "AQA removed public legacy question papers on 1 December 2026. The current specimen resources remain available.";
  }
  const added = addedQualifications.find(row =>
    row.level === level && slugify(row.subject) === subjectSlug && row.board.code === boardCode);
  if (!archive && added) return {
    papers: [],
    source: { label: "Official qualification resources", url: added.source },
    archiveNote: "No public exam papers are linked here yet. See the official qualification resources for released materials or specimen assessments.",
  };
  const subjectLegacyFullKey = level === "as-level" && hasPearsonLegacySubject(key)
    ? `a-level/${subjectSlug}/${boardCode}` : undefined;
  const subjectLegacyFull = subjectLegacyFullKey
    ? mergePaperArchives(pastPapers[subjectLegacyFullKey], ...supplements.map(catalog => catalog[subjectLegacyFullKey]))
    : undefined;
  const withLegacySubject = addPearsonLegacySubject(key, archive, subjectLegacyFull);
  return tagPaperQualification(withLegacySubject, level) ?? (level === "ib" ? getIbAssessmentGuide(subjectSlug, boardCode) : undefined);
}

export function getPastPapers(level: string, subjectSlug: string, boardCode: string): SubjectPastPapers | undefined {
  const exact = getExactPastPapers(level, subjectSlug, boardCode);
  return level === "a-level" && supportsAsArchive(subjectSlug, boardCode)
    ? combineALevelArchives(exact, getExactPastPapers("as-level", subjectSlug, boardCode))
    : exact;
}

// Every level/subject/board route that has a static archive (used by the
// R2 mirroring script to find every official file).
export function listCatalogueRoutes(): string[] {
  return [...new Set([...Object.keys(pastPapers), ...supplements.flatMap((catalog) => Object.keys(catalog))])].sort();
}
