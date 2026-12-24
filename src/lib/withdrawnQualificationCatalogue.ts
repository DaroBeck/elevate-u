export type ArchiveResource = {
  label: string;
  href: string;
  attribution?: { source: string; licence: string; licenceLabel?: string; notice: string };
};
export type WithdrawalRecord = {
  title: string; code?: string; date?: string; detail?: string;
  source?: string; resources?: readonly ArchiveResource[];
};
export type WithdrawalCollection = {
  id: string; title: string; scope: string; summary: string;
  classification?: "superseded-specification" | "closed-to-new-enrolments";
  sources: readonly ArchiveResource[]; records: readonly WithdrawalRecord[];
};

const ocr = "https://www.ocr.org.uk";
const cambridge = "https://www.cambridgeinternational.org";
const ofqualSubjects = "https://www.gov.uk/government/publications/gcse-as-and-a-level-subjects-that-are-not-being-reformed/gcse-as-and-a-level-subjects-that-are-not-being-reformed";
const preU = cambridge + "/programmes-and-qualifications/cambridge-advanced/cambridge-pre-u/";
const earlyPreU = cambridge + "/Images/286070-cambridge-pre-u-newsletter-issue-29-february-2016.pdf#page=7";
const preUTimetable = cambridge + "/Images/663782-syllabus-changes-uk-.pdf#page=34";
const aeaResults = "https://www.jcq.org.uk/wp-content/uploads/sites/2/2026/01/JCQ-GCE-Results-2009.pdf#page=119";
const ibSubjects = "https://www.ibo.org/globalassets/new-structure/programmes/dp/pdfs/all-dp-subjects-list-en.pdf#page=7";
const scotland = "https://www.gov.scot/publications/oecd-independent-review-curriculum-excellence-2020-2021-initial-evidence-pack/pages/5/";
const historical = "https://assets.publishing.service.gov.uk/government/uploads/system/uploads/attachment_data/file/798047/Modular_Linear_GCSE_summary_final.pdf#page=5";
const technical = "https://www.gov.uk/government/publications/origins-and-evolution-of-the-caslo-approach-in-england/origins-and-evolution-of-the-caslo-approach-in-england-chapter-3-genesis";
const examPaperFinder = "https://qualifications.pearson.com/en/support/support-topics/exams/past-papers.html";
const pearsonAEA = "https://qualifications.pearson.com/en/qualifications/edexcel-a-levels/about/aea-qualifications.html";
const aeaGeogWelsh = "https://www.wjec.co.uk/media/k0whqzmm/gce-advanced-summer-2009.pdf#page=5";
const oldOcr = "https://meirezblobs.blob.core.windows.net/24531af7-670c-4181-6320-08d952a14600/admat03ju_e3946y.pdf#page=13";
const preUSubjects: readonly [string, string][] = [
  ["Art & Design","9837"], ["Art History","9799"], ["Biology","9790"],
  ["Business & Management","9771"], ["Chemistry","9791"], ["Classical Greek","9787"],
  ["Economics","9772"], ["French","9779"], ["Further Mathematics","9795"],
  ["Geography","9768"], ["German","9780"], ["Global Perspectives (Short Course)","1340"],
  ["Global Perspectives and Independent Research","9777"], ["History","9769"],
  ["Italian","9783"], ["Latin","9788"], ["Literature in English","9765"], ["Mandarin Chinese","9778"],
  ["Mathematics","9794"], ["Music","9800"], ["Philosophy & Theology","9774"], ["Physics","9792"],
  ["Psychology","9773"], ["Russian","9782"], ["Spanish","9781"],
];
const oldPreUSubjects: readonly [string, string][] = [
  ["Mandarin Chinese (Short Course)","1341"], ["French (Short Course)","1342"],
  ["German (Short Course)","1343"], ["Spanish (Short Course)","1344"],
  ["Russian (Short Course)","1345"], ["Italian (Short Course)","1346"],
  ["Mathematics: Statistics with Pure Mathematics (Short Course)","1347"],
  ["Further Mathematics (Short Course)","1348"], ["Drama & Theatre","9801"],
];
const preUEarlyResitCodes = new Set(["9787", "9783", "9788", "9773", "9782"]);
const preUResources: Record<string, ArchiveResource[]> = {
  "9794": [
    {label:"2023–24 syllabus", href:cambridge + "/Images/576697-2023-2024-syllabus.pdf"},
    {label:"2022 syllabus", href:cambridge + "/Images/557659-2022-syllabus.pdf"},
    {label:"June 2022 Paper 1", href:cambridge + "/Images/565675-june-2022-question-paper-01.pdf"},
  ],
};

const names = (titles: string[], detail?: string): WithdrawalRecord[] => titles.map(title => ({title, detail}));

// Use dated awarding-body/regulator evidence. No entry for a new code with substantially
// the same subject, a regional withdrawal only, an upcoming final sitting or BTECs.
export const withdrawalCollections: readonly WithdrawalCollection[] = [
  {
    "id": "legacy-aqa-certificates",
    "title": "Withdrawn AQA Certificates (Level 1/2)",
    "scope": "Level 1/2 · AQA",
    "summary": "The earlier AQA Level 1/2 Certificate family, not GCSE or the current Further Mathematics Certificate. Exact public grade-boundary tables are linked to the relevant page, where numerical rows survive. Papers and specifications are not represented by grade-boundary files.",
    "sources": [
      {
        "label": "Ofqual regulated qualifications register",
        "href": "https://www.gov.uk/find-a-regulated-qualification"
      },
      {
        "label": "AQA historical grade boundary archive",
        "href": "https://www.aqa.org.uk/exams-administration/results-days/grade-boundaries/archive"
      }
    ],
    "records": [
      {
        "title": "English Language",
        "code": "8705",
        "date": "2017-01-31 final certification",
        "detail": "Withdrawn certificate, verified in the Ofqual register. QN: 600/1999/2.",
        "source": "https://www.gov.uk/find-a-regulated-qualification"
      },
      {
        "title": "English Literature",
        "code": "8710",
        "date": "2016-08-31 final certification",
        "detail": "Withdrawn certificate, verified in the Ofqual register. QN: 600/2190/1.",
        "source": "https://www.gov.uk/find-a-regulated-qualification"
      },
      {
        "title": "Chemistry",
        "code": "8402",
        "date": "2017-08-31 final certification",
        "detail": "Withdrawn certificate, verified in the Ofqual register. QN: 600/4410/X.",
        "source": "https://www.gov.uk/find-a-regulated-qualification"
      },
      {
        "title": "Physics",
        "code": "8403",
        "date": "2017-08-31 final certification",
        "detail": "Withdrawn certificate, verified in the Ofqual register. QN: 600/4741/0.",
        "source": "https://www.gov.uk/find-a-regulated-qualification"
      },
      {
        "title": "Biology",
        "code": "8401",
        "date": "2017-08-31 final certification",
        "detail": "Withdrawn certificate, verified in the Ofqual register. QN: 600/4024/5.",
        "source": "https://www.gov.uk/find-a-regulated-qualification"
      },
      {
        "title": "Science (Double Award)",
        "code": "8404",
        "date": "2017-08-31 final certification",
        "detail": "Withdrawn certificate, verified in the Ofqual register. QN: 600/7167/9.",
        "source": "https://www.gov.uk/find-a-regulated-qualification"
      },
      {
        "title": "Use of Mathematics",
        "code": "4351",
        "date": "2018-08-31 final certification",
        "detail": "Withdrawn certificate, verified in the Ofqual register. QN: 500/9480/4.",
        "source": "https://www.gov.uk/find-a-regulated-qualification"
      },
      {
        "title": "History",
        "code": "8045",
        "date": "2017-08-31 final certification",
        "detail": "Withdrawn certificate, verified in the Ofqual register. QN: 600/4411/1.",
        "source": "https://www.gov.uk/find-a-regulated-qualification"
      },
      {
        "title": "Geography",
        "code": "8031",
        "date": "2017-08-31 final certification",
        "detail": "Withdrawn certificate, verified in the Ofqual register. QN: 600/4795/1.",
        "source": "https://www.gov.uk/find-a-regulated-qualification"
      },
      {
        "title": "Preparation for Working Life (Full Course)",
        "code": "4801",
        "date": "2019-08-31 final certification",
        "detail": "Withdrawn certificate, verified in the Ofqual register. QN: 600/7049/3.",
        "source": "https://www.gov.uk/find-a-regulated-qualification"
      },
      {
        "title": "Preparation for Working Life (Short Course)",
        "code": "4800",
        "date": "2019-08-31 final certification",
        "detail": "Withdrawn certificate, verified in the Ofqual register. QN: 100/2292/2 · 100/2293/4.",
        "source": "https://www.gov.uk/find-a-regulated-qualification"
      },
      {
        "title": "Enterprise and Employability (Full Course)",
        "code": "4806",
        "date": "2017-08-31 final certification",
        "detail": "Withdrawn certificate, verified in the Ofqual register. QN: 600/7549/1.",
        "source": "https://www.gov.uk/find-a-regulated-qualification"
      },
      {
        "title": "Enterprise and Employability (Short Course)",
        "code": "4805",
        "date": "2017-08-31 final certification",
        "detail": "Withdrawn certificate, verified in the Ofqual register. QN: 500/3111/9 · 500/3110/7.",
        "source": "https://www.gov.uk/find-a-regulated-qualification"
      },
      {
        "title": "French",
        "code": "8655",
        "date": "2017-08-31 final certification",
        "detail": "Withdrawn certificate, verified in the Ofqual register. QN: 600/5254/5.",
        "source": "https://www.gov.uk/find-a-regulated-qualification"
      },
      {
        "title": "German",
        "code": "8665",
        "date": "2017-08-31 final certification",
        "detail": "Withdrawn certificate, verified in the Ofqual register. QN: 600/5255/7.",
        "source": "https://www.gov.uk/find-a-regulated-qualification"
      },
      {
        "title": "Spanish",
        "code": "8695",
        "date": "2017-08-31 final certification",
        "detail": "Withdrawn certificate, verified in the Ofqual register. QN: 600/5534/0.",
        "source": "https://www.gov.uk/find-a-regulated-qualification"
      },
      {
        "title": "Engineering and Computer Applications",
        "code": "4856",
        "date": "2017-08-31 final certification",
        "detail": "Withdrawn certificate, verified in the Ofqual register. QN: 600/9566/0.",
        "source": "https://www.gov.uk/find-a-regulated-qualification"
      },
      {
        "title": "Engineering and Innovation",
        "code": "4857",
        "date": "2017-08-31 final certification",
        "detail": "Withdrawn certificate, verified in the Ofqual register. QN: 600/9768/1.",
        "source": "https://www.gov.uk/find-a-regulated-qualification"
      }
    ]
  },
  {
    "id": "legacy-pearson-edexcel-certificates",
    "title": "Withdrawn Pearson Edexcel Certificates (Level 1/2)",
    "scope": "Level 1/2 · Pearson Edexcel",
    "summary": "Domestic Edexcel Certificates were withdrawn. These are distinct from International GCSE, although some published assessments were shared. Certification closure dates are from the Ofqual public register; they are not final sitting dates. Only publicly available original documents are listed.",
    "sources": [
      {
        "label": "Ofqual regulated qualifications register",
        "href": "https://www.gov.uk/find-a-regulated-qualification"
      },
      {
        "label": "Pearson archived Certificate Mathematics notice",
        "href": "https://qualifications.pearson.com/en/news-policy/qualifications/edexcel-certificate/edexcel-certificates-in-mathematics-withdrawal-summer-2016.html"
      }
    ],
    "records": [
      {
        "title": "Mathematics",
        "code": "KMA0",
        "date": "2018-08-31 final certification",
        "detail": "Withdrawn domestic Level 1/Level 2 Certificate, verified against Ofqual. QN: 600/0475/7.",
        "source": "https://www.gov.uk/find-a-regulated-qualification"
      },
      {
        "title": "Biology",
        "code": "KBI0",
        "date": "2018-08-31 final certification",
        "detail": "Withdrawn domestic Level 1/Level 2 Certificate, verified against Ofqual. QN: 600/3247/9.",
        "source": "https://www.gov.uk/find-a-regulated-qualification"
      },
      {
        "title": "Chemistry",
        "code": "KCH0",
        "date": "2018-08-31 final certification",
        "detail": "Withdrawn domestic Level 1/Level 2 Certificate, verified against Ofqual. QN: 600/3246/7.",
        "source": "https://www.gov.uk/find-a-regulated-qualification"
      },
      {
        "title": "Physics",
        "code": "KPH0",
        "date": "2018-08-31 final certification",
        "detail": "Withdrawn domestic Level 1/Level 2 Certificate, verified against Ofqual. QN: 600/3248/0.",
        "source": "https://www.gov.uk/find-a-regulated-qualification"
      },
      {
        "title": "Science (Double Award)",
        "code": "KSC0",
        "date": "2018-08-31 final certification",
        "detail": "Withdrawn domestic Level 1/Level 2 Certificate, verified against Ofqual. QN: 600/3249/2.",
        "source": "https://www.gov.uk/find-a-regulated-qualification"
      },
      {
        "title": "English Language",
        "code": "KEA0",
        "date": "2018-08-31 final certification",
        "detail": "Withdrawn domestic Level 1/Level 2 Certificate, verified against Ofqual. QN: 600/0138/0.",
        "source": "https://www.gov.uk/find-a-regulated-qualification"
      },
      {
        "title": "English Literature",
        "code": "KET0",
        "date": "2017-08-31 final certification",
        "detail": "Withdrawn domestic Level 1/Level 2 Certificate, verified against Ofqual. QN: 600/0141/0.",
        "source": "https://www.gov.uk/find-a-regulated-qualification"
      },
      {
        "title": "History",
        "code": "KHI0",
        "date": "2018-08-31 final certification",
        "detail": "Withdrawn domestic Level 1/Level 2 Certificate, verified against Ofqual. QN: 600/3622/9.",
        "source": "https://www.gov.uk/find-a-regulated-qualification"
      },
      {
        "title": "Geography",
        "code": "KGE0",
        "date": "2018-08-31 final certification",
        "detail": "Withdrawn domestic Level 1/Level 2 Certificate, verified against Ofqual. QN: 600/3215/7.",
        "source": "https://www.gov.uk/find-a-regulated-qualification"
      },
      {
        "title": "French",
        "code": "KFR0",
        "date": "2018-08-31 final certification",
        "detail": "Withdrawn domestic Level 1/Level 2 Certificate, verified against Ofqual. QN: 600/4422/6.",
        "source": "https://www.gov.uk/find-a-regulated-qualification"
      },
      {
        "title": "German",
        "code": "KGN0",
        "date": "2018-08-31 final certification",
        "detail": "Withdrawn domestic Level 1/Level 2 Certificate, verified against Ofqual. QN: 600/4518/8.",
        "source": "https://www.gov.uk/find-a-regulated-qualification"
      },
      {
        "title": "Spanish",
        "code": "KSP0",
        "date": "2018-08-31 final certification",
        "detail": "Withdrawn domestic Level 1/Level 2 Certificate, verified against Ofqual. QN: 600/4423/8.",
        "source": "https://www.gov.uk/find-a-regulated-qualification"
      },
      {
        "title": "Chinese",
        "code": "KCN0",
        "date": "2019-08-31 final certification",
        "detail": "Withdrawn domestic Level 1/Level 2 Certificate, verified against Ofqual. QN: 600/4419/6.",
        "source": "https://www.gov.uk/find-a-regulated-qualification"
      }
    ]
  },
  {
    "id": "legacy-pearson-elc",
    "title": "Earlier Pearson Edexcel Entry Level Certificates",
    "scope": "Entry level · Pearson Edexcel",
    "classification": "superseded-specification",
    "summary": "Historical school-subject certificates, separated where earlier or later assessment codes differ. The register confirms certification closure; current Entry Level courses are not included.",
    "sources": [
      {
        "label": "Ofqual regulated qualifications register",
        "href": "https://www.gov.uk/find-a-regulated-qualification"
      },
      {
        "label": "Pearson archived qualification notice",
        "href": "https://qualifications.pearson.com/en/news-policy/qualifications/general-news/our-legacy-ELC-GCSE-AS-and-A-level-legacy-qualifications-are-being-archived.html"
      }
    ],
    "records": [
      {
        "title": "Mathematics",
        "code": "8922",
        "date": "2018-08-31 final certification",
        "source": "https://www.gov.uk/find-a-regulated-qualification",
        "detail": "Withdrawn qualification, verified against Ofqual’s public register. Original archived materials only. QN: 100/1062/2."
      },
      {
        "title": "English",
        "code": "8912",
        "date": "2012-08-31 final certification",
        "source": "https://www.gov.uk/find-a-regulated-qualification",
        "detail": "Withdrawn qualification, verified against Ofqual’s public register. Original archived materials only. QN: 100/1064/6."
      },
      {
        "title": "Physical Education",
        "code": "8930",
        "date": "2018-08-31 final certification",
        "source": "https://www.gov.uk/find-a-regulated-qualification",
        "detail": "Withdrawn qualification, verified against Ofqual’s public register. Original archived materials only. QN: 100/1061/0."
      },
      {
        "title": "Information and Communication Technology",
        "code": "8918",
        "date": "2012-08-31 final certification",
        "source": "https://www.gov.uk/find-a-regulated-qualification",
        "detail": "Withdrawn qualification, verified against Ofqual’s public register. Original archived materials only. QN: 100/1942/X."
      },
      {
        "title": "Modern Foreign Languages",
        "code": "8924 / 8926 / 8928",
        "date": "2018-08-31 final certification",
        "source": "https://www.gov.uk/find-a-regulated-qualification",
        "detail": "Common certificate and specification; French 8924, German 8926, Spanish 8928. QN: 100/1065/8."
      },
      {
        "title": "Religious Studies (2001 edition)",
        "code": "8932",
        "date": "2013-08-31 final certification",
        "source": "https://www.gov.uk/find-a-regulated-qualification",
        "detail": "Withdrawn qualification, verified against Ofqual’s public register. Original archived materials only. QN: 100/1051/8."
      },
      {
        "title": "Religious Studies (2012 edition)",
        "code": "8933",
        "date": "2018-08-31 final certification",
        "source": "https://www.gov.uk/find-a-regulated-qualification",
        "detail": "Withdrawn qualification, verified against Ofqual’s public register. Original archived materials only. QN: 600/4681/8."
      },
      {
        "title": "Geography (2012 edition)",
        "code": "8915",
        "date": "2018-08-31 final certification",
        "source": "https://www.gov.uk/find-a-regulated-qualification",
        "detail": "Withdrawn qualification, verified against Ofqual’s public register. Original archived materials only. QN: 600/5078/0."
      },
      {
        "title": "Design and Technology (earlier edition)",
        "code": "8910",
        "date": "2016-06-30 final certification",
        "source": "https://www.gov.uk/find-a-regulated-qualification",
        "detail": "Withdrawn qualification, verified against Ofqual’s public register. Original archived materials only. QN: 100/2620/4."
      },
      {
        "title": "Design and Technology (2013 edition)",
        "code": "8911",
        "date": "2018-08-31 final certification",
        "source": "https://www.gov.uk/find-a-regulated-qualification",
        "detail": "Withdrawn qualification, verified against Ofqual’s public register. Original archived materials only. QN: 600/7160/6."
      },
      {
        "title": "Science (2013 edition)",
        "code": "8939",
        "date": "2018-08-31 final certification",
        "source": "https://www.gov.uk/find-a-regulated-qualification",
        "detail": "Withdrawn qualification, verified against Ofqual’s public register. Original archived materials only. QN: 600/7881/9."
      }
    ]
  },
  {
    "id": "legacy-pearson-digital-applications",
    "title": "Earlier Pearson Edexcel Digital Applications (AiDA, CiDA and DiDA)",
    "scope": "Level 1/2 · Pearson Edexcel",
    "classification": "superseded-specification",
    "summary": "The 2005 IT Users awards and later 2012/2014 suite are all closed; earlier units and cash-ins are kept distinct from redesigned units. Some common Level 2 units were shared by both later Certificate and Diploma.",
    "sources": [
      {
        "label": "Ofqual regulated qualifications register",
        "href": "https://www.gov.uk/find-a-regulated-qualification"
      }
    ],
    "records": [
      {
        "title": "Digital Applications for IT Users (2005 Level 1)",
        "code": "D101–D105 · GA1DA / GC1DA / GE1DA / GD1DA",
        "date": "2014-10-31 final certification",
        "source": "https://www.gov.uk/find-a-regulated-qualification",
        "detail": "Earlier award, certificate, extended certificate and diploma. QN: 100/5322/0 · 100/5323/2 · 100/5324/4 · 100/6441/2."
      },
      {
        "title": "Digital Applications for IT Users (2005 Level 2)",
        "code": "D201–D205 · GA2DA / GC2DA / GE2DA / GD2DA",
        "date": "2014-10-31 final certification",
        "source": "https://www.gov.uk/find-a-regulated-qualification",
        "detail": "Earlier award, certificate, extended certificate and diploma. QN: 100/5325/6 · 100/5326/8 · 100/5327/X · 100/6442/4."
      },
      {
        "title": "Level 1 Certificate and Diploma in Digital Applications (2014)",
        "code": "DA101–DA105 · GCDA1 / GDDA1",
        "date": "2021-08-31 final certification",
        "source": "https://www.gov.uk/find-a-regulated-qualification",
        "detail": "Later CiDA and DiDA qualification sizes; no accredited final Level 1 specification verified in this pass. QN: 601/3256/5 · 601/3257/7."
      },
      {
        "title": "Level 2 Certificate in Digital Applications (2012)",
        "code": "DA201–DA204 · CDA20 / GCDA2",
        "date": "2021-08-31 final certification",
        "source": "https://www.gov.uk/find-a-regulated-qualification",
        "detail": "Later CiDA route; first certification June 2014. QN: 600/6627/1."
      },
      {
        "title": "Level 2 Diploma in Digital Applications (2014)",
        "code": "DA201–DA205 · GDDA2",
        "date": "2021-08-31 final certification",
        "source": "https://www.gov.uk/find-a-regulated-qualification",
        "detail": "Later DiDA route; first assessment June 2015, shared Level 2 units and additional coding unit. QN: 601/4650/3."
      }
    ]
  },
  {
    "id": "legacy-pearson-primary-lower-secondary-2011",
    "title": "Pearson Edexcel International Primary & Lower Secondary Curriculum (2011)",
    "scope": "Pre-GCSE · Pearson Edexcel",
    "classification": "superseded-specification",
    "summary": "The former PLSC programme assessed Year 6 and Year 9, last assessed June 2019. Separate from the iPrimary/iLowerSecondary awards first taught in 2018.",
    "sources": [
      {
        "label": "Pearson transition timeline · last legacy exam June 2019",
        "href": "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/General/PEDX_Slide%20Deck_iProgress%20Overview_CENTRETOOLKITVERSION.pdf#page=19"
      }
    ],
    "records": [
      {
        "title": "Primary English",
        "code": "JEH01",
        "date": "June 2019 final legacy examinations",
        "source": "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/General/PEDX_Slide%20Deck_iProgress%20Overview_CENTRETOOLKITVERSION.pdf#page=19",
        "detail": "Official legacy curriculum and Achievement Test resources. Sample schemes of work are labelled as samples."
      },
      {
        "title": "Primary Mathematics",
        "code": "JMA01",
        "date": "June 2019 final legacy examinations",
        "source": "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/General/PEDX_Slide%20Deck_iProgress%20Overview_CENTRETOOLKITVERSION.pdf#page=19",
        "detail": "Official legacy curriculum and Achievement Test resources. Sample schemes of work are labelled as samples."
      },
      {
        "title": "Primary Science",
        "code": "JSC01",
        "date": "June 2019 final legacy examinations",
        "source": "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/General/PEDX_Slide%20Deck_iProgress%20Overview_CENTRETOOLKITVERSION.pdf#page=19",
        "detail": "Official legacy curriculum and Achievement Test resources. Sample schemes of work are labelled as samples."
      },
      {
        "title": "Lower Secondary English",
        "code": "LEH01",
        "date": "June 2019 final legacy examinations",
        "source": "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/General/PEDX_Slide%20Deck_iProgress%20Overview_CENTRETOOLKITVERSION.pdf#page=19",
        "detail": "Official legacy curriculum and Achievement Test resources. Sample schemes of work are labelled as samples."
      },
      {
        "title": "Lower Secondary Mathematics",
        "code": "LMA01",
        "date": "June 2019 final legacy examinations",
        "source": "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/General/PEDX_Slide%20Deck_iProgress%20Overview_CENTRETOOLKITVERSION.pdf#page=19",
        "detail": "Official legacy curriculum and Achievement Test resources. Sample schemes of work are labelled as samples."
      },
      {
        "title": "Lower Secondary Science",
        "code": "LSC01",
        "date": "June 2019 final legacy examinations",
        "source": "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/General/PEDX_Slide%20Deck_iProgress%20Overview_CENTRETOOLKITVERSION.pdf#page=19",
        "detail": "Official legacy curriculum and Achievement Test resources. Sample schemes of work are labelled as samples."
      }
    ]
  },
  {
    "id": "legacy-pearson-functional-skills-2010",
    "title": "Earlier Pearson Edexcel Functional Skills (2010 suite)",
    "scope": "Entry level · Level 1/2 · Pearson Edexcel",
    "classification": "superseded-specification",
    "summary": "Original pre-reform English and mathematics, and retired ICT (not current Digital Functional Skills). English and maths finished by December 2020; Pearson ICT final assessments were June 2024 and final certification was August 2024. Entry 1–3 resources are grouped by subject, with each level identified in the document label.",
    "sources": [
      {
        "label": "English / Mathematics legacy end-date extension",
        "href": "https://qualifications.pearson.com/en/news-policy/qualifications/new-apprenticeships/update-on-functional-skills-legacy-extension.html"
      },
      {
        "label": "ICT withdrawal notice",
        "href": "https://qualifications.pearson.com/en/news-policy/subject-updates/ict/functional-skills-june-update.html"
      }
    ],
    "records": [
      {
        "title": "English (Entry 1–3)",
        "code": "500/8494/X · 500/8467/7 · 500/8464/1",
        "date": "December 2020 final certification",
        "source": "https://qualifications.pearson.com/en/news-policy/qualifications/new-apprenticeships/update-on-functional-skills-legacy-extension.html",
        "detail": "Earlier Functional Skills qualification; not the current specification. Only public indexed and verified original documents are listed. Combined archive bundles may include older assessment and marking materials."
      },
      {
        "title": "English (Level 1)",
        "code": "500/8700/9",
        "date": "December 2020 final certification",
        "source": "https://qualifications.pearson.com/en/news-policy/qualifications/new-apprenticeships/update-on-functional-skills-legacy-extension.html",
        "detail": "Earlier Functional Skills qualification; not the current specification. Only public indexed and verified original documents are listed. Combined archive bundles may include older assessment and marking materials."
      },
      {
        "title": "English (Level 2)",
        "code": "500/8683/2",
        "date": "December 2020 final certification",
        "source": "https://qualifications.pearson.com/en/news-policy/qualifications/new-apprenticeships/update-on-functional-skills-legacy-extension.html",
        "detail": "Earlier Functional Skills qualification; not the current specification. Only public indexed and verified original documents are listed. Combined archive bundles may include older assessment and marking materials."
      },
      {
        "title": "Mathematics (Entry 1–3)",
        "code": "500/9172/4 · 500/9196/7 · 500/9295/9",
        "date": "December 2020 final certification",
        "source": "https://qualifications.pearson.com/en/news-policy/qualifications/new-apprenticeships/update-on-functional-skills-legacy-extension.html",
        "detail": "Earlier Functional Skills qualification; not the current specification. Only public indexed and verified original documents are listed. Combined archive bundles may include older assessment and marking materials."
      },
      {
        "title": "Mathematics (Level 1)",
        "code": "500/8906/7",
        "date": "December 2020 final certification",
        "source": "https://qualifications.pearson.com/en/news-policy/qualifications/new-apprenticeships/update-on-functional-skills-legacy-extension.html",
        "detail": "Earlier Functional Skills qualification; not the current specification. Only public indexed and verified original documents are listed. Combined archive bundles may include older assessment and marking materials."
      },
      {
        "title": "Mathematics (Level 2)",
        "code": "500/8907/9",
        "date": "December 2020 final certification",
        "source": "https://qualifications.pearson.com/en/news-policy/qualifications/new-apprenticeships/update-on-functional-skills-legacy-extension.html",
        "detail": "Earlier Functional Skills qualification; not the current specification. Only public indexed and verified original documents are listed. Combined archive bundles may include older assessment and marking materials."
      },
      {
        "title": "ICT (Entry 1–3)",
        "code": "500/9112/8 · 500/9104/9 · 500/8500/1",
        "date": "August 2024 final certification",
        "source": "https://qualifications.pearson.com/en/news-policy/subject-updates/ict/functional-skills-june-update.html",
        "detail": "Earlier Functional Skills qualification; not the current specification. Only public indexed and verified original documents are listed. Combined archive bundles may include older assessment and marking materials."
      },
      {
        "title": "ICT (Level 1)",
        "code": "500/9468/3",
        "date": "August 2024 final certification",
        "source": "https://qualifications.pearson.com/en/news-policy/subject-updates/ict/functional-skills-june-update.html",
        "detail": "Earlier Functional Skills qualification; not the current specification. Only public indexed and verified original documents are listed. Combined archive bundles may include older assessment and marking materials."
      },
      {
        "title": "ICT (Level 2)",
        "code": "500/9827/5",
        "date": "August 2024 final certification",
        "source": "https://qualifications.pearson.com/en/news-policy/subject-updates/ict/functional-skills-june-update.html",
        "detail": "Earlier Functional Skills qualification; not the current specification. Only public indexed and verified original documents are listed. Combined archive bundles may include older assessment and marking materials."
      }
    ]
  },
  {
    "id": "legacy-ocr-functional-skills-2010",
    "title": "OCR Functional Skills English and Mathematics (pre-2019)",
    "scope": "Entry level · Level 1/2 · OCR",
    "summary": "Earlier Functional Skills courses, replaced in September 2019 and subsequently withdrawn. Normal certification ended 31 December 2020; specific Level 1/2 apprentices had an extension to 21 May 2021.",
    "classification": "superseded-specification",
    "sources": [
      {
        "label": "OCR final withdrawal arrangements",
        "href": "https://www.ocr.org.uk/administration/support-and-tools/subject-updates/functional-skills-qualifications-withdrawal-596624/"
      },
      {
        "label": "Apprentice-only extension",
        "href": "https://www.ocr.org.uk/administration/support-and-tools/subject-updates/functional-skills-legacy-level1-level2-extension-603968/"
      }
    ],
    "records": [
      {
        "title": "Mathematics (Entry 1–3)",
        "code": "09862 / 09863 / 09864",
        "date": "December 2020 certification",
        "source": "https://www.ocr.org.uk/administration/support-and-tools/subject-updates/functional-skills-qualifications-withdrawal-596624/",
        "detail": "Separate withdrawn OCR qualification route. Only public original documents are listed."
      },
      {
        "title": "Mathematics (Level 1)",
        "code": "09865",
        "date": "December 2020; apprentice-only certification May 2021",
        "source": "https://www.ocr.org.uk/administration/support-and-tools/subject-updates/functional-skills-legacy-level1-level2-extension-603968/",
        "detail": "Separate withdrawn OCR qualification route. Only public original documents are listed."
      },
      {
        "title": "Mathematics (Level 2)",
        "code": "09866",
        "date": "December 2020; apprentice-only certification May 2021",
        "source": "https://www.ocr.org.uk/administration/support-and-tools/subject-updates/functional-skills-legacy-level1-level2-extension-603968/",
        "detail": "Separate withdrawn OCR qualification route. Only public original documents are listed."
      },
      {
        "title": "English (Entry 1–3)",
        "code": "09495 / 09496 / 09497",
        "date": "December 2020 certification",
        "source": "https://www.ocr.org.uk/administration/support-and-tools/subject-updates/functional-skills-qualifications-withdrawal-596624/",
        "resources": [],
        "detail": "Withdrawal confirmed; no public original assessment document verified in this pass."
      },
      {
        "title": "English (Level 1)",
        "code": "09498",
        "date": "December 2020; apprentice-only certification May 2021",
        "source": "https://www.ocr.org.uk/administration/support-and-tools/subject-updates/functional-skills-legacy-level1-level2-extension-603968/",
        "resources": [],
        "detail": "Withdrawal confirmed; no public original assessment document verified in this pass."
      },
      {
        "title": "English (Level 2)",
        "code": "09499",
        "date": "December 2020; apprentice-only certification May 2021",
        "source": "https://www.ocr.org.uk/administration/support-and-tools/subject-updates/functional-skills-legacy-level1-level2-extension-603968/",
        "resources": [],
        "detail": "Withdrawal confirmed; no public original assessment document verified in this pass."
      }
    ]
  },
  {
    "id": "legacy-ocr-functional-skills-reformed-2019",
    "title": "OCR Functional Skills English and Mathematics (2019 reform)",
    "scope": "Entry level · Level 1/2 · OCR",
    "summary": "OCR’s reformed English and mathematics qualifications, first taught September 2019 and withdrawn from January 2021 certification. A different suite from the preceding qualifications and other boards’ current courses.",
    "classification": "superseded-specification",
    "sources": [
      {
        "label": "OCR final withdrawal arrangements",
        "href": "https://www.ocr.org.uk/administration/support-and-tools/subject-updates/functional-skills-qualifications-withdrawal-596624/"
      }
    ],
    "records": [
      {
        "title": "Mathematics (Entry 1–3)",
        "code": "08845 / 08846 / 08847",
        "date": "January 2021 certification",
        "source": "https://www.ocr.org.uk/administration/support-and-tools/subject-updates/functional-skills-qualifications-withdrawal-596624/",
        "detail": "Separate withdrawn OCR qualification route. Only public original documents are listed."
      },
      {
        "title": "Mathematics (Level 1)",
        "code": "08848",
        "date": "January 2021 certification",
        "source": "https://www.ocr.org.uk/administration/support-and-tools/subject-updates/functional-skills-qualifications-withdrawal-596624/",
        "detail": "Separate withdrawn OCR qualification route. Only public original documents are listed."
      },
      {
        "title": "Mathematics (Level 2)",
        "code": "08849",
        "date": "January 2021 certification",
        "source": "https://www.ocr.org.uk/administration/support-and-tools/subject-updates/functional-skills-qualifications-withdrawal-596624/",
        "detail": "Separate withdrawn OCR qualification route. Only public original documents are listed."
      },
      {
        "title": "English (Entry 1–3)",
        "code": "08840 / 08841 / 08842",
        "date": "January 2021 certification",
        "source": "https://www.ocr.org.uk/administration/support-and-tools/subject-updates/functional-skills-qualifications-withdrawal-596624/",
        "resources": [],
        "detail": "Withdrawal confirmed; no public original assessment document verified in this pass."
      },
      {
        "title": "English (Level 1)",
        "code": "08843",
        "date": "January 2021 certification",
        "source": "https://www.ocr.org.uk/administration/support-and-tools/subject-updates/functional-skills-qualifications-withdrawal-596624/",
        "resources": [],
        "detail": "Withdrawal confirmed; no public original assessment document verified in this pass."
      },
      {
        "title": "English (Level 2)",
        "code": "08844",
        "date": "January 2021 certification",
        "source": "https://www.ocr.org.uk/administration/support-and-tools/subject-updates/functional-skills-qualifications-withdrawal-596624/",
        "resources": [],
        "detail": "Withdrawal confirmed; no public original assessment document verified in this pass."
      }
    ]
  },
  {
    "id": "legacy-ap-course-descriptions",
    "title": "Earlier AP course descriptions",
    "scope": "AP · College Board",
    "classification": "superseded-specification",
    "summary": "Historic published course descriptions for continuing AP subjects, separate from current curriculum and exam formats.",
    "sources": [],
    "records": [
      {
        "title": "AP European History",
        "date": "May 2006 / May 2007 edition"
      },
      {
        "title": "AP Human Geography",
        "date": "May 2006 / May 2007 edition"
      }
    ]
  },
  {
    "id": "legacy-ocr-cambridge-nationals",
    "title": "Earlier OCR Cambridge Nationals (withdrawn 2023\u201324)",
    "scope": "Level 1/2 \u00b7 OCR Cambridge Nationals",
    "classification": "superseded-specification",
    "summary": "The earlier suite was withdrawn after June 2023, with a January 2024 resit-only opportunity for examined units. Award and Certificate routes that share a specification and examined unit are grouped; current redeveloped qualifications remain separate.",
    "sources": [
      {
        "label": "OCR withdrawal notice (June 2022)",
        "href": "https://www.ocr.org.uk/administration/support-and-tools/subject-updates/cambridge-nationals-redevelopment-654717/"
      }
    ],
    "records": [
      {
        "title": "Sport Science",
        "code": "J802 / J812",
        "date": "June 2023 final assessment; January 2024 examined-unit resit opportunity",
        "detail": "Earlier Cambridge National specification; examined unit R041. Resit series availability and documents vary by unit. Separate from redeveloped qualifications."
      },
      {
        "title": "Sport Studies",
        "code": "J803 / J813",
        "date": "June 2023 final assessment; January 2024 examined-unit resit opportunity",
        "detail": "Earlier Cambridge National specification; examined unit R051. Resit series availability and documents vary by unit. Separate from redeveloped qualifications."
      },
      {
        "title": "Health and Social Care",
        "code": "J801 / J811",
        "date": "June 2023 final assessment; January 2024 examined-unit resit opportunity",
        "detail": "Earlier Cambridge National specification; examined unit R021. Resit series availability and documents vary by unit. Separate from redeveloped qualifications."
      },
      {
        "title": "Engineering Design",
        "code": "J831 / J841",
        "date": "June 2023 final assessment; January 2024 examined-unit resit opportunity",
        "detail": "Earlier Cambridge National specification; examined unit R105. Resit series availability and documents vary by unit. Separate from redeveloped qualifications."
      },
      {
        "title": "Engineering Manufacture",
        "code": "J832 / J842",
        "date": "June 2023 final assessment; January 2024 examined-unit resit opportunity",
        "detail": "Earlier Cambridge National specification; examined unit R109. Resit series availability and documents vary by unit. Separate from redeveloped qualifications."
      },
      {
        "title": "Principles in Engineering and Engineering Business",
        "code": "J830 / J840",
        "date": "June 2023 final assessment; January 2024 examined-unit resit opportunity",
        "detail": "Earlier Cambridge National specification; examined unit R101. Resit series availability and documents vary by unit. Separate from redeveloped qualifications."
      },
      {
        "title": "Systems Control in Engineering",
        "code": "J833 / J843",
        "date": "June 2023 final assessment; January 2024 examined-unit resit opportunity",
        "detail": "Earlier Cambridge National specification; examined unit R113. Resit series availability and documents vary by unit. Separate from redeveloped qualifications."
      },
      {
        "title": "Creative iMedia",
        "code": "J807 / J817",
        "date": "June 2023 final assessment; January 2024 examined-unit resit opportunity",
        "detail": "Earlier Cambridge National specification; examined unit R081. Resit series availability and documents vary by unit. Separate from redeveloped qualifications."
      },
      {
        "title": "Child Development",
        "code": "J818",
        "date": "June 2023 final assessment; January 2024 examined-unit resit opportunity",
        "detail": "Earlier Cambridge National specification; examined unit R018. Resit series availability and documents vary by unit. Separate from redeveloped qualifications."
      },
      {
        "title": "Enterprise and Marketing",
        "code": "J819",
        "date": "June 2023 final assessment; January 2024 examined-unit resit opportunity",
        "detail": "Earlier Cambridge National specification; examined unit R064. Resit series availability and documents vary by unit. Separate from redeveloped qualifications."
      },
      {
        "title": "Information Technologies",
        "code": "J808",
        "date": "June 2023 final assessment; January 2024 examined-unit resit opportunity",
        "detail": "Earlier Cambridge National specification; examined unit R012. Resit series availability and documents vary by unit. Separate from redeveloped qualifications."
      }
    ]
  },
  {
    id: "legacy-ib-dp-syllabuses",
    title: "Earlier IB Diploma Programme syllabuses",
    scope: "IB Diploma Programme",
    classification: "superseded-specification",
    summary: "Official earlier guides for subjects that continue on a newer syllabus. They do not describe the current assessment and are not a claim that the subject has been withdrawn.",
    sources: [],
    records: [
      {title:"Marine Science",code:"SL",date:"2016–2025 assessment edition",detail:"The previous school-based syllabus, separate from the syllabus first assessed in 2026. No publicly verified complete examination paper is linked.",source:"https://www.ibo.org/programmes/diploma-programme/curriculum/other-dp-subjects-offered-by-the-ib/",resources:[{label:"IB Marine Science full subject guide · first assessment 2016, last assessment 2025",href:"https://www.ibo.org/globalassets/new-structure/university-admission/pdfs/subject-guides/marine-science-guide-sbs-last-assessment-2025.pdf"}]},
    ],
  },
  {
    id: "legacy-cambridge-international-2024-2026",
    title: "Cambridge International earlier syllabus codes (2024–2026)",
    scope: "Cambridge · IGCSE · AS & A Level",
    classification: "superseded-specification",
    summary: "Earlier syllabus codes with withdrawal or replacement confirmed on Cambridge’s current public qualification pages. Replacement qualifications are listed separately.",
    sources: [],
    records: [
      {title:"International AS Level French Language",code:"8682",date:"November 2024",source:"https://www.cambridgeinternational.org/programmes-and-qualifications/cambridge-international-as-level-french-language-8028/",detail:"Replaced by AS Level French Language (8028)."},
      {title:"International A Level French",code:"9716",date:"June 2024",source:"https://www.cambridgeinternational.org/programmes-and-qualifications/cambridge-international-as-and-a-level-french-language-literature-9898/",detail:"Replaced by A Level French Language & Literature (9898)."},
      {title:"International AS Level German Language",code:"8683",date:"November 2024",source:"https://www.cambridgeinternational.org/programmes-and-qualifications/cambridge-international-as-level-german-language-8027/",detail:"Replaced by AS Level German Language (8027)."},
      {title:"International A Level German",code:"9717",date:"November 2024",source:"https://www.cambridgeinternational.org/programmes-and-qualifications/cambridge-international-as-and-a-level-german-9897/",detail:"Replaced by A Level German Language & Literature (9897)."},
      {title:"IGCSE Mathematics (US)",code:"0444",date:"June 2025",source:"https://www.cambridgeinternational.org/programmes-and-qualifications/cambridge-igcse-mathematics-us-0444/",detail:"US-specific Mathematics syllabus; other Cambridge IGCSE Mathematics qualifications continue."},
      {title:"IGCSE Arabic First Language (9–1)",code:"7184",date:"November 2026",source:"https://www.cambridgeinternational.org/programmes-and-qualifications/cambridge-igcse-arabic-9-1-first-language-7184/",detail:"Earlier 9–1 First Language route. Other Arabic qualifications are not included in this withdrawal."},
      {title:"IGCSE Literature (Spanish)",code:"0488",date:"November 2024",source:"https://help.cambridgeinternational.org/hc/en-gb/articles/28458955603346-What-is-the-difference-between-Cambridge-IGCSE-Literature-Spanish-0488-and-Cambridge-IGCSE-Literature-in-Spanish-0474",detail:"Replaced by Literature in Spanish (0474), first assessed June 2025."},
    ],
  },
  {
    id: "legacy-wjec-additional-mathematics",
    title: "Earlier WJEC Level 2 Additional Mathematics",
    scope: "Level 2 · WJEC",
    classification: "superseded-specification",
    summary: "The 2010 specification (one 9550/01 written paper) is distinct from the newer unit-based qualification taught from 2026.",
    sources: [],
    records: [{ title:"Additional Mathematics",code:"955001 · 500/7929/3",date:"Summer 2026 final full assessment; possible Summer 2027 resit",source:"https://www.wjec.co.uk/qualifications/additional-mathematics-level-2-legacy/",detail:"Includes the earlier public papers, mark schemes, modified papers, specification, specimen and examiner reports." }],
  },
  {
    id: "legacy-wjec-gce-modular",
    title: "Earlier WJEC modular AS and A Level",
    scope: "AS / A Level · WJEC",
    classification: "superseded-specification",
    summary: "Older ET and GL unit codes in the awarding body's public past-paper catalogue. Papers and mark schemes are kept apart from the Eduqas linear reformed qualifications. Older standalone specifications are not currently verified.",
    sources: [],
    records: [
      { title:"Electronics",code:"214101 (AS) · 314101 (A Level)",date:"2019 (public legacy papers)",detail:"ET1–ET6 modular units; reformed A490/B490 components are not included.",source:"https://www.wjec.co.uk/qualifications/electronics-asa-level/" },
      { title:"Geology",code:"221101 (AS) · 321101 (A Level)",date:"June 2019 final resit",detail:"GL1–GL6 modular units; reformed A480/B480 components are not included.",source:"https://www.wjec.co.uk/qualifications/geology-asa-level/",resources:[{label:"September 2018 official notice of final GL1–6 resit in June 2019",href:"https://www.wjec.co.uk/media/rycb4qaa/gce-asa-geology-newsletter-september-2018-eduqas.pdf"}] },
    ],
  },
  {
    id: "legacy-wjec-gcse-pre-reform",
    title: "Earlier WJEC GCSE (pre-reform)",
    scope: "GCSE · WJEC",
    classification: "superseded-specification",
    summary: "Older papers from the pre-reform GCSE courses, separately listed from the 9–1 specifications. Older standalone specifications are not currently verified.",
    sources: [],
    records: [
      {title:"Electronics",code:"4160LA · 4160SA",date:"2018 (public legacy papers)",source:"https://www.wjec.co.uk/qualifications/electronics-gcse/",detail:"Linear and unitised cash-in codes; earlier E1/E2 unit papers."},
      {title:"Geology",code:"4250/01",date:"2018 final legacy assessment",source:"https://www.wjec.co.uk/qualifications/geology-gcse/",detail:"The earlier theory paper (paper version of the on-screen assessment) and public examiner report; the 9–1 course awarded from 2019 is separate."},
    ],
  },
  {
    id: "wjec-withdrawn-vocational",
    title: "Earlier WJEC / Eduqas Level 1/2 vocational awards",
    scope: "Level 1/2 · WJEC / Eduqas",
    classification: "superseded-specification",
    summary: "Earlier vocational award specifications with published withdrawal arrangements. These pages are archive resources, not newly offered subjects.",
    sources: [],
    records: [{title:"Event Operations", code:"601/7702/0", date:"Summer 2026 final award; January 2027 resit", detail:"2017 teaching specification, with the final examination resit explained in the September 2025 qualification newsletter.", source:"https://www.eduqas.co.uk/qualifications/event-operations-level-12/", resources:[{label:"September 2025 withdrawal and resit notice",href:"https://www.wjec.co.uk/media/lmwjwv01/september-newsletter-l1-2-event-operations.pdf"}]}],
  },
  {
    id: "wjec-withdrawn-applied-level-3",
    title: "Earlier WJEC / Eduqas Level 3 applied qualifications",
    scope: "Level 3 · WJEC / Eduqas",
    classification: "superseded-specification",
    summary: "Historical applied certificates and diplomas with published withdrawal announcements. Keep these assessment editions separate from newer qualifications; Medical Science may still have a final examination resit in 2027.",
    sources: [],
    records: [
      { title: "Medical Science", code: "601/7651/9 · 601/7644/1", date: "Summer 2026 final full assessment; possible Summer 2027 examination resit", detail: "Applied Certificate and Diploma, teaching from 2016. The newer Alternative Academic Qualification is separate.", source: "https://www.wjec.co.uk/qualifications/medical-science-level-3/" },
      { title: "Health and Social Care", code: "603/0856/4 · 603/0857/6", date: "Summer 2026 final award", detail: "Applied Certificate and Diploma. The 2017 teaching cohort used version 1, with first certification in 2019 and a resit in 2020. The supplied specification and sample assessment are version 2, for teaching from 2018.", source: "https://www.eduqas.co.uk/qualifications/health-and-social-care-level-3/" },
      { title: "Professional Construction Practice", code: "603/0822/9", date: "Summer 2025 final award", detail: "Applied Diploma, teaching from 2018.", source: "https://www.eduqas.co.uk/qualifications/professional-construction-practice-level-3-this-qualification-has-been-withdrawn/" },
      { title: "Applied Business", code: "603/0820/5 · 603/0821/7", date: "Summer 2025 final award", detail: "Applied Certificate and Diploma. Archive only, not a current ElevateU subject.", source: "https://www.wjec.co.uk/qualifications/business-level-3-this-qualification-has-been-withdrawn/" },
    ],
  },
  {
    id:"pre-u", title:"Cambridge Pre-U", scope:"Level 3 · Cambridge International",
    summary:"Withdrawn in full. Most subjects last ran for new candidates in June 2023 and offered a final resit in June 2024. Some courses ended earlier.",
    sources:[{label:"Cambridge withdrawal and subject list",href:preU},{label:"Final exam and resit schedule",href:preUTimetable},{label:"Earlier withdrawals",href:earlyPreU}],
    records:[
      {title:"Cambridge Pre-U Diploma",code:"PREU",resources:[{label:"Diploma syllabus",href:cambridge + "/images/184237-cambridge-pre-u-diploma-syllabus.pdf"}]},
      ...preUSubjects.map(([title,code]) => ({
        title,code,date:preUEarlyResitCodes.has(code) ? "June 2023 final resit" : "June 2024 final resit",
        resources:preUResources[code],
      })),
      ...oldPreUSubjects.map(([title,code]) => ({title,code,date:"June 2018",source:earlyPreU})),
      {title:"Classical Heritage",code:"9786",date:"June 2015",source:cambridge+"/images/164736-syllabus-changes-2014-including-cambridge-pre-u-.pdf#page=99"},
      {title:"Comparative Government and Politics",code:"9770",source:cambridge+"/images/164736-syllabus-changes-2014-including-cambridge-pre-u-.pdf#page=99"},
      {title:"Sports Science",code:"9793",date:"June 2015",source:cambridge+"/images/164736-syllabus-changes-2014-including-cambridge-pre-u-.pdf#page=53"},
    ],
  },
  {
    id:"aea",title:"Advanced Extension Awards (AEA)",scope:"Level 3 · UK",
    summary:"Non-mathematics awards from the former AEA suite. Pearson Edexcel AEA Mathematics (9811) still has scheduled exams and remains in the current catalogue.",
    sources:[{label:"Pearson statement on withdrawal",href:pearsonAEA},{label:"JCQ 2009 results",href:aeaResults},{label:"WJEC 2009 results",href:aeaGeogWelsh},{label:"UCAS archive of AEA subjects and boards",href:"https://www.ucas.com/sites/default/files/2015-uk-qualifications.pdf#page=231"}],
    records:[
      ...[
        ["Biology (including Human Biology)","AQA"], ["Business","OCR"], ["Chemistry","AQA"],
        ["Critical Thinking","OCR"], ["Economics","AQA"], ["English","OCR"], ["French","OCR"],
        ["Geography","WJEC"], ["German","CCEA"], ["History","Pearson Edexcel"], ["Irish","CCEA"],
        ["Latin","OCR"], ["Physics","CCEA"], ["Psychology","AQA"], ["Religious Studies","Pearson Edexcel"],
        ["Spanish","Pearson Edexcel"],
      ].map(([title,detail])=>({title,detail,date:"June 2009"})),
      ...["Welsh (First Language)","Welsh (Second Language)"].map(title=>({title,date:"June 2009",detail:"WJEC",source:aeaGeogWelsh})),
    ],
  },
  {
    id:"gcse-england",title:"Withdrawn GCSE subjects in England",scope:"Levels 1–2 · England",
    summary:"Subjects or distinct awards that were not reformed as GCSEs in England. The same subject may still exist as a different qualification or in another country.",
    sources:[{label:"Ofqual subject withdrawal list",href:ofqualSubjects}],
    records:names([
      "Additional Science","Further Additional Science","Additional Applied Science","Applications of Mathematics","Applied Business","Applied ICT","Applied Science",
      "Business and Communication Systems","Business Communications","Business Studies and Economics","Catering","Design and Technology: Food Technology","Digital Communication",
      "Environmental Science","Environmental and Land-based Science","Expressive Arts","General Studies","Health and Social Care","Home Economics: Child Development",
      "Home Economics: Food and Nutrition","Home Economics: Textiles","Hospitality","Human Health and Physiology","Humanities","Information and Communication Technology","Law",
      "Leisure and Tourism","Manufacturing","Performing Arts",
    ]).concat([{
      title:"Methods in Mathematics", code:"2MM01", date:"June 2017 final resit",
      detail:"Pearson Edexcel GCSE Linked Pair Pilot; complementary to Applications of Mathematics (2AM01).",
      source:"https://qualifications.pearson.com/en/qualifications/edexcel-gcses/gcse-changes/resits-for-legacy-qualifications.html",
    }]),
  },
  {
    id:"gce-england",title:"Withdrawn AS and A Level subjects in England",scope:"Level 3 · England",
    summary:"Subjects not reformed as AS or A levels in England. Alternatives and offerings outside England aren’t marked withdrawn by this list.",
    sources:[{label:"Ofqual subject withdrawal list",href:ofqualSubjects}],
    records:[
      ...names([
        "Anthropology","Applied Art and Design","Applied Business","Applied ICT","Applied Science","Citizenship Studies","Communication and Culture",
        "Creative Writing","Critical Thinking","Economics and Business","Engineering","General Studies","Health and Social Care","Home Economics: Food, Nutrition and Health",
        "Human Biology","Humanities","Information and Communication Technology","Leisure Studies","Media: Communication and Production","Performance Studies","Performing Arts",
        "Pure Mathematics","Science in Society","Travel and Tourism","World Development",
      ],"AS and A Level"),
      ...names(["Quantitative Methods","Science","Use of Mathematics"],"AS Level only"),
    ],
  },
  {
    id:"ocr-withdrawn",title:"Withdrawn OCR qualifications",scope:"OCR · England",
    summary:"Qualifications that OCR stopped offering. Related subjects may still be assessed by other exam boards.",
    sources:[{label:"OCR Government and Politics withdrawal notice",href:ocr + "/administration/support-and-tools/subject-updates/gce-government-and-politics-211215/"}],
    records:[{
      title:"Government and Politics (OCR)", code:"H095 / H495",
      date:"Summer 2018 final standard series",
      detail:"OCR withdrew these AS and A Level awards. This archive does not mark Politics from other exam boards as withdrawn.",
      source:ocr + "/administration/support-and-tools/subject-updates/gce-government-and-politics-211215/",
    }],
  },
  {
    id:"historical-uk",title:"Historical UK school qualifications",scope:"UK · Levels vary",
    summary:"Separate awards from earlier qualification systems. UK domestic GCE O Levels are not the same as Cambridge International O Levels still offered today.",
    sources:[{label:"Ofqual history of GCSE reform",href:historical},{label:"Scottish Government qualification timeline",href:scotland},{label:"Ofqual vocational qualification history",href:technical}],
    records:[
      {title:"Certificate of Secondary Education (CSE)",date:"GCSE replacement began in 1988",source:historical},
      {title:"UK domestic GCE Ordinary Level (O Level)",date:"GCSE replacement began in 1988",source:historical},
      {title:"Scottish Standard Grade",date:"2013",source:scotland},
      ...["Scottish Access 1","Scottish Access 2","Scottish Access 3","Scottish Intermediate 1","Scottish Intermediate 2"].map(title=>({title,date:"2015 final certification",source:scotland})),
      {title:"General National Vocational Qualification (GNVQ)",source:technical},
      {title:"Advanced Vocational Certificate of Education (AVCE)",source:technical},
      {title:"14–19 Diploma (Foundation, Higher and Advanced)",source:"https://www.gov.uk/government/consultations/withdrawing-principal-learning-and-diploma-rules",resources:[{label:"Pearson past-paper finder",href:examPaperFinder}]},
      {title:"Principal Learning",source:"https://www.gov.uk/government/consultations/withdrawing-principal-learning-and-diploma-rules",resources:[{label:"Pearson past-paper finder",href:examPaperFinder}]},
      {title:"O&C Additional Mathematics",code:"8645",source:oldOcr},
      {title:"MEI Additional Mathematics",code:"8647",source:oldOcr},
    ],
  },
  {
    "id": "legacy-cambridge-international-2021-2024",
    "title": "Cambridge International withdrawn and replaced syllabus codes (2021–2024)",
    "scope": "Cambridge · IGCSE · O Level · AS & A Level",
    "classification": "superseded-specification",
    "summary": "Historical syllabus codes on the September 2021 Cambridge international withdrawal list. Some codes continue in Mauritius; those exceptions and updated dates are marked explicitly. Current syllabus resources remain separate.",
    "sources": [
      {
        "label": "Cambridge official September 2021 withdrawal table",
        "href": "https://www.cambridgeinternational.org/Images/417839-syllabus-changes-document-international-.pdf#page=16"
      }
    ],
    "records": [
      {
        "title": "IGCSE Japanese (Foreign Language)",
        "code": "0519",
        "date": "November 2021",
        "source": "https://www.cambridgeinternational.org/Images/417839-syllabus-changes-document-international-.pdf#page=16",
        "detail": "Earlier code or distinct award, listed as withdrawn in Cambridge’s September 2021 guide. No alternative was listed in that guide.",
        "resources": [
          {
            "label": "Cambridge · November 2020 · examiner report (0519)",
            "href": "https://www.cambridgeinternational.org/Images/569797-november-2020-examiner-report.pdf"
          }
        ]
      },
      {
        "title": "IGCSE Additional Mathematics (US)",
        "code": "0459",
        "date": "June 2021",
        "source": "https://www.cambridgeinternational.org/Images/417839-syllabus-changes-document-international-.pdf#page=16",
        "detail": "Earlier code or distinct award, listed as withdrawn in Cambridge’s September 2021 guide. Listed alternative: IGCSE Additional Mathematics (0606).",
        "resources": [
          {
            "label": "Cambridge · June 2014 · question paper (0459)",
            "href": "https://www.cambridgeinternational.org/Images/198658-june-2014-question-paper-2.pdf"
          }
        ]
      },
      {
        "title": "O Level Design & Communication",
        "code": "7048",
        "date": "November 2021 (2021 announcement); Mauritius November 2027 final examination",
        "source": "https://learning.cambridgeinternational.org/classroom/course/section.php?id=38658",
        "detail": "The 2021 international withdrawal announcement was superseded for Mauritius: the publisher lists a final November 2027 sitting there, then replacement by 6043. This page covers earlier material, not a worldwide withdrawal.",
        "resources": [
          {
            "label": "Cambridge · November 2015 · examiner report (7048)",
            "href": "https://www.cambridgeinternational.org/images/366671-november-2015-examiner-report.pdf"
          }
        ]
      },
      {
        "title": "O Level Design & Technology",
        "code": "6043",
        "date": "November 2023 (2021 announcement); Mauritius continues",
        "source": "https://learning.cambridgeinternational.org/classroom/course/section.php?id=38658",
        "detail": "The publisher lists this code in its Mauritius-only catalogue and a 2028–2030 syllabus. This page covers earlier material, not a worldwide withdrawal.",
        "resources": [
          {
            "label": "Cambridge · November 2022 · examiner report (6043)",
            "href": "https://www.cambridgeinternational.org/Images/570417-november-2022-examiner-report.pdf"
          }
        ]
      },
      {
        "title": "O Level Religious Studies (Bible Knowledge)",
        "code": "2048",
        "date": "November 2023",
        "source": "https://www.cambridgeinternational.org/Images/417839-syllabus-changes-document-international-.pdf#page=16",
        "detail": "Earlier code or distinct award, listed as withdrawn in Cambridge’s September 2021 guide. Listed alternative: O Level Biblical Studies (2035).",
        "resources": []
      },
      {
        "title": "International A Level Chinese",
        "code": "9715",
        "date": "November 2023",
        "source": "https://www.cambridgeinternational.org/Images/417839-syllabus-changes-document-international-.pdf#page=16",
        "detail": "Earlier code or distinct award, listed as withdrawn in Cambridge’s September 2021 guide. No alternative was listed in that guide.",
        "resources": [
          {
            "label": "Cambridge · November 2022 · examiner report (9715)",
            "href": "https://www.cambridgeinternational.org/Images/567230-november-2022-examiner-report.pdf"
          },
          {
            "label": "Cambridge · November 2017 · mark scheme (9715)",
            "href": "https://www.cambridgeinternational.org/Images/524338-november-2017-mark-scheme-paper-21.pdf"
          }
        ]
      },
      {
        "title": "International AS Level Chinese Language",
        "code": "8681",
        "date": "November 2023",
        "source": "https://www.cambridgeinternational.org/Images/417839-syllabus-changes-document-international-.pdf#page=16",
        "detail": "Earlier code or distinct award, listed as withdrawn in Cambridge’s September 2021 guide. Listed alternative: AS Chinese Language (8238).",
        "resources": [
          {
            "label": "Cambridge · November 2022 · examiner report (8681)",
            "href": "https://www.cambridgeinternational.org/Images/567219-november-2022-examiner-report.pdf"
          }
        ]
      },
      {
        "title": "International AS & A Level Computer Science",
        "code": "9608",
        "date": "November 2021",
        "source": "https://www.cambridgeinternational.org/Images/417839-syllabus-changes-document-international-.pdf#page=16",
        "detail": "Earlier code or distinct award, listed as withdrawn in Cambridge’s September 2021 guide. Listed alternative: AS & A Level Computer Science (9618).",
        "resources": [
          {
            "label": "Cambridge · November 2020 · examiner report (9608)",
            "href": "https://www.cambridgeinternational.org/Images/567265-november-2020-examiner-report.pdf"
          }
        ]
      },
      {
        "title": "International AS & A Level Design & Textiles",
        "code": "9631",
        "date": "November 2023 (2021 announcement); Mauritius continues",
        "source": "https://learning.cambridgeinternational.org/classroom/course/section.php?id=38658",
        "detail": "The publisher lists this code in its Mauritius-only catalogue, including later 2026–2028 and 2029–2031 syllabus editions. This page covers earlier material, not a worldwide withdrawal.",
        "resources": [
          {
            "label": "Cambridge · November 2022 · mark scheme (9631)",
            "href": "https://www.cambridgeinternational.org/Images/567298-november-2022-mark-scheme-paper-01.pdf"
          },
          {
            "label": "Cambridge · November 2017 · question paper (9631)",
            "href": "https://www.cambridgeinternational.org/Images/524488-november-2017-question-paper-1.pdf"
          },
          {
            "label": "Cambridge · November 2022 · examiner report (9631)",
            "href": "https://www.cambridgeinternational.org/Images/567297-november-2022-examiner-report.pdf"
          }
        ]
      },
      {
        "title": "International AS Level Divinity",
        "code": "8041",
        "date": "November 2022",
        "source": "https://www.cambridgeinternational.org/Images/417839-syllabus-changes-document-international-.pdf#page=16",
        "detail": "Earlier code or distinct award, listed as withdrawn in Cambridge’s September 2021 guide. Listed alternative: AS & A Level Biblical Studies (9484).",
        "resources": []
      },
      {
        "title": "International A Level Divinity",
        "code": "9011",
        "date": "November 2022",
        "source": "https://www.cambridgeinternational.org/Images/417839-syllabus-changes-document-international-.pdf#page=16",
        "detail": "Earlier code or distinct award, listed as withdrawn in Cambridge’s September 2021 guide. Listed alternative: AS & A Level Biblical Studies (9484).",
        "resources": [
          {
            "label": "Cambridge · November 2021 · examiner report (9011)",
            "href": "https://www.cambridgeinternational.org/Images/567318-november-2021-examiner-report.pdf"
          }
        ]
      },
      {
        "title": "International A Level Hindi",
        "code": "9687",
        "date": "November 2023 (2021 announcement); Mauritius continues",
        "source": "https://learning.cambridgeinternational.org/classroom/course/section.php?id=38658",
        "detail": "The publisher lists this code in its Mauritius-only catalogue, with later syllabuses through 2029. This page covers earlier material, not a worldwide withdrawal.",
        "resources": [
          {
            "label": "Cambridge · November 2020 · examiner report (9687)",
            "href": "https://www.cambridgeinternational.org/Images/579321-november-2020-examiner-report.pdf"
          }
        ]
      },
      {
        "title": "International AS Level Hindi Language",
        "code": "8687",
        "date": "November 2023 (2021 announcement); Mauritius continues",
        "source": "https://learning.cambridgeinternational.org/classroom/course/section.php?id=38658",
        "detail": "The publisher lists this code in its Mauritius-only catalogue, with later syllabuses through 2029. This page covers earlier material, not a worldwide withdrawal.",
        "resources": [
          {
            "label": "Cambridge · November 2022 · examiner report (8687)",
            "href": "https://www.cambridgeinternational.org/Images/567585-november-2022-examiner-report.pdf"
          }
        ]
      },
      {
        "title": "International AS Level Hindi Literature",
        "code": "8675",
        "date": "November 2023 (2021 announcement); Mauritius continues",
        "source": "https://learning.cambridgeinternational.org/classroom/course/section.php?id=38658",
        "detail": "The publisher lists this code in its Mauritius-only catalogue, with later syllabuses through 2029. This page covers earlier material, not a worldwide withdrawal.",
        "resources": [
          {
            "label": "Cambridge · November 2022 · examiner report (8675)",
            "href": "https://www.cambridgeinternational.org/Images/567595-november-2022-examiner-report.pdf"
          }
        ]
      },
      {
        "title": "International AS & A Level History",
        "code": "9389",
        "date": "November 2021",
        "source": "https://www.cambridgeinternational.org/Images/417839-syllabus-changes-document-international-.pdf#page=16",
        "detail": "Earlier code or distinct award, listed as withdrawn in Cambridge’s September 2021 guide. Listed alternative: AS & A Level History (9489).",
        "resources": []
      },
      {
        "title": "International AS & A Level Physical Education",
        "code": "9396",
        "date": "November 2023",
        "source": "https://www.cambridgeinternational.org/Images/417839-syllabus-changes-document-international-.pdf#page=16",
        "detail": "Earlier code or distinct award, listed as withdrawn in Cambridge’s September 2021 guide. Listed alternative: AS Level Sport & Physical Education (8386).",
        "resources": [
          {
            "label": "Cambridge · June 2022 · examiner report (9396)",
            "href": "https://www.cambridgeinternational.org/Images/567851-june-2022-examiner-report.pdf"
          },
          {
            "label": "Cambridge · November 2016 · examiner report (9396)",
            "href": "https://www.cambridgeinternational.org/Images/428338-november-2016-examiner-report.pdf"
          }
        ]
      },
      {
        "title": "International A Level Spanish",
        "code": "9719",
        "date": "November 2023",
        "source": "https://www.cambridgeinternational.org/Images/417839-syllabus-changes-document-international-.pdf#page=16",
        "detail": "Earlier code or distinct award, listed as withdrawn in Cambridge’s September 2021 guide. No alternative was listed in that guide.",
        "resources": []
      },
      {
        "title": "International AS Level Spanish First Language",
        "code": "8665",
        "date": "November 2023",
        "source": "https://www.cambridgeinternational.org/Images/417839-syllabus-changes-document-international-.pdf#page=16",
        "detail": "Earlier code or distinct award, listed as withdrawn in Cambridge’s September 2021 guide. No alternative was listed in that guide.",
        "resources": []
      },
      {
        "title": "International AS Level Spanish Language",
        "code": "8685",
        "date": "November 2023",
        "source": "https://www.cambridgeinternational.org/Images/417839-syllabus-changes-document-international-.pdf#page=16",
        "detail": "Earlier code or distinct award, listed as withdrawn in Cambridge’s September 2021 guide. Listed alternative: AS Level Spanish Language (8022).",
        "resources": []
      },
      {
        "title": "International AS Level Spanish Literature",
        "code": "8673",
        "date": "November 2023",
        "source": "https://www.cambridgeinternational.org/Images/417839-syllabus-changes-document-international-.pdf#page=16",
        "detail": "Earlier code or distinct award, listed as withdrawn in Cambridge’s September 2021 guide. No alternative was listed in that guide.",
        "resources": []
      }
    ]
  },
  {
    id:"cambridge-international",title:"Withdrawn Cambridge International subjects",scope:"IGCSE · O Level · AS & A Level",
    summary:"Entries where the assessed subject or distinct qualification ended, rather than a routine specification update.",
    sources:[{label:"Cambridge International syllabus changes",href:cambridge+"/Images/663781-syllabus-changes-international-.pdf#page=8"}],
    records:[
      {title:"IGCSE First Language English (US)",code:"0524",date:"June 2026",resources:[{label:"Official past papers",href:cambridge+"/programmes-and-qualifications/cambridge-igcse-english-first-language-us-0524/past-papers/"}]},
      {title:"IGCSE Physical Science",code:"0652",date:"November 2026",resources:[{label:"Official past papers",href:cambridge+"/programmes-and-qualifications/cambridge-igcse-physical-science-0652/past-papers/"}]},
      {title:"O Level Geography (Southern Africa)",code:"2223",date:"November 2014",source:cambridge+"/images/164736-syllabus-changes-2014-including-cambridge-pre-u-.pdf#page=83"},
      {title:"O Level History (Central and Southern Africa)",code:"2160",date:"November 2014",source:cambridge+"/images/164736-syllabus-changes-2014-including-cambridge-pre-u-.pdf#page=84"},
      {title:"IGCSE Development Studies",code:"0453",date:"November 2021",source:"https://www.cambridgeinternational.org/Images/525177-2020-2021-syllabus-update.pdf"},
      {title:"IGCSE India Studies",code:"0447",date:"June 2019",source:"https://www.pastpapersinside.com/wp-content/uploads/2019/10/2069_Syllabus_changes_UK_schools_Version_1.0_September_2017.pdf#page=157"},
      {title:"IGCSE First Language Dutch",code:"0503",date:"June 2019",source:"https://papers.xtremepape.rs/CAIE/O%20Level/Global%20Perspectives%20%282069%29/2069_Syllabus-changes-%28UK-schools%29-Version-1.0-September-2017.pdf#page=105"},
      {title:"IGCSE Dutch (Foreign Language)",code:"0515",date:"June 2021",source:"https://gcsetime.com/wp-content/uploads/2021/09/9706-Syllabus-Changes-Uk-Schools-Version-1-February-2020.pdf#page=14"},
      {title:"IGCSE First Language Korean",code:"0521",date:"June 2021",source:"https://gcsetime.com/wp-content/uploads/2021/09/9706-Syllabus-Changes-Uk-Schools-Version-1-February-2020.pdf#page=14"},
      {title:"IGCSE First Language Russian",code:"0516",date:"June 2021",source:"https://gcsetime.com/wp-content/uploads/2021/09/9706-Syllabus-Changes-Uk-Schools-Version-1-February-2020.pdf#page=14"},
      {title:"IGCSE Portuguese (Foreign Language)",code:"0540",date:"June 2021",source:"https://gcsetime.com/wp-content/uploads/2021/09/9706-Syllabus-Changes-Uk-Schools-Version-1-February-2020.pdf#page=14",detail:"Distinct from Cambridge IGCSE First Language Portuguese (0504)."},
      {title:"O Level Marine Science",code:"5180",date:"November 2023",source:"https://www.cambridgeinternational.org/programmes-and-qualifications/cambridge-upper-secondary/cambridge-o-level/grade-threshold-tables/november-2023/",detail:"Cambridge's later sitting was November 2023. Cambridge IGCSE Marine Science (0697) is a separate qualification."},
      {title:"O Level French",code:"3015",date:"June 2024",source:"https://www.cambridgeinternational.org/Images/417840-syllabus-changes-document-uk-.pdf#page=17",detail:"Cambridge lists IGCSE French (0520) as an alternative."},
      {title:"O Level Human and Social Biology",code:"5096",date:"November 2013",source:"https://www.cambridgeinternational.org/Images/80801-syllabus-updates-for-cambridge-schools-2013.pdf#page=8",detail:"Cambridge lists O Level Biology (5090) as the alternative, not as the same course."},
      {title:"International A Level Afrikaans",code:"9679",date:"November 2022",source:"https://www.cambridgeinternational.org/Images/417840-syllabus-changes-document-uk-.pdf#page=17",detail:"Distinct from Cambridge International AS Level Afrikaans Language (8679)."},
      {title:"International AS Level Nepal Studies",code:"8024",date:"June 2020",source:"https://gcsetime.com/wp-content/uploads/2021/09/9706-Syllabus-Changes-Uk-Schools-Version-1-February-2020.pdf#page=14",detail:"June 2020 was the announced final series; this does not imply that it took place."},
    ],
  },
  {
    id:"ib-diploma",title:"Withdrawn IB Diploma Programme subjects",scope:"IB Diploma Programme",
    summary:"Separate subjects on the IB discontinued list. An updated syllabus or straight rename of an otherwise continuing subject is not included.",
    sources:[{label:"IB official discontinued subjects",href:ibSubjects}],
    records:[
      ["World Arts and Cultures","108714","2026","SL"],
      ["Classical Greek and Roman Studies","100128","2025","SL"],
      ["Modern History of Kazakhstan","158712","2025","SL"],
      ["Political Thought","100462","2023","SL"],
      ["Information Technology in a Global Society (ITGS)","100300","2023","SL / HL"],
      ["Mathematical Studies","100385","2020","SL"],
      ["Mathematics (former DP subject)","100386","2020","SL / HL"],
      ["Further Mathematics","100218","2020","SL / HL"],
      ["Chile and Pacific Basin","100117","2019","SL"],
      ["Science, Technology and Society (Food Science and Technology)","158711","2017","SL"],
      ["World Politics","100615","2016","SL"],
      ["Peace and Conflict Studies","100442","2016","SL"],
      ["Human Rights","100265","2016","SL"],
      ["Chinese Studies","100125","2014","SL"],
      ["Electronics","100171","2013","SL"],
    ].map(([title,code,date,detail])=>({title,code,date,detail})),
  },
  {
    id:"ap",title:"Withdrawn Advanced Placement courses",scope:"AP · College Board",
    summary:"Retired AP courses, not updated versions of exams that students can still take.",
    sources:[
      {label:"College Board historical AP exam guide",href:"https://secure-media.collegeboard.org/digitalServices/pdf/ap/interpretive-guide-summary-ap-examination-scores-systems-consortiums.pdf#page=6"},
      {label:"College Board 2009 withdrawals",href:"https://secure-media.collegeboard.org/digitalServices/public/pdf/ap/rtn/Ap-Report-to-the-Nation-SubjectMasterReport.pdf#page=3"},
    ],
    records:[
      {title:"AP Physics B",date:"May 2014",detail:"Superseded by two distinct courses: AP Physics 1 and AP Physics 2.",resources:[{label:"2014 exam commentary",href:"https://secure-media.collegeboard.org/digitalServices/pdf/ap/apcentral/ap14-physics-b-qa.pdf"}]},
      {title:"AP Computer Science AB",date:"May 2009",resources:[{label:"2009 free-response questions",href:"https://secure-media.collegeboard.org/apc/ap09_frq_computer_science_ab.pdf"}]},
      {title:"AP French Literature",date:"May 2009"},
      {title:"AP Latin Literature",date:"May 2009",resources:[{label:"2009 free-response questions",href:"https://secure-media.collegeboard.org/apc/ap09_frq_latin_literature.pdf"}]},
    ],
  },
];

export function archiveSearchTerms(input: string): string[] {
  return input.toLowerCase().normalize("NFKD").replace(/\p{Mark}/gu, "").split(/[^a-z0-9]+/).filter(Boolean);
}

export function matchesArchiveQuery(input: string, fields: readonly (string | undefined)[]): boolean {
  const haystack = archiveSearchTerms(fields.filter(Boolean).join(" ")).join(" ");
  return archiveSearchTerms(input).every(term => haystack.includes(term));
}
