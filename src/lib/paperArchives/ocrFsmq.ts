import type { PastPaper, SubjectPastPapers } from "../pastPapers";

const hub = "https://www.ocr.org.uk/qualifications/fsmq/additional-mathematics/assessment/";
const june2026 = { state: "not-released", source: hub, checkedOn: "2026-12-16" } as const;
const pdf = (file: string) => `https://www.ocr.org.uk/Images/${file}.pdf`;

type Series = [year: number, question: string, markScheme?: string, report?: string, extra?: [label: string, file: string, page?: number]];

const current: Series[] = [
  [2025, "753118-question-paper", "753120-mark-scheme", "753121-examiners-report", ["Formulae sheet", "753122-formulae-sheet-"]],
  [2024, "727373-question-paper", "727375-mark-scheme", "727376-examiners-report", ["Formulae sheet", "727377-formulae-sheet-"]],
  [2023, "704596-question-paper", "704598-mark-scheme", "704599-examiners-report", ["Formulae sheet", "673220-formulae-sheet"]],
  [2022, "677805-question-paper", "677807-mark-scheme", "677808-examiners-report", ["Formulae sheet (in the question paper)", "677805-question-paper", 2]],
  [2019, "619293-question-paper", "619295-mark-scheme", "620177-examiners-report"],
];

const legacy: Series[] = [
  [2018, "537601-question-paper", "529784-mark-scheme", "538384-examiners-report", ["Printed answer book", "537602-printed-answer-book"]],
  [2017, "469377-question-paper", "470570-mark-scheme", "415362-examiners-report", ["Printed answer book", "469392-printed-answer-book"]],
  [2016, "407120-question-paper", "409688-mark-scheme", undefined, ["Printed answer book", "407121-printed-answer-book"]],
  [2015, "318351-question-paper", "319665-mark-scheme", undefined, ["Printed answer book", "318352-printed-answer-book"]],
  [2014, "243798-question-paper", undefined, undefined, ["Printed answer book", "243799-printed-answer-book"]],
];

const fep = (path: string) => `https://freeexampapers.com/exam-papers/FSMQ/OCR/${path}`;
const archived: [year: number, question?: string, markScheme?: string, report?: string][] = [
  [2008, "Additional-Maths/2008-Jun/FSMQ_Additional_Maths_MS_Jun_2008.pdf", "Additional-Maths/2008-Jun/FSMQ_Add_Maths_MS_Jun_2008.pdf", "Foundations-of-Advanced-Mathematics/2008-Jun/FSMQ_FA_Maths_6993_CER_Jun_2008.pdf"],
  [2007, "Additional-Maths/2007-Jun/FSMQ_Additional_Mathematics_6993_01_June_2007_Question_Paper.pdf", "Additional-Maths/2007-Jun/FSMQ_Additional_Maths_MS_Jun_07.pdf"],
  [2006, undefined, undefined, "Additional-Maths/2006-Jun/FSMQ_Add_Maths_CER_June_06.pdf"],
];

function papers(series: Series[], legacy = false): PastPaper[] {
  return series.map(([year, question, markScheme, report, extra]) => ({
    year,
    session: `June ${year}`,
    title: "Additional Mathematics",
    group: "Paper 1",
    code: "6993/01",
    durationMinutes: 120,
    maxMarks: 100,
    questionPaper: pdf(question),
    markScheme: markScheme ? pdf(markScheme) : undefined,
    examinerReport: report ? pdf(report) : undefined,
    extras: extra ? [{ label: extra[0], url: pdf(extra[1]) + (extra[2] ? `#page=${extra[2]}` : "") }] : undefined,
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
  legacySource: { label: "OCR legacy specification", url: "https://www.ocr.org.uk/administration/support-and-tools/subject-updates/fsmq-amendment-240118/" },
  papers: [
    ...papers(current),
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
    // Archived copies of OCR's original 2006-2008 files (freeexampapers.com, no
    // added watermark). The 2008 question paper is filed there under a mark
    // scheme name; its cover reads 6993/01, Friday 6 June 2008.
    ...archived.map(([year, question, markScheme, report]) => ({
      year, session: `June ${year}`,
      title: question ? "Additional Mathematics" : "Additional Mathematics · examiner report only",
      group: "Paper 1", code: "6993/01", legacy: true, durationMinutes: 120, maxMarks: 100,
      questionPaper: question && fep(question), markScheme: markScheme && fep(markScheme), examinerReport: report && fep(report),
    })),
    {
      year: 2012, session: "June 2012", title: "Additional Mathematics · mark scheme only",
      group: "Paper 1", code: "6993/01", legacy: true,
      markScheme: pdf("135673-mark-scheme-unit-6963-additional-mathematics-june"),
    },
    {
      year: 2020, kind: "specimen", session: "Specimen (2020)", title: "Additional Mathematics · Specimen",
      group: "Paper 1", code: "6993/01", durationMinutes: 120, maxMarks: 100,
      questionPaper: pdf("457920-specimen-paper"),
      markScheme: pdf("457920-specimen-paper"),
    },
  ],
};
