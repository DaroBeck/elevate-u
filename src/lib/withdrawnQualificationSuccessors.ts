import type { ArchiveResource } from "./withdrawnQualificationCatalogue";

type Successor = {
  kind: "replacement" | "pathway" | "alternative";
  detail: string;
  options: readonly ArchiveResource[];
  source: ArchiveResource;
};

const ofqual = { label: "Ofqual withdrawal and replacement table", href: "https://www.gov.uk/guidance/timings-for-the-withdrawal-of-legacy-gcses-as-and-a-levels" };
const gcseHistory = { label: "Pearson qualification history", href: "https://qualifications.pearson.com/en/about-us/about-pearson/our-history.html" };
const scqf = { label: "Scottish Credit and Qualifications Framework", href: "https://scqf.org.uk/the-framework/know-your-scqf-level" };
const scottishSubjects = { label: "Browse current Scottish National Qualifications", href: "https://www.sqa.org.uk/sqa/45625.html" };
const ibMathematics = { label: "IB explanation of the new mathematics courses", href: "https://ibo.org/globalassets/new-structure/university-admission/pdfs/ucc-mathematics-design-content-en.pdf#page=2" };
const ibSubjects = { label: "IB discontinued subjects list", href: "https://ibo.org/globalassets/new-structure/programmes/dp/pdfs/all-dp-subjects-list-en.pdf#page=7" };
const physicsB = { label: "College Board transition guide", href: "https://secure-media.collegeboard.org/digitalServices/pdf/ap/ap_physics1_2page_course_overview.pdf#page=1" };
const cambridgePhysicalScience = { label: "Cambridge withdrawal notice", href: "https://www.cambridgeinternational.org/programmes-and-qualifications/cambridge-igcse-physical-science-0652/" };

function gcseOption(label: string, slug: string): ArchiveResource {
  return { label: `GCSE ${label} (AQA)`, href: `/gcse/${slug}/aqa` };
}

function ibOptions(name: string, slug: string): ArchiveResource[] {
  return ["SL", "HL"].map(level => ({ label: `IB ${name} (${level})`, href: `/ib/${slug}/${level.toLowerCase()}` }));
}

const gcseHistoryOptions: Readonly<Record<string, ArchiveResource>> = {
  biology: gcseOption("Biology", "biology"),
  chemistry: gcseOption("Chemistry", "chemistry"),
  "english-language": gcseOption("English Language", "english-language"),
  "english-literature": gcseOption("English Literature", "english-literature"),
  french: gcseOption("French", "french"),
  history: gcseOption("History", "history"),
  mathematics: gcseOption("Mathematics", "mathematics"),
  physics: gcseOption("Physics", "physics"),
};

const food = gcseOption("Food Preparation and Nutrition", "food-preparation-and-nutrition");
const mathReplacements = [
  ...ibOptions("Mathematics: Analysis and Approaches", "mathematics-analysis-and-approaches"),
  ...ibOptions("Mathematics: Applications and Interpretation", "mathematics-applications-and-interpretation"),
];
const directRules: Readonly<Record<string, Successor>> = {
  "gcse-england/additional-science": {
    kind: "replacement", detail: "Ofqual lists the reformed Combined Science double award as the replacement in England.",
    options: [gcseOption("Combined Science: Trilogy", "combined-science")], source: ofqual,
  },
  "gcse-england/applications-of-mathematics": {
    kind: "replacement", detail: "Ofqual lists reformed GCSE Mathematics as the replacement in England.", options: [gcseHistoryOptions.mathematics], source: ofqual,
  },
  "gcse-england/digital-communication": {
    kind: "replacement", detail: "Ofqual lists reformed GCSE English Language as the replacement in England.", options: [gcseHistoryOptions["english-language"]], source: ofqual,
  },
  ...Object.fromEntries(["catering", "design-and-technology-food-technology", "home-economics-food-and-nutrition"].map(subject => [
    `gcse-england/${subject}`, { kind: "replacement", detail: "Ofqual lists GCSE Food Preparation and Nutrition as the replacement in England.", options: [food], source: ofqual },
  ] as const)),
  "gce-england/applied-art-and-design": {
    kind: "replacement", detail: "Ofqual lists reformed Art and Design as the replacement in England.",
    options: [{label:"AS Level Art and Design (OCR)",href:"/as-level/art-and-design/ocr"},{label:"A Level Art and Design (OCR)",href:"/a-level/art-and-design/ocr"}], source: ofqual,
  },
  "gce-england/applied-business": {
    kind: "replacement", detail: "Ofqual lists reformed Business as the replacement in England.",
    options: [{label:"AS Level Business (AQA)",href:"/as-level/business/aqa"},{label:"A Level Business (AQA)",href:"/a-level/business/aqa"}], source: ofqual,
  },
  "gce-england/economics-and-business": {
    kind: "replacement", detail: "Ofqual lists reformed Economics as the replacement in England.",
    options: [{label:"AS Level Economics (AQA)",href:"/as-level/economics/aqa"},{label:"A Level Economics (AQA)",href:"/a-level/economics/aqa"}], source: ofqual,
  },
  "gce-england/human-biology": {
    kind: "replacement", detail: "Ofqual lists reformed Biology as the replacement in England.",
    options: [{label:"AS Level Biology (AQA)",href:"/as-level/biology/aqa"},{label:"A Level Biology (AQA)",href:"/a-level/biology/aqa"}], source: ofqual,
  },
  "ap/ap-physics-b": {
    kind: "replacement", detail: "College Board replaced AP Physics B with two separate algebra-based courses.",
    options: [1, 2].map(n => ({ label: `AP Physics ${n}: Algebra-Based`, href: `/ap/ap-physics-${n}-algebra-based/collegeboard` })), source: physicsB,
  },
  "ib-diploma/information-technology-in-a-global-society-itgs": {
    kind: "replacement", detail: "The IB replaced ITGS with Digital Society.", options: ibOptions("Digital Society", "digital-society"), source: ibSubjects,
  },
  ...Object.fromEntries(["mathematical-studies", "mathematics-former-dp-subject", "further-mathematics"].map(subject => [
    `ib-diploma/${subject}`, {
      kind: "pathway", detail: "The IB replaced its former mathematics suite with two courses. Neither is a one-to-one successor to this archived subject.",
      options: mathReplacements, source: ibMathematics,
    },
  ] as const)),
  "cambridge-international/igcse-physical-science": {
    kind: "alternative", detail: "Cambridge suggests these as possible alternatives, not a direct replacement. Check which is offered in your administrative zone.",
    options: [
      { label: "Cambridge IGCSE Combined Science (0653)", href: "https://www.cambridgeinternational.org/programmes-and-qualifications/cambridge-igcse-science-combined-0653/" },
      { label: "Cambridge IGCSE Co-ordinated Sciences (0654)", href: "https://www.cambridgeinternational.org/programmes-and-qualifications/cambridge-igcse-sciences-co-ordinated-double-0654/" },
    ],
    source: cambridgePhysicalScience,
  },
};

const scottishPathways: Readonly<Record<string, string>> = {
  "scottish-standard-grade": "National 3 replaced Foundation, National 4 replaced General, and National 5 replaced Credit.",
  "scottish-intermediate-1": "National 4 replaced Intermediate 1.",
  "scottish-intermediate-2": "National 5 replaced Intermediate 2.",
  "scottish-access-2": "National 2 replaced Access 2.",
  "scottish-access-3": "National 3 replaced Access 3.",
};

/** Look up explicit archive decisions; never infer succession from similar subject names. */
export function archivedQualificationSuccessor(category: string, subject: string): Successor | undefined {
  const direct = Object.hasOwn(directRules, `${category}/${subject}`) ? directRules[`${category}/${subject}`] : undefined;
  if (direct) return direct;
  if (Object.hasOwn(scottishPathways, category)) {
    return {
      kind: "pathway", detail: `${scottishPathways[category]} This is a qualification-level change; individual subjects may not have continued.`,
      options: [scottishSubjects], source: scqf,
    };
  }
  if (category === "domestic-o-level" || category === "cse") {
    return {
      kind: "pathway", detail: "GCSEs replaced domestic O Levels and CSEs. The old and new syllabuses are not interchangeable.",
      options: Object.hasOwn(gcseHistoryOptions, subject) ? [gcseHistoryOptions[subject]] : [{ label: "Browse current GCSE subjects", href: "/gcse" }],
      source: gcseHistory,
    };
  }
}
