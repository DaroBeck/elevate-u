import { isNonEnglishMedium, level3SubjectPriority } from "./qualificationFamilies";
import { isRetiredQualification } from "./currentQualifications";
import { addedQualifications } from "./qualificationAdditions";
import { findIbNamedLanguage, ibNamedLanguageGroups } from "./ibLanguageRoutes";
import { isScottishLevel, sqaBoard, sqaSubjectsFor } from "./sqaCourses";

export type Level =
  | "gcse"
  | "igcse"
  | "o-level"
  | "as-level"
  | "a-level"
  | "ib"
  | "ap"
  | "level-2"
  | "level-3"
  | "national-5"
  | "higher"
  | "advanced-higher";

export type ExamBoard = {
  code: string;
  name: string;
};

export const levelLabels: Record<Level, string> = {
  gcse: "GCSE",
  igcse: "IGCSE",
  "o-level": "Cambridge O Level",
  "as-level": "AS Level",
  "a-level": "A Level",
  ib: "IB",
  ap: "AP",
  "level-2": "Level 2",
  "level-3": "Level 3",
  "national-5": "National 5",
  higher: "Higher",
  "advanced-higher": "Advanced Higher",
};

// Exam boards available per level. "Additional Maths" is offered on every
// level alongside the standard boards below.
export const examBoardsByLevel: Record<Level, ExamBoard[]> = {
  gcse: [
    { code: "aqa", name: "AQA" },
    { code: "edexcel", name: "Edexcel" },
    { code: "ocr", name: "OCR" },
    { code: "wjec", name: "WJEC" },
    { code: "eduqas", name: "Eduqas" },
  ],
  igcse: [
    { code: "cambridge", name: "Cambridge" },
    { code: "edexcel", name: "Edexcel" },
    { code: "oxfordaqa", name: "OxfordAQA" },
  ],
  "o-level": [{ code: "cambridge", name: "Cambridge" }],
  "as-level": [
    { code: "aqa", name: "AQA" },
    { code: "edexcel", name: "Edexcel" },
    { code: "edexcel-ial", name: "Edexcel International" },
    { code: "ocr", name: "OCR" },
    { code: "wjec", name: "WJEC" },
    { code: "eduqas", name: "Eduqas" },
    { code: "cambridge", name: "Cambridge" },
  ],
  "a-level": [
    { code: "aqa", name: "AQA" },
    { code: "edexcel", name: "Edexcel" },
    { code: "edexcel-ial", name: "Edexcel International" },
    { code: "ocr", name: "OCR" },
    { code: "wjec", name: "WJEC" },
    { code: "eduqas", name: "Eduqas" },
    { code: "cambridge", name: "Cambridge" },
  ],
  ib: [{ code: "ib", name: "International Baccalaureate" }],
  ap: [{ code: "collegeboard", name: "College Board" }],
  "level-2": [
    { code: "aqa", name: "AQA" },
    { code: "wjec", name: "WJEC" },
  ],
  "level-3": [
    { code: "ocr", name: "OCR" },
    { code: "wjec", name: "WJEC" },
  ],
  "national-5": [sqaBoard],
  higher: [sqaBoard],
  "advanced-higher": [sqaBoard],
};

// Boards confirmed NOT to offer a given subject at a given level — e.g. AQA
// doesn't do GCSE Latin, so "aqa" is excluded there and no longer shows as a
// board option for it. Keyed by "level/subject-slug" -> excluded board
// codes. This is an exclude list, not an include list: we only add an entry
// once we've confirmed a specific board doesn't offer that subject — we
// don't assert which of the *remaining* boards do, since that would need
// separately verifying each of them too.

// Every non-Cambridge board at AS/A Level — excluding all of these leaves a
// subject as Cambridge-only.
const ONLY_CAMBRIDGE_ASA = ["aqa", "edexcel", "ocr", "wjec"];

// Welsh Language / Welsh Second Language are WJEC-only qualifications
// (Eduqas is curated out separately); excluding every other board leaves
// WJEC as the sole option.
const ONLY_WJEC_GCSE = ["aqa", "edexcel", "ocr"];
const ONLY_WJEC_ASA = ["aqa", "edexcel", "ocr", "cambridge"];

const excludedBoardsForSubject: Partial<Record<string, string[]>> = {
  // GCSE — confirmed against AQA's official subject index.
  "gcse/latin": ["aqa"],
  "gcse/ancient-history": ["aqa"],
  "gcse/astronomy": ["aqa"],
  "gcse/biblical-hebrew": ["aqa"],
  "gcse/built-environment": ["aqa"],
  "gcse/classical-civilisation": ["aqa"],
  "gcse/classical-greek": ["aqa"],
  "gcse/digital-technology": ["aqa"],
  "gcse/electronics": ["aqa"],
  "gcse/film-studies": ["aqa"],
  "gcse/geology": ["aqa"],
  "gcse/greek": ["aqa"],
  "gcse/gujarati": ["aqa"],
  "gcse/information-and-communication-technology": ["aqa"],
  "gcse/japanese": ["aqa"],
  "gcse/persian": ["aqa"],
  "gcse/russian": ["aqa"],
  "gcse/turkish": ["aqa"],
  "gcse/welsh-language": ONLY_WJEC_GCSE,
  "gcse/welsh-second-language": ONLY_WJEC_GCSE,

  // A Level — confirmed against AQA's official subject index.
  "a-level/latin": ["aqa"],
  "a-level/greek": ["aqa"],
  "a-level/japanese": ["aqa"],
  "a-level/portuguese": ["aqa"],
  "a-level/russian": ["aqa"],
  "a-level/turkish": ["aqa"],
  "a-level/welsh-language": ONLY_WJEC_ASA,
  "a-level/welsh-second-language": ONLY_WJEC_ASA,
  "a-level/music-technology": ["aqa"],
  "a-level/history-of-art": ["aqa"],

  // Edexcel has no domestic AS/A Level Computer Science (GCSE and
  // International GCSE only; an International A Level starts 2026).
  "as-level/computer-science": ["edexcel"],
  "a-level/computer-science": ["edexcel"],

  // Cambridge International AS/A Level-only subjects — restricted to
  // Cambridge (the domestic AQA/Edexcel/OCR/WJEC boards don't offer these,
  // or we haven't verified they do). Relax as other boards are swept.
  "as-level/biblical-studies": ONLY_CAMBRIDGE_ASA,
  "a-level/biblical-studies": ONLY_CAMBRIDGE_ASA,
  "as-level/classical-studies": ONLY_CAMBRIDGE_ASA,
  "a-level/classical-studies": ONLY_CAMBRIDGE_ASA,
  "as-level/digital-media-and-design": ONLY_CAMBRIDGE_ASA,
  "a-level/digital-media-and-design": ONLY_CAMBRIDGE_ASA,
  "as-level/english-general-paper": ONLY_CAMBRIDGE_ASA,
  "as-level/environmental-management": ONLY_CAMBRIDGE_ASA,
  "as-level/european-history": ONLY_CAMBRIDGE_ASA,
  "a-level/european-history": ONLY_CAMBRIDGE_ASA,
  "as-level/global-perspectives-and-research": ONLY_CAMBRIDGE_ASA,
  "a-level/global-perspectives-and-research": ONLY_CAMBRIDGE_ASA,
  "as-level/hinduism": ONLY_CAMBRIDGE_ASA,
  "a-level/hinduism": ONLY_CAMBRIDGE_ASA,
  "as-level/information-technology": ONLY_CAMBRIDGE_ASA,
  "a-level/information-technology": ONLY_CAMBRIDGE_ASA,
  "as-level/islamic-studies": ONLY_CAMBRIDGE_ASA,
  "a-level/islamic-studies": ONLY_CAMBRIDGE_ASA,
  "as-level/marine-science": ONLY_CAMBRIDGE_ASA,
  "a-level/marine-science": ONLY_CAMBRIDGE_ASA,
  "as-level/thinking-skills": ONLY_CAMBRIDGE_ASA,
  "a-level/thinking-skills": ONLY_CAMBRIDGE_ASA,
  "as-level/travel-and-tourism": ONLY_CAMBRIDGE_ASA,
  "a-level/travel-and-tourism": ONLY_CAMBRIDGE_ASA,

  // IGCSE — not on Cambridge International's official IGCSE subject list
  // (these are Edexcel International GCSE subjects, or withdrawn at CIE).
  "igcse/further-pure-mathematics": ["cambridge"],
  "igcse/english-language-b": ["cambridge"],
  "igcse/digital-and-information-technology": ["cambridge"],
  "igcse/science-single-award": ["cambridge"],
  "igcse/bangla": ["cambridge"],
  "igcse/bangladesh-studies": ["cambridge"],
  "igcse/greek-as-a-first-language": ["cambridge"],
  "igcse/human-biology": ["cambridge"],
  "igcse/islamic-studies": ["cambridge"],
  "igcse/media-studies": ["cambridge"],
  // Not on Cambridge International's IGCSE subject index (Edexcel-only, or
  // only offered at O Level).
  "igcse/sinhala": ["cambridge"],
  "igcse/tamil": ["cambridge"],

  // AS Level — same, where the subject also appears there.
  "as-level/latin": ["aqa"],
  "as-level/greek": ["aqa"],
  "as-level/welsh-language": ONLY_WJEC_ASA,
  "as-level/welsh-second-language": ONLY_WJEC_ASA,

  // AQA doesn't offer these at all (Arabic / Health & Social Care), or only at
  // GCSE not AS/A (community-language A-levels like Chinese/Italian/Urdu are
  // Pearson's; AQA has no AS/A Electronics/Film/Geology/Statistics/Politics-
  // under-this-name). Confirmed against AQA's subject index.
  "gcse/arabic": ["aqa"],
  "gcse/health-and-social-care-and-children-s-care-play-learning-and-development":
    ["aqa"],
  "as-level/ancient-history": ["aqa"],
  "a-level/ancient-history": ["aqa"],
  "as-level/arabic": ["aqa"],
  "a-level/arabic": ["aqa"],
  "as-level/built-environment": ["aqa"],
  "a-level/built-environment": ["aqa"],
  "as-level/chinese": ["aqa"],
  "a-level/chinese": ["aqa"],
  "as-level/classical-civilisation": ["aqa"],
  "a-level/classical-civilisation": ["aqa"],
  "as-level/classical-greek": ["aqa"],
  "a-level/classical-greek": ["aqa"],
  "as-level/digital-technology": ["aqa"],
  "a-level/digital-technology": ["aqa"],
  "as-level/electronics": ["aqa"],
  "a-level/electronics": ["aqa"],
  "as-level/film-studies": ["aqa"],
  "a-level/film-studies": ["aqa"],
  "as-level/geology": ["aqa"],
  "a-level/geology": ["aqa"],
  "as-level/government-and-politics": ["aqa"],
  "a-level/government-and-politics": ["aqa"],
  "as-level/italian": ["aqa"],
  "a-level/italian": ["aqa"],
  "as-level/statistics": ["aqa"],
  "a-level/statistics": ["aqa"],
  "as-level/urdu": ["aqa"],
  "a-level/urdu": ["aqa"],
};

// Where a board runs two distinct suites of the same subject (OCR's Gateway
// vs Twenty First Century at GCSE, and its A/B specs at AS/A Level), the
// single board entry is replaced by one entry per suite, each with its own
// board code — so e.g. A Level Biology lists "OCR A" and "OCR B (Advancing
// Biology)" as separate boards, each with its own page and specification.
// Keyed by "level/subject-slug" -> a map of base board code -> the variant
// boards that replace it. Multiple boards can be split for one subject
// (e.g. A Level Biology has both OCR A/B and Edexcel A/B suites).
const ocrGatewayVariants: ExamBoard[] = [
  { code: "ocr-a", name: "OCR A (Gateway)" },
  { code: "ocr-b", name: "OCR B (21st Century)" },
];
const ocrMeiVariants: ExamBoard[] = [
  { code: "ocr-a", name: "OCR A" },
  { code: "ocr-b", name: "OCR B (MEI)" },
];
const edexcelBiologyVariants: ExamBoard[] = [
  { code: "edexcel-a", name: "Edexcel A (Salters-Nuffield)" },
  { code: "edexcel-b", name: "Edexcel B" },
];

const boardVariantsForSubject: Partial<
  Record<string, Partial<Record<string, ExamBoard[]>>>
> = {
  "gcse/biology": { ocr: ocrGatewayVariants },
  "gcse/chemistry": { ocr: ocrGatewayVariants },
  "gcse/physics": { ocr: ocrGatewayVariants },
  "gcse/combined-science": { ocr: ocrGatewayVariants },
  "gcse/geography": {
    ocr: [
      { code: "ocr-a", name: "OCR A (Geographical Themes)" },
      { code: "ocr-b", name: "OCR B (Enquiring Minds)" },
    ],
    edexcel: [
      { code: "edexcel-a", name: "Edexcel A" },
      { code: "edexcel-b", name: "Edexcel B" },
    ],
    eduqas: [
      { code: "eduqas-a", name: "Eduqas A" },
      { code: "eduqas-b", name: "Eduqas B" },
    ],
  },
  "gcse/history": {
    ocr: [
      { code: "ocr-a", name: "OCR A (Explaining the Modern World)" },
      { code: "ocr-b", name: "OCR B (Schools History Project)" },
    ],
  },
  "gcse/religious-studies": {
    edexcel: [
      { code: "edexcel-a", name: "Edexcel A" },
      { code: "edexcel-b", name: "Edexcel B" },
    ],
  },
  "as-level/biology": {
    ocr: [
      { code: "ocr-a", name: "OCR A" },
      { code: "ocr-b", name: "OCR B (Advancing Biology)" },
    ],
    edexcel: edexcelBiologyVariants,
  },
  "a-level/biology": {
    ocr: [
      { code: "ocr-a", name: "OCR A" },
      { code: "ocr-b", name: "OCR B (Advancing Biology)" },
    ],
    edexcel: edexcelBiologyVariants,
  },
  "as-level/chemistry": {
    ocr: [
      { code: "ocr-a", name: "OCR A" },
      { code: "ocr-b", name: "OCR B (Salters)" },
    ],
  },
  "a-level/chemistry": {
    ocr: [
      { code: "ocr-a", name: "OCR A" },
      { code: "ocr-b", name: "OCR B (Salters)" },
    ],
  },
  "as-level/physics": {
    ocr: [
      { code: "ocr-a", name: "OCR A" },
      { code: "ocr-b", name: "OCR B (Advancing Physics)" },
    ],
  },
  "a-level/physics": {
    ocr: [
      { code: "ocr-a", name: "OCR A" },
      { code: "ocr-b", name: "OCR B (Advancing Physics)" },
    ],
  },
  "as-level/mathematics": { ocr: ocrMeiVariants },
  "a-level/mathematics": { ocr: ocrMeiVariants },
  "as-level/further-mathematics": { ocr: ocrMeiVariants },
  "a-level/further-mathematics": { ocr: ocrMeiVariants },
  "igcse/mathematics": {
    edexcel: [
      { code: "edexcel-a", name: "Edexcel A" },
      { code: "edexcel-b", name: "Edexcel B" },
    ],
  },
  "as-level/economics": {
    edexcel: [
      { code: "edexcel-a", name: "Edexcel A" },
      { code: "edexcel-b", name: "Edexcel B" },
    ],
  },
  "a-level/economics": {
    edexcel: [
      { code: "edexcel-a", name: "Edexcel A" },
      { code: "edexcel-b", name: "Edexcel B" },
    ],
  },
};

// Eduqas' AS/A Level subject offering (same set at both levels).
const EDUQAS_ASA_SUBJECTS = [
  "art-and-design",
  "biology",
  "business",
  "chemistry",
  "computer-science",
  "design-and-technology",
  "drama-and-theatre",
  "economics",
  "electronics",
  "english-language",
  "english-language-and-literature",
  "english-literature",
  "film-studies",
  "french",
  "geography",
  "geology",
  "german",
  "law",
  "media-studies",
  "music",
  "physical-education",
  "physics",
  "psychology",
  "religious-studies",
  "sociology",
  "spanish",
];

// WJEC's GCSE offering (Wales-facing; overlaps Eduqas for the England-only
// suite subjects like Electronics/Film/Geology/Latin/Sociology).
const WJEC_GCSE_SUBJECTS = [
  "art-and-design",
  "biology",
  "built-environment",
  "business",
  "chemistry",
  "computer-science",
  "dance",
  "design-and-technology",
  "digital-technology",
  "drama",
  "health-and-social-care-and-children-s-care-play-learning-and-development",
  "electronics",
  "english-language",
  "english-literature",
  "film-studies",
  "food-preparation-and-nutrition",
  "french",
  "geography",
  "geology",
  "german",
  "history",
  "latin",
  "mathematics",
  "media-studies",
  "music",
  "physical-education",
  "physics",
  "religious-studies",
  "sociology",
  "spanish",
  "welsh-language",
  "welsh-second-language",
];

// WJEC's AS/A Level offering (one combined AS/A spec per subject).
const WJEC_ASA_SUBJECTS = [
  "art-and-design",
  "biology",
  "built-environment",
  "business",
  "chemistry",
  "computer-science",
  "design-and-technology",
  "digital-technology",
  "drama-and-theatre",
  "economics",
  "electronics",
  "english-language",
  "english-language-and-literature",
  "english-literature",
  "film-studies",
  "french",
  "geography",
  "geology",
  "german",
  "government-and-politics",
  "history",
  "law",
  "mathematics",
  "further-mathematics",
  "media-studies",
  "music",
  "physical-education",
  "physics",
  "psychology",
  "religious-studies",
  "sociology",
  "spanish",
  "welsh-language",
  "welsh-second-language",
];

// OCR's offering is narrower than AQA/Edexcel — no modern languages, no
// Art at GCSE, etc. Curating to exactly what OCR runs (its spec'd subjects)
// keeps it from showing on the many subjects it doesn't offer.
const OCR_GCSE_SUBJECTS = [
  "ancient-history",
  "art-and-design",
  "biology",
  "business",
  "chemistry",
  "citizenship-studies",
  "classical-civilisation",
  "classical-greek",
  "combined-science",
  "computer-science",
  "design-and-technology",
  "drama",
  "economics",
  "english-language",
  "english-literature",
  "food-preparation-and-nutrition",
  "geography",
  "history",
  "latin",
  "mathematics",
  "media-studies",
  "music",
  "physical-education",
  "physics",
  "psychology",
  "religious-studies",
];
const OCR_ASA_SUBJECTS = [
  "ancient-history",
  "art-and-design",
  "biology",
  "business",
  "chemistry",
  "classical-civilisation",
  "classical-greek",
  "computer-science",
  "design-and-technology",
  "drama-and-theatre",
  "economics",
  "english-language",
  "english-language-and-literature",
  "english-literature",
  "film-studies",
  "further-mathematics",
  "geography",
  "geology",
  "history",
  "latin",
  "law",
  "mathematics",
  "media-studies",
  "music",
  "physical-education",
  "physics",
  "psychology",
  "religious-studies",
  "sociology",
];

// Edexcel (Pearson) domestic offering. Narrower than AQA — no Law, Sociology,
// Media, Latin, Classics, RS at A-level; no domestic GCSE Economics/Food/
// Sociology/Media. Curated to what Pearson actually runs (its spec'd subjects).
const EDEXCEL_GCSE_SUBJECTS = [
  "arabic",
  "art-and-design",
  "astronomy",
  "biology",
  "business",
  "chemistry",
  "citizenship-studies",
  "combined-science",
  "computer-science",
  "design-and-technology",
  "drama",
  "english-language",
  "english-literature",
  "french",
  "geography",
  "german",
  "greek",
  "gujarati",
  "history",
  "japanese",
  "mathematics",
  "music",
  "persian",
  "physical-education",
  "physics",
  "psychology",
  "religious-studies",
  "russian",
  "spanish",
  "statistics",
  "turkish",
];
const EDEXCEL_ASA_SUBJECTS = [
  "art-and-design",
  "biology",
  "business",
  "chemistry",
  "chinese",
  "design-and-technology",
  "drama-and-theatre",
  "economics",
  "english-language",
  "english-language-and-literature",
  "english-literature",
  "french",
  "further-mathematics",
  "geography",
  "german",
  "history",
  "history-of-art",
  "italian",
  "japanese",
  "mathematics",
  "music",
  "music-technology",
  "physical-education",
  "physics",
  "politics",
  "portuguese",
  "psychology",
  "russian",
  "spanish",
  "statistics",
  "turkish",
];

// Cambridge International's AS/A Level offering (distinct from the domestic
// boards — its own subject naming, no Politics/Media-Tech/Film/Geology/etc.).
// AS and A differ: some subjects are AS-only (English Language & Literature,
// Environmental Management, English General Paper) or A-only (Chinese,
// Portuguese, Urdu). Curated to its syllabus'd subjects.
const CAMBRIDGE_AS_SUBJECTS = [
  "accounting",
  "arabic",
  "art-and-design",
  "biblical-studies",
  "biology",
  "business",
  "chemistry",
  "classical-studies",
  "computer-science",
  "design-and-technology",
  "digital-media-and-design",
  "economics",
  "english-general-paper",
  "english-language",
  "english-language-and-literature",
  "english-literature",
  "environmental-management",
  "european-history",
  "french",
  "further-mathematics",
  "geography",
  "german",
  "global-perspectives-and-research",
  "hinduism",
  "history",
  "information-technology",
  "islamic-studies",
  "law",
  "marine-science",
  "mathematics",
  "media-studies",
  "music",
  "physics",
  "psychology",
  "sociology",
  "thinking-skills",
  "travel-and-tourism",
];
const CAMBRIDGE_A_SUBJECTS = [
  "accounting",
  "arabic",
  "art-and-design",
  "biblical-studies",
  "biology",
  "business",
  "chemistry",
  "chinese",
  "classical-studies",
  "computer-science",
  "design-and-technology",
  "digital-media-and-design",
  "economics",
  "english-language",
  "english-literature",
  "european-history",
  "french",
  "further-mathematics",
  "geography",
  "german",
  "global-perspectives-and-research",
  "hinduism",
  "history",
  "information-technology",
  "islamic-studies",
  "law",
  "marine-science",
  "mathematics",
  "media-studies",
  "music",
  "physics",
  "portuguese",
  "psychology",
  "sociology",
  "thinking-skills",
  "travel-and-tourism",
  "urdu",
];

// Edexcel International GCSE offering, mapped onto the shared IGCSE subject
// slugs (Edexcel names differ: English Language A -> english-first-language,
// Science Double Award -> combined-double-science, Global Citizenship ->
// global-perspectives). Edexcel Maths A (4MA1) and Maths B (4MB1) are the
// Edexcel A / Edexcel B board variants of "mathematics" (see
// boardVariantsForSubject), not separate subjects.
const EDEXCEL_IGCSE_SUBJECTS = [
  "accounting",
  "arabic-first-language",
  "art-and-design",
  "bangla",
  "bangladesh-studies",
  "biology",
  "business",
  "chemistry",
  "combined-double-science",
  "commerce",
  "computer-science",
  "economics",
  "english-as-2nd-language",
  "english-first-language",
  "english-literature-in-english",
  "french",
  "further-pure-mathematics",
  "geography",
  "german",
  "global-perspectives",
  "greek-as-a-first-language",
  "history",
  "human-biology",
  "information-and-communication-technology",
  "islamic-studies",
  "mathematics",
  "pakistan-studies",
  "physics",
  "religious-studies",
  "sinhala",
  "spanish-foreign-language",
  "swahili",
  "tamil",
  "chinese-mandarin-foreign-language",
  "english-language-b",
  "science-single-award",
];

// Edexcel International Advanced Level (IAL) — a distinct qualification from
// domestic Edexcel A-level, shown as its own board at AS/A. Unit-based
// (modular) by design; ~20 subjects. One spec covers AS (IAS) and full IAL.
const EDEXCEL_IAL_SUBJECTS = [
  "accounting",
  "arabic",
  "biology",
  "business",
  "chemistry",
  "economics",
  "english-language",
  "english-literature",
  "french",
  "further-mathematics",
  "geography",
  "german",
  "greek",
  "history",
  "information-technology",
  "law",
  "mathematics",
  "physics",
  "psychology",
  "spanish",
];

// Some boards only offer a curated subset of subjects at a level (unlike
// broad AQA, which offers nearly everything).
// Keyed by "boardCode/level" -> the set of subject slugs that board offers
// there. A board listed here is hidden for any subject NOT in its set, which
// is cleaner than excluding it from the dozens of subjects it doesn't offer.
const curatedBoardSubjects: Partial<Record<string, Set<string>>> = {
  "wjec/gcse": new Set(WJEC_GCSE_SUBJECTS),
  "wjec/as-level": new Set(WJEC_ASA_SUBJECTS),
  "wjec/a-level": new Set(WJEC_ASA_SUBJECTS),
  "ocr/gcse": new Set(OCR_GCSE_SUBJECTS),
  "ocr/as-level": new Set(OCR_ASA_SUBJECTS),
  "ocr/a-level": new Set(OCR_ASA_SUBJECTS),
  "edexcel/gcse": new Set(EDEXCEL_GCSE_SUBJECTS),
  "edexcel/as-level": new Set(EDEXCEL_ASA_SUBJECTS),
  "edexcel/a-level": new Set(EDEXCEL_ASA_SUBJECTS),
  "cambridge/as-level": new Set(CAMBRIDGE_AS_SUBJECTS),
  "cambridge/a-level": new Set(CAMBRIDGE_A_SUBJECTS),
  "edexcel/igcse": new Set(EDEXCEL_IGCSE_SUBJECTS),
  "oxfordaqa/igcse": new Set([
    "accounting",
    "additional-mathematics",
    "arabic-first-language",
    "bangla",
    "biology",
    "business",
    "chemistry",
    "chinese-first-language",
    "combined-double-science",
    "computer-science",
    "design-and-technology",
    "digital-and-information-technology",
    "economics",
    "english-as-2nd-language",
    "english-first-language",
    "english-literature-in-english",
    "french",
    "geography",
    "history",
    "islamiyat",
    "mathematics",
    "media-studies",
    "pakistan-studies",
    "physics",
    "psychology",
    "sociology",
    "spanish-foreign-language",
    "urdu-as-a-second-language",
  ]),
  "edexcel-ial/as-level": new Set(EDEXCEL_IAL_SUBJECTS),
  "edexcel-ial/a-level": new Set(EDEXCEL_IAL_SUBJECTS),
  "eduqas/gcse": new Set([
    "art-and-design",
    "business",
    "computer-science",
    "design-and-technology",
    "drama",
    "electronics",
    "english-language",
    "english-literature",
    "film-studies",
    "food-preparation-and-nutrition",
    "geography",
    "geology",
    "history",
    "latin",
    "mathematics",
    "media-studies",
    "music",
    "physical-education",
    "religious-studies",
    "sociology",
  ]),
  "eduqas/as-level": new Set(EDUQAS_ASA_SUBJECTS),
  "eduqas/a-level": new Set(EDUQAS_ASA_SUBJECTS),
};

// Keep board identity (the URL code) independent of its student-facing label.
export function internationalExamBoardRank(level: Level, code: string): number {
  const internationalLevel = level === "igcse" || level === "as-level" || level === "a-level";
  if (!internationalLevel) return 0;
  if (code === "edexcel-ial" || (level === "igcse" && code === "edexcel")) return 1;
  if (code === "cambridge") return 2;
  if (code === "oxfordaqa") return 3;
  return 0;
}

function standardExamBoardOptions(level: Level, boards: ExamBoard[]): ExamBoard[] {
  const labels = ["", "International Edexcel", "International Cambridge", "International Oxford AQA"];
  return boards
    .map(board => {
      const rank = internationalExamBoardRank(level, board.code);
      return rank ? { ...board, name: labels[rank] } : board;
    })
    .sort((a, b) => internationalExamBoardRank(level, a.code) - internationalExamBoardRank(level, b.code));
}

export function examBoardsFor(level: Level, subjectName: string): ExamBoard[] {
  // IB uses SL/HL (or "core") in the board slot, chosen per subject.
  const slug = slugify(subjectName);
  if (isNonEnglishMedium(level, slug)) return [];
  const active = (board: ExamBoard) => !isRetiredQualification(level, slug, board.code);
  if (level === "ib") return ibLevelsFor(subjectName).filter(active);

  // Scottish levels have one board (SQA) for every course on the level.
  if (isScottishLevel(level)) {
    return sqaSubjectsFor(level).some(name => slugify(name) === slug) ? [sqaBoard].filter(active) : [];
  }

  // Level 2 / Level 3 are board-baked: each subject is a single specific
  // subject+board combo (e.g. Level 3 Additional Maths is OCR FSMQ only), not
  // a subject offered across the whole level's board list. Resolve the board(s)
  // straight from the board-baked menu entries so we don't show the level-wide
  // union (which mixes in boards that don't offer that particular subject).
  if (level === "level-2" || level === "level-3") {
    const baked = level === "level-2" ? level2MenuSubjects : level3MenuSubjects;
    return baked
      .filter((entry) => entry.subject === subjectName)
      .map(
        (entry) =>
          examBoardsByLevel[level].find((b) => b.code === entry.boardCode) ??
          addedQualifications.find(row => row.level === level && slugify(row.subject) === slug && row.board.code === entry.boardCode)?.board ?? {
            code: entry.boardCode,
            name: entry.boardCode.toUpperCase(),
          },
      );
  }

  const extra = addedQualifications.filter(entry => entry.level === level && slugify(entry.subject) === slug);
  const baseSubjects = level === "gcse" ? gcseSubjects : level === "igcse" ? igcseAllSubjects
    : level === "as-level" ? asLevelAllSubjects : level === "a-level" ? aLevelAllSubjects
    : level === "o-level" ? oLevelAllSubjects.map(subject => subject.name) : null;
  const key = `${level}/${slug}`;
  const excluded = excludedBoardsForSubject[key] ?? [];
  const variants = boardVariantsForSubject[key];
  const baseBoards = baseSubjects && !baseSubjects.some(name => slugify(name) === slug)
    ? []
    : examBoardsByLevel[level];
  const boards = baseBoards.filter((board) => {
      if (excluded.includes(board.code)) return false;
      const curated = curatedBoardSubjects[`${board.code}/${level}`];
      return !curated || curated.has(slug);
    })
    .flatMap((board) => variants?.[board.code] ?? [board]);
  const options = new Map(boards.map(board => [board.code, board]));
  for (const row of extra) if (!options.has(row.board.code)) options.set(row.board.code, row.board);
  return standardExamBoardOptions(level, [...options.values()].filter(active));
}

export const OTHER_SUBJECTS_LABEL = "Other Subjects";

function byName(a: string, b: string): number {
  return a.localeCompare(b);
}

// ---------------------------------------------------------------------------
// Curated lists — the subset shown directly in each level's header dropdown.
// Everything else is reachable via the level's full subject list page,
// linked from the dropdown's trailing "Other Subjects (Past Papers only)".
// ---------------------------------------------------------------------------

export const gcseMainSubjects: string[] = [
  "Biology",
  "Chemistry",
  "Combined Science",
  "Computer Science",
  "English Language",
  "English Literature",
  "French",
  "Geography",
  "German",
  "History",
  "Latin",
  "Mathematics",
  "Physical Education",
  "Physics",
  "Religious Studies",
  "Statistics",
];

// IGCSE has its own distinct subject names (different from GCSE's), so it
// gets its own dedicated list rather than reusing gcseSubjects.
export const igcseSubjects: string[] = [
  "Biology",
  "Chemistry",
  "Combined/Double Science",
  "Computer Science",
  "Co-ordinated Sciences",
  "English - First Language",
  "English - Literature in English",
  "French",
  "Further Pure Mathematics",
  "Geography",
  "German",
  "History",
  "Mathematics",
  "Physical Education",
  "Physics",
  "Religious Studies",
];

export type OLevelSubject = { name: string; code: string };

// Cambridge O Level subjects, each tagged with its syllabus code.
// French (3015) and Religious Studies (2048) were removed — Cambridge no
// longer lists them as offered O Level subjects.
export const oLevelSubjects: OLevelSubject[] = [
  { name: "Accounting", code: "7707" },
  { name: "Additional Mathematics", code: "4037" },
  { name: "Biology", code: "5090" },
  { name: "Business", code: "7081" },
  { name: "Business Studies", code: "7115" },
  { name: "Chemistry", code: "5070" },
  { name: "Combined Science", code: "5129" },
  { name: "Computer Science", code: "2210" },
  { name: "Economics", code: "2281" },
  { name: "English Language", code: "1123" },
  { name: "Geography", code: "2217" },
  { name: "History", code: "2147" },
  { name: "Literature in English", code: "2010" },
  { name: "Mathematics (Syllabus D)", code: "4024" },
  { name: "Physics", code: "5054" },
  { name: "Statistics", code: "4040" },
];

// Shared between AS Level and A Level dropdowns.
export const asALevelSubjects: string[] = [
  "Biology",
  "Chemistry",
  "Physics",
  "Mathematics",
  "Further Mathematics",
];

export const level2Subjects: string[] = [...new Set(["Further Maths", "Additional Maths", ...addedQualifications.filter(r => r.level === "level-2").map(r => r.subject)])];
export const level3Subjects: string[] = [...new Set(["Additional Maths", ...addedQualifications.filter(r => r.level === "level-3").map(r => r.subject)])]
  .sort((a, b) => level3SubjectPriority(a) - level3SubjectPriority(b));

// Fixed board-baked entries shown in the Level 2 / Level 3 flyout under the
// header's OTHER menu — each is a specific subject+board combo, not a full
// subject-then-board picker like the other levels.
export type BoardBakedSubject = {
  label: string;
  subject: string;
  boardCode: string;
};

export const level2MenuSubjects: BoardBakedSubject[] = [
  { label: "AQA Further Maths", subject: "Further Maths", boardCode: "aqa" },
  { label: "WJEC Additional Maths", subject: "Additional Maths", boardCode: "wjec" },
  ...addedQualifications.filter(row => row.level === "level-2").map(row => ({
    label: `${row.board.name} ${row.subject}`, subject: row.subject, boardCode: row.board.code,
  })),
].filter(row => !isRetiredQualification("level-2", slugify(row.subject), row.boardCode));

export const level3MenuSubjects: BoardBakedSubject[] = [
  { label: "OCR FSMQ Additional Maths", subject: "Additional Maths", boardCode: "ocr" },
  ...addedQualifications.filter(row => row.level === "level-3").map(row => ({
    label: `${row.board.name} ${row.subject}`, subject: row.subject, boardCode: row.board.code,
  })),
].filter(row => !isRetiredQualification("level-3", slugify(row.subject), row.boardCode))
  .sort((a, b) => level3SubjectPriority(a.subject) - level3SubjectPriority(b.subject));

// ---------------------------------------------------------------------------
// Complete lists — every subject offered at each level, shown on that
// level's full overview page (/[level]) and accepted by the subject/board
// pages. Each is the curated list above plus everything else, plus the
// universal "Other Subjects" catch-all, sorted alphabetically.
// ---------------------------------------------------------------------------

const gcseExtraSubjects: string[] = [
  "Ancient History",
  "Arabic",
  "Art and Design",
  "Astronomy",
  "Bengali",
  "Built Environment",
  "Business",
  "Chinese",
  "Citizenship Studies",
  "Classical Civilisation",
  "Classical Greek",
  "Dance",
  "Design and Technology",
  "Digital Technology",
  "Drama",
  "Economics",
  "Electronics",
  "Engineering",
  "Film Studies",
  "Food Preparation and Nutrition",
  "Geology",
  "Greek",
  "Gujarati",
  "Health and Social Care and Children's Care, Play, Learning and Development",
  "Hebrew (Modern)",
  "Italian",
  "Japanese",
  "Media Studies",
  "Music",
  "Panjabi",
  "Persian",
  "Polish",
  "Psychology",
  "Russian",
  "Sociology",
  "Spanish",
  "Turkish",
  "Urdu",
  "Welsh Language",
  "Welsh Second Language",
];

export const gcseSubjects: string[] = [
  ...gcseMainSubjects,
  ...gcseExtraSubjects,
  OTHER_SUBJECTS_LABEL,
].sort(byName);

const igcseExtraSubjects: string[] = [
  "Accounting",
  "Additional Mathematics",
  "Afrikaans - Second Language",
  "Agriculture",
  "Arabic - First Language",
  "Arabic - Foreign Language",
  "Art & Design",
  "Bahasa Indonesia",
  "Bangla",
  "Bangladesh Studies",
  "Business",
  "Business Studies",
  "Chinese - First Language",
  "Chinese - Second Language",
  "Chinese (Mandarin) - Foreign Language",
  "Commerce",
  "Design & Technology",
  "Drama",
  "Dutch - First Language",
  "Dutch - Foreign Language",
  "Economics",
  "English (as 2nd Language)",
  "Enterprise",
  "Environmental Management",
  "Food & Nutrition",
  "French - First Language",
  "German - First Language",
  "Global Perspectives",
  "Greek as a First Language",
  "Hindi as a Second Language",
  "Human Biology",
  "India Studies",
  "Information and Communication Technology",
  "IsiZulu as a Second Language",
  "Islamic Studies",
  "Islamiyat",
  "Japanese",
  "Latin",
  "Malay - First Language",
  "Malay - Foreign Language",
  "Marine Science",
  "Mathematics - International",
  "Music",
  "Pakistan Studies",
  "Portuguese - First Language",
  "Portuguese - Foreign Language",
  "Sanskrit",
  "Setswana - First Language",
  "Sinhala",
  "Sociology",
  "Spanish - First Language",
  "Spanish - Foreign Language",
  "Spanish - Literature in Spanish",
  "Statistics",
  "Thai - First Language",
  "Turkish - First Language",
  "Urdu as a Second Language",
  "Vietnamese - First Language",
  "World Literature",
  "Italian - Foreign Language",
  "Swahili",
  "Tamil",
  "Travel & Tourism",
  "English Language B",
  "Science Single Award",
  "Media Studies",
  "Psychology",
  "Digital and Information Technology",
  "English as an Additional Language",
  "Physical Science",
];

export const igcseAllSubjects: string[] = [
  ...igcseSubjects,
  ...igcseExtraSubjects,
  OTHER_SUBJECTS_LABEL,
].sort(byName);

// Design & Technology (6043) and Marine Science (5180) were removed —
// Cambridge no longer lists them as offered O Level subjects. Setswana
// (3158) was also removed: its last assessment was November 2024 and it now
// lives on as Cambridge IGCSE Setswana (0698).
const oLevelExtraSubjects: OLevelSubject[] = [
  { name: "Agriculture", code: "5038" },
  { name: "Arabic", code: "3180" },
  { name: "Art & Design", code: "6090" },
  { name: "Bangladesh Studies", code: "7094" },
  { name: "Bengali", code: "3204" },
  { name: "Biblical Studies", code: "2035" },
  { name: "Commerce", code: "7100" },
  { name: "Environmental Management", code: "5014" },
  { name: "Fashion & Textiles", code: "6130" },
  { name: "Food & Nutrition", code: "6065" },
  { name: "Global Perspectives", code: "2069" },
  { name: "Hinduism", code: "2055" },
  { name: "Islamic Studies", code: "2068" },
  { name: "Islamiyat", code: "2058" },
  { name: "Pakistan Studies", code: "2059" },
  { name: "Sinhala", code: "3205" },
  { name: "Sociology", code: "2251" },
  { name: "Tamil", code: "3226" },
  { name: "Travel & Tourism", code: "7096" },
  { name: "Urdu - First Language", code: "3247" },
  { name: "Urdu - Second Language", code: "3248" },
];

export const oLevelAllSubjects: OLevelSubject[] = [
  ...addedQualifications.filter(row => row.level === "o-level").map(row => ({
    name: row.subject, code: row.syllabusCode ?? "",
  })),

  ...oLevelSubjects,
  ...oLevelExtraSubjects,
  { name: OTHER_SUBJECTS_LABEL, code: "" },
].sort((a, b) => byName(a.name, b.name));

const asLevelExtraSubjects: string[] = [
  "Accounting",
  "Ancient History",
  "Arabic",
  "Art and Design",
  "Built Environment",
  "Business",
  "Classical Civilisation",
  "Classical Greek",
  "Computer Science",
  "Design and Technology",
  "Digital Technology",
  "Drama and Theatre",
  "Electronics",
  "English Language",
  "English Language and Literature",
  "English Literature",
  "Film Studies",
  "French",
  "Geography",
  "Geology",
  "German",
  "Government and Politics",
  "History",
  "Latin",
  "Law",
  "Media Studies",
  "Music",
  "Physical Education",
  "Psychology",
  "Religious Studies",
  "Sociology",
  "Spanish",
  "Welsh Language",
  "Welsh Second Language",
  "Economics",
  // Cambridge International AS & A Level additions.
  "Biblical Studies",
  "Classical Studies",
  "Digital Media and Design",
  "English General Paper",
  "Environmental Management",
  "European History",
  "Global Perspectives and Research",
  "Hinduism",
  "Information Technology",
  "Islamic Studies",
  "Marine Science",
  "Thinking Skills",
  "Travel and Tourism",
];

export const asLevelAllSubjects: string[] = [
  ...asALevelSubjects,
  ...asLevelExtraSubjects,
  OTHER_SUBJECTS_LABEL,
].sort(byName);

const aLevelExtraSubjects: string[] = [
  "Accounting",
  "Ancient History",
  "Arabic",
  "Art and Design",
  "Bengali",
  "Built Environment",
  "Business",
  "Chinese",
  "Classical Civilisation",
  "Classical Greek",
  "Computer Science",
  "Design and Technology",
  "Design and Technology: Fashion and Textiles",
  "Digital Technology",
  "Drama and Theatre",
  "Electronics",
  "English Language",
  "English Language and Literature",
  "English Literature",
  "Environmental Science",
  "Film Studies",
  "French",
  "Geography",
  "Geology",
  "German",
  "Government and Politics",
  "Greek",
  "Hebrew (Biblical)",
  "History",
  "History of Art",
  "Italian",
  "Japanese",
  "Latin",
  "Law",
  "Media Studies",
  "Music",
  "Music Technology",
  "Philosophy",
  "Physical Education",
  "Politics",
  "Portuguese",
  "Psychology",
  "Religious Studies",
  "Russian",
  "Sociology",
  "Spanish",
  "Turkish",
  "Urdu",
  "Welsh Language",
  "Welsh Second Language",
  "Economics",
  "Statistics",
  // Cambridge International AS & A Level additions (English General Paper and
  // Environmental Management are AS-only, so not listed here).
  "Biblical Studies",
  "Classical Studies",
  "Digital Media and Design",
  "European History",
  "Global Perspectives and Research",
  "Hinduism",
  "Information Technology",
  "Islamic Studies",
  "Marine Science",
  "Thinking Skills",
  "Travel and Tourism",
];

export const aLevelAllSubjects: string[] = [
  ...asALevelSubjects,
  ...aLevelExtraSubjects,
  OTHER_SUBJECTS_LABEL,
].sort(byName);

// Levels whose header dropdown/overview page should end with a trailing
// "Other Subjects (Past Papers only)" catch-all entry.
const LEVELS_WITH_OTHER_SUBJECTS: Level[] = [
  "gcse",
  "igcse",
  "o-level",
  "as-level",
  "a-level",
];

export function levelHasOtherSubjectsEntry(level: Level): boolean {
  return LEVELS_WITH_OTHER_SUBJECTS.includes(level);
}

// AP (College Board) is organised into subject categories rather than by exam
// board — there's only one board, so the dropdown goes category -> subject and
// links straight to the subject page (no board picker).
export const apCategories: { name: string; subjects: string[] }[] = [
  {
    name: "Arts",
    subjects: [
      "AP 2-D Art and Design",
      "AP 3-D Art and Design",
      "AP Drawing",
      "AP Art History",
      "AP Music Theory",
    ],
  },
  {
    name: "English",
    subjects: [
      "AP English Language and Composition",
      "AP English Literature and Composition",
    ],
  },
  {
    name: "History and Social Sciences",
    subjects: [
      "AP African American Studies",
      "AP Comparative Government and Politics",
      "AP European History",
      "AP Human Geography",
      "AP Macroeconomics",
      "AP Microeconomics",
      "AP Psychology",
      "AP United States Government and Politics",
      "AP United States History",
      "AP World History: Modern",
    ],
  },
  {
    name: "Math and Computer Science",
    subjects: [
      "AP Calculus AB",
      "AP Calculus BC",
      "AP Computer Science A",
      "AP Computer Science Principles",
      "AP Precalculus",
      "AP Statistics",
    ],
  },
  {
    name: "Sciences",
    subjects: [
      "AP Biology",
      "AP Chemistry",
      "AP Environmental Science",
      "AP Physics 1: Algebra-Based",
      "AP Physics 2: Algebra-Based",
      "AP Physics C: Electricity and Magnetism",
      "AP Physics C: Mechanics",
    ],
  },
  {
    name: "AP World Languages and Cultures",
    subjects: [
      "AP Chinese Language and Culture",
      "AP French Language and Culture",
      "AP German Language and Culture",
      "AP Italian Language and Culture",
      "AP Japanese Language and Culture",
      "AP Latin",
      "AP Spanish Language and Culture",
      "AP Spanish Literature and Culture",
    ],
  },
  {
    name: "AP Capstone Diploma Program",
    subjects: ["AP Research", "AP Seminar"],
  },
  {
    name: "AP Career Kickstart",
    subjects: [
      "AP Business with Personal Finance",
      "AP Cybersecurity",
      "AP Networking",
    ],
  },
];

export const apSubjects: string[] = apCategories.flatMap(
  (category) => category.subjects,
);

// IB is organised into groups, and each subject is offered at Standard Level
// (SL) and/or Higher Level (HL) — those take the "board" slot in the URL
// (/ib/[subject]/sl | hl). DP Core components aren't SL/HL, so they use a
// single "core" slot.
export type IbLevelCode = "sl" | "hl" | "core";
export type IbSubject = { name: string; levels: IbLevelCode[] };

export const IB_LEVEL_NAMES: Record<IbLevelCode, string> = {
  sl: "SL",
  hl: "HL",
  core: "Core",
};

const SLHL: IbLevelCode[] = ["sl", "hl"];
const SL: IbLevelCode[] = ["sl"];

export const ibGroups: { name: string; subjects: IbSubject[] }[] = [
  {
    name: "Group 1: Studies in Language and Literature",
    subjects: [
      { name: "Language A: Literature", levels: SLHL },
      { name: "Language A: Language and Literature", levels: SLHL },
      { name: "Literature and Performance", levels: SL },
      { name: "School Supported Self-Taught (SSST) Literature", levels: SL },
    ],
  },
  {
    name: "Group 2: Language Acquisition",
    subjects: [
      { name: "Language B", levels: SLHL },
      { name: "Language ab initio", levels: SL },
      { name: "Classical Languages", levels: SLHL },
    ],
  },
  {
    name: "Group 3: Individuals and Societies",
    subjects: [
      { name: "Business Management", levels: SLHL },
      { name: "Digital Society", levels: SLHL },
      { name: "Economics", levels: SLHL },
      { name: "Geography", levels: SLHL },
      { name: "Global Politics", levels: SLHL },
      { name: "History", levels: SLHL },
      { name: "Philosophy", levels: SLHL },
      { name: "Psychology", levels: SLHL },
      { name: "Social and Cultural Anthropology", levels: SLHL },
      { name: "World Religions", levels: SL },
    ],
  },
  {
    name: "Group 4: Sciences",
    subjects: [
      { name: "Biology", levels: SLHL },
      { name: "Chemistry", levels: SLHL },
      { name: "Physics", levels: SLHL },
      { name: "Computer Science", levels: SLHL },
      { name: "Design Technology", levels: SLHL },
      { name: "Sports, Exercise and Health Science", levels: SLHL },
      { name: "Environmental Systems and Societies", levels: SLHL },
    ],
  },
  {
    name: "Group 5: Mathematics",
    subjects: [
      { name: "Mathematics: Analysis and Approaches", levels: SLHL },
      { name: "Mathematics: Applications and Interpretation", levels: SLHL },
    ],
  },
  {
    name: "Group 6: The Arts",
    subjects: [
      { name: "Dance", levels: SLHL },
      { name: "Film", levels: SLHL },
      { name: "Music", levels: SLHL },
      { name: "Theatre", levels: SLHL },
      { name: "Visual Arts", levels: SLHL },
    ],
  },
  {
    name: "Group 7: DP Core",
    subjects: [
      { name: "Creativity, Activity, Service", levels: ["core"] },
      { name: "Extended Essay", levels: ["core"] },
      { name: "Theory of Knowledge", levels: ["core"] },
    ],
  },
  {
    name: "Other IB Subjects (Limited Availability)",
    subjects: [
      { name: "Marine Science", levels: SL },
      { name: "Food Science and Technology", levels: SL },
    ],
  },
];

ibGroups.push({
  name: "School-based, pilot and upcoming IB courses",
  subjects: addedQualifications.filter(row => row.level === "ib").map(row => ({
    name: row.subject, levels: [row.board.code as IbLevelCode],
  })),
});

ibGroups.push(...ibNamedLanguageGroups);
for (const group of ibGroups) {
  group.subjects = group.subjects
    .map(subject => ({
      ...subject,
      levels: subject.levels.filter(code => !isRetiredQualification("ib", slugify(subject.name), code)),
    }))
    .filter(subject => subject.levels.length > 0);
}

export const ibSubjects: string[] = ibGroups.flatMap((group) =>
  group.subjects.map((subject) => subject.name),
);

const ibSubjectLevels: Record<string, IbLevelCode[]> = Object.fromEntries(
  ibGroups.flatMap((group) =>
    group.subjects.map((subject) => [subject.name, subject.levels]),
  ),
);

// The SL/HL/core options a given IB subject offers, in the ExamBoard shape so
// the existing subject/board routing works unchanged.
export function ibLevelsFor(subjectName: string): ExamBoard[] {
  return (ibSubjectLevels[subjectName] ?? []).map((code) => ({
    code,
    name: IB_LEVEL_NAMES[code],
  }));
}

// The curated subject list for a level, as used by the header dropdown —
// plain names only (no syllabus codes; see subjectDisplayLabel for that).
export function subjectsForLevel(level: Level): string[] {
  return featuredSubjectsForLevel(level).filter(subject =>
    subject === OTHER_SUBJECTS_LABEL || examBoardsFor(level, subject).length > 0,
  );
}

function featuredSubjectsForLevel(level: Level): string[] {
  switch (level) {
    case "gcse":
      return gcseMainSubjects;
    case "igcse":
      return igcseSubjects;
    case "o-level":
      return oLevelSubjects.map((subject) => subject.name);
    case "as-level":
    case "a-level":
      return asALevelSubjects;
    case "level-2":
      return level2Subjects;
    case "level-3":
      return level3Subjects;
    case "national-5":
    case "higher":
    case "advanced-higher":
      return sqaSubjectsFor(level);
    case "ap":
      return apSubjects;
    case "ib":
      return ibSubjects;
    default:
      return gcseMainSubjects;
  }
}

// The complete subject list for a level, as used by that level's full
// overview page (/[level]) and accepted by the subject/board pages.
function includeAddedSubjects(level: Level, base: string[]): string[] {
  const names = new Map(base.map(subject => [slugify(subject), subject]));
  for (const row of addedQualifications) {
    if (row.level === level && !names.has(slugify(row.subject))) names.set(slugify(row.subject), row.subject);
  }
  return [...names.values()].sort(byName);
}

export function allSubjectsForLevel(level: Level): string[] {
  return listedSubjectsForLevel(level).filter(subject =>
    subject === OTHER_SUBJECTS_LABEL || examBoardsFor(level, subject).length > 0,
  );
}

function listedSubjectsForLevel(level: Level): string[] {
  switch (level) {
    case "gcse":
      return includeAddedSubjects(level, gcseSubjects);
    case "igcse":
      return includeAddedSubjects(level, igcseAllSubjects);
    case "o-level":
      return includeAddedSubjects(level, oLevelAllSubjects.map(subject => subject.name));
    case "as-level":
      return includeAddedSubjects(level, asLevelAllSubjects);
    case "a-level":
      return includeAddedSubjects(level, aLevelAllSubjects);
    case "level-2":
      return level2Subjects;
    case "level-3":
      return level3Subjects;
    case "national-5":
    case "higher":
    case "advanced-higher":
      return sqaSubjectsFor(level);
    case "ap":
      return apSubjects;
    case "ib":
      return ibSubjects;
    default:
      return gcseSubjects;
  }
}

// Display label for a subject within a given level — adds the Cambridge
// syllabus code for O Level (when one exists), otherwise just the plain
// name.
export function subjectDisplayLabel(level: Level, subjectName: string): string {
  // OCR's Level 3 Additional Maths and Level 2 Foundations are FSMQs; students search by that name.
  if (level === "level-3" && subjectName === "Additional Maths") return "Additional Maths (FSMQ)";
  if (level === "level-2" && subjectName === "Foundations of Advanced Mathematics") return "Foundations of Advanced Mathematics (FSMQ)";
  if (level === "o-level") {
    const match = oLevelAllSubjects.find((subject) => subject.name === subjectName);
    if (match?.code) return `${match.name} - ${match.code}`;
    const added = addedQualifications.find(row => row.level === level && row.subject === subjectName);
    if (added?.syllabusCode) return `${subjectName} - ${added.syllabusCode}`;
  }
  return subjectName;
}

// Resolves a URL subject slug to a subject name for a given level, checking
// that level's complete subject list plus the universal "Other Subjects"
// catch-all.
export function resolveSubjectForLevel(
  level: Level,
  slug: string,
): string | undefined {
  if (isNonEnglishMedium(level, slug)) return undefined;
  if (slug === slugify(OTHER_SUBJECTS_LABEL)) return OTHER_SUBJECTS_LABEL;
  if (level === "ib") {
    const language = findIbNamedLanguage(slug);
    if (language) return language.name;
  }
  return allSubjectsForLevel(level).find((subject) => slugify(subject) === slug);
}

export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[()]/g, "")
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}
