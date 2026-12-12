import type { PastPaper, SubjectPastPapers } from "../pastPapers";

const pastRoot = "https://pastpapers.download.wjec.co.uk/";
const mediaRoot = "https://www.wjec.co.uk/media/";
const currentHub = "https://www.wjec.co.uk/en/qualifications/level-2-additional-mathematics-teaching-from-2026/";
const legacyHub = "https://www.wjec.co.uk/en/qualifications/additional-mathematics-level-2-legacy/";

type Sitting = [year: number, question: string, scheme?: string, month?: string, durationMinutes?: number];
const legacy: Sitting[] = [
  [2025, "S25/S25-9550-01.pdf", "S25/S25-9550-01-ms.pdf"],
  [2024, "S24/S24-9550-01.pdf", "S24/S24-9550-01-ms.pdf"],
  [2023, "S23/s23-9550-01.pdf", "A23/a23-9550-01-ms.pdf"],
  [2022, "Z22/z22-9550-01.pdf", "S22/s22-9550-01-ms.pdf"],
  [2022, "W22/w22-9550-01.pdf", "W22/w22-9550-01-ms.pdf", "January"],
  [2019, "s19-9550-01.pdf", "s19-9550-01%20additional%20maths%20ms%20s19-ms.pdf"],
  [2018, "s18-9550-01.pdf", "S18/s18-9550-01-ms.pdf"],
  [2017, "s17-9550-01.pdf", "S17/s17-9550-01-ms.pdf"],
  [2016, "s16-9550-01.pdf", "S16/s16-9550-01-ms.pdf"],
  [2015, "s15-9550-01.pdf", "s15-9550-01-ms.pdf"],
  [2014, "s14-9550-01.pdf", "s14-9550-01-ms.pdf"],
  [2013, "s13-9550-01.pdf", "s13-9550-01-ms.pdf"],
  [2012, "s12-9550-01.pdf", undefined, "June", 150],
  [2011, "s11-9550-01.pdf"],
];

const reports: Record<string, string> = {
  "June 2025": "bgkf50l5/wjec-level-2-additional-mathematics-report-s25-e.pdf",
  "June 2024": "3bxngvpi/wjec-level-2-additional-maths-final-s24-e.pdf",
  "June 2023": "qidgtern/wjec-l2-additional-maths-report-s23-e.pdf",
  "June 2022": "rcnex2if/wjec-l2-additional-maths-report-s22-e.pdf",
  "January 2022": "xwnbooy0/wjec-level-2-additional-maths-report-jan-22-e.pdf",
  "June 2019": "cf3ewcxx/level-2-additional-maths-examiners-report-summer-2019.pdf",
  "June 2018": "bntfyer2/level-2-certificate-in-additional-mathematics-examiners-report-summer-2018.pdf",
  "June 2016": "rgtf0sqk/level-2-certificate-in-additional-mathematics-examiners-report-summer-2016.pdf",
  "June 2014": "gznftxcj/level-2-certificate-in-additional-mathematics-examiners-report-summer-2014.pdf",
  "June 2013": "fyhdwgjr/level-2-certificate-additional-maths-examiner-s-report-summer-2013.pdf",
  "June 2011": "zonkoa2h/level-2-certificate-in-additional-mathematics-examiners-report-summer-2011.pdf",
  "June 2012": "uzibh135/level-2-cert-in-additional-maths-examiners-report-summer-2012.pdf",
};

const units: [string, string][] = [
  ["Algebra", "sp2b4nps/wjec-level-2-additional-mathematics-unit-1-algebra-sams-e.pdf"],
  ["Calculus", "z5mlfr33/wjec-level-2-additional-mathematics-unit-2-calculus-sams-e.pdf"],
  ["Geometry and Trigonometry", "5n3djoss/wjec-level-2-additional-mathematics-unit-3-geometry-and-trigonometry-sams-e.pdf"],
  ["Statistics", "hgeiczan/wjec-level-2-additional-mathematics-unit-4-statistics-sams-e.pdf"],
  ["Mechanics", "51ygeflg/wjec-level-2-additional-mathematics-unit-5-mechanics-sams-e.pdf"],
  ["Discrete and Decision Mathematics", "fgbj4wig/wjec-level-2-additional-mathematics-unit-6-discrete-and-decision-sam-e.pdf"],
];

export const wjecAdditionalMaths: SubjectPastPapers = {
  source: { label: "WJEC current assessment resources", url: currentHub },
  legacySource: { label: "WJEC legacy assessment resources", url: legacyHub },
  papers: [
    ...units.map(([name, file], i): PastPaper => ({
      year: 2026, kind: "specimen", session: "Specimen (2026 specification)", group: `Unit ${i + 1}`,
      title: `Unit ${i + 1}: ${name} · Specimen`,
      questionPaper: mediaRoot + file, markScheme: mediaRoot + file, durationMinutes: 50, maxMarks: 40,
    })),
    ...legacy.map(([year, question, scheme, month = "June", durationMinutes]): PastPaper => ({
      year, session: `${month} ${year}`, title: "Additional Mathematics", group: "Paper 1",
      code: "9550/01", legacy: true, durationMinutes: durationMinutes ?? 150, maxMarks: 100,
      questionPaper: pastRoot + question, markScheme: scheme ? pastRoot + scheme : undefined,
      examinerReport: reports[`${month} ${year}`] ? mediaRoot + reports[`${month} ${year}`] : undefined,
    })),
    {
      year: 2011, kind: "specimen", session: "Specimen (first award 2011)", title: "Additional Mathematics · Specimen",
      group: "Paper 1", code: "9550/01", legacy: true, durationMinutes: 150, maxMarks: 100,
      questionPaper: mediaRoot + "flpdp0mb/9511.pdf", markScheme: mediaRoot + "flpdp0mb/9511.pdf",
    },
  ],
};
