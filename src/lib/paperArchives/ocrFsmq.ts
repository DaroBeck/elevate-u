import type { PastPaper, SubjectPastPapers } from "../pastPapers";
import { ocrLegacyAdditionalSpecification } from "./ocrFsmqRoutes";

const hub = "https://www.ocr.org.uk/qualifications/fsmq/additional-mathematics/assessment/";
const teacherPracticeSource = "https://www.ocr.org.uk/blog/level3-fsmq-additional-maths-introducing-the-enumeration-section/";
const teacherPractice = { state: "not-released", source: teacherPracticeSource, checkedOn: "2026-12-18" } as const;
const june2026 = { state: "not-released", source: hub, checkedOn: "2026-12-16" } as const;
const pdf = (file: string) => `https://www.ocr.org.uk/Images/${file}.pdf`;

type Series = [year: number, question: string | undefined, markScheme?: string, report?: string, extra?: [label: string, file: string, page?: number]];

const current: Series[] = [
  [2025, "753118-question-paper", "753120-mark-scheme", "753121-examiners-report", ["Formulae sheet", "753122-formulae-sheet-"]],
  [2024, "727373-question-paper", "727375-mark-scheme", "727376-examiners-report", ["Formulae sheet", "727377-formulae-sheet-"]],
  [2023, "704596-question-paper", "704598-mark-scheme", "704599-examiners-report", ["Formulae sheet", "673220-formulae-sheet"]],
  [2022, "677805-question-paper", "677807-mark-scheme", "677808-examiners-report", ["Formulae sheet (in the question paper)", "677805-question-paper", 2]],
  [2019, "619293-question-paper", "619295-mark-scheme", "620177-examiners-report"],
];

// Verified OCR originals supplied for these withdrawn sittings. Preserve the
// actual files, including scans, and serve them from this site.
const saved = (year: number, kind: "question-paper" | "mark-scheme" | "examiners-report" | "printed-answer-book") =>
  `/past-papers/ocr-fsmq/legacy/june-${year}-${kind}.pdf`;
const documentUrl = (file: string) => file.startsWith("/") ? file : pdf(file);

const legacy: Series[] = [
  [2018, "537601-question-paper", "529784-mark-scheme", "538384-examiners-report", ["Printed answer book", "537602-printed-answer-book"]],
  [2017, "469377-question-paper", "470570-mark-scheme", "415362-examiners-report", ["Printed answer book", "469392-printed-answer-book"]],
  [2016, "407120-question-paper", "409688-mark-scheme", saved(2016, "examiners-report"), ["Printed answer book", "407121-printed-answer-book"]],
  [2015, "318351-question-paper", "319665-mark-scheme", saved(2015, "examiners-report"), ["Printed answer book", "318352-printed-answer-book"]],
  [2014, "243798-question-paper", saved(2014, "mark-scheme"), saved(2014, "examiners-report"), ["Printed answer book", "243799-printed-answer-book"]],
  [2013, saved(2013, "question-paper"), saved(2013, "mark-scheme"), saved(2013, "examiners-report"), ["Printed answer book", saved(2013, "printed-answer-book")]],
  [2012, saved(2012, "question-paper"), "135673-mark-scheme-unit-6963-additional-mathematics-june", saved(2012, "examiners-report"), ["Printed answer book", saved(2012, "printed-answer-book")]],
  [2011, saved(2011, "question-paper"), saved(2011, "mark-scheme"), saved(2011, "examiners-report"), ["Printed answer book", saved(2011, "printed-answer-book")]],
  [2010, saved(2010, "question-paper"), saved(2010, "mark-scheme"), saved(2010, "examiners-report"), ["Specimen printed answer book", saved(2010, "printed-answer-book")]],
  [2009, saved(2009, "question-paper"), saved(2009, "mark-scheme"), saved(2009, "examiners-report"), ["Specimen printed answer book", saved(2009, "printed-answer-book")]],
  [2008, saved(2008, "question-paper"), saved(2008, "mark-scheme")],
  [2007, saved(2007, "question-paper"), saved(2007, "mark-scheme"), saved(2007, "examiners-report")],
  [2006, saved(2006, "question-paper"), saved(2006, "mark-scheme"), saved(2006, "examiners-report")],
  [2005, saved(2005, "question-paper"), saved(2005, "mark-scheme"), saved(2005, "examiners-report")],
  [2004, saved(2004, "question-paper"), saved(2004, "mark-scheme"), saved(2004, "examiners-report")],
  [2003, saved(2003, "question-paper"), saved(2003, "mark-scheme"), saved(2003, "examiners-report")],
];

function papers(series: Series[], legacy = false): PastPaper[] {
  return series.map(([year, question, markScheme, report, extra]) => ({
    year,
    session: `June ${year}`,
    title: "Additional Mathematics",
    group: "Paper 1",
    code: "6993/01",
    ...(question && { durationMinutes: 120, maxMarks: 100, questionPaper: documentUrl(question) }),
    ...(legacy && year === 2012 && { savedProgressKey: "2012|June 2012|Paper 1|Additional Mathematics · mark scheme only|6993/01||" }),
    markScheme: markScheme ? documentUrl(markScheme) : undefined,
    examinerReport: report ? documentUrl(report) : undefined,
    extras: extra ? [{ label: extra[0], url: documentUrl(extra[1]) + (extra[2] ? `#page=${extra[2]}` : "") }] : undefined,
    legacy,
  }));
}

// OCR publishes the accessibility formats together as official ZIPs.
const modifiedFiles: [number, string][] = [
  [2025, "766669"], [2024, "727374"], [2023, "704597"], [2022, "677806"],
  [2019, "619294"], [2018, "537603"], [2017, "612802"], [2016, "613899"],
];
const modifiedPapers: PastPaper[] = modifiedFiles.map(([year, id]) => ({
  year, session: `June ${year}`, title: "Additional Mathematics · accessibility pack",
  group: "Paper 1", code: "6993/01", legacy: year < 2019, modified: true,
  modificationLabel: "OCR modified formats (ZIP)",
  questionPaper: `https://www.ocr.org.uk/Images/${id}-modified-papers.zip`,
}));

export const ocrFsmq: SubjectPastPapers = {
  source: { label: "OCR assessment resources", url: hub },
  legacySource: { label: "OCR 2002 specification (archived PDF)", url: ocrLegacyAdditionalSpecification },
  papers: [
    ...papers(current),
    ...([1, 2] as const).map((set): PastPaper => ({
      year: 0, kind: "practice", session: `Practice Paper · Set ${set}`,
      title: `Practice Paper · Set ${set}`, group: "Paper 1", code: "6993/01",
      durationMinutes: 120, maxMarks: 100,
      extras: [{ label: "Teach Cambridge (teacher login)", url: "https://teachcambridge.org/" }],
      documentAvailability: { questionPaper: teacherPractice, markScheme: teacherPractice },
    })),
    {
      year: 2026, session: "June 2026", title: "Additional Mathematics", group: "Paper 1", code: "6993/01",
      durationMinutes: 120, maxMarks: 100,
      extras: [{ label: "Formulae sheet", url: pdf("742418-formulae-sheet") }],
      documentAvailability: { questionPaper: june2026, markScheme: june2026, examinerReport: june2026 },
    },
    ...papers(legacy, true),
    ...modifiedPapers,
    {
      year: 2002, kind: "specimen", session: "Specimen (2002 specification)",
      title: "Additional Mathematics · legacy specimen", group: "Paper 1", code: "6993/01",
      legacy: true, durationMinutes: 120, maxMarks: 100,
      questionPaper: pdf("67819-specimen-paper-unit-6993-01-additional-mathematics-advanced-level"),
      markScheme: pdf("67819-specimen-paper-unit-6993-01-additional-mathematics-advanced-level") + "#page=9",
    },
    {
      year: 2020, kind: "specimen", session: "Specimen (2020)", title: "Additional Mathematics · Specimen",
      group: "Paper 1", code: "6993/01", durationMinutes: 120, maxMarks: 100,
      questionPaper: pdf("457920-specimen-paper"),
      markScheme: pdf("457920-specimen-paper"),
    },
  ],
};
