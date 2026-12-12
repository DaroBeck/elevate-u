import type { PastPaper, SubjectPastPapers } from "../pastPapers";

const hub = "https://www.ocr.org.uk/qualifications/fsmq/additional-mathematics/assessment/";
const pdf = (file: string) => `https://www.ocr.org.uk/Images/${file}.pdf`;

type Series = [year: number, question: string, markScheme?: string, report?: string, extra?: [label: string, file: string]];

const current: Series[] = [
  [2025, "753118-question-paper", "753120-mark-scheme", "753121-examiners-report", ["Formulae sheet", "753122-formulae-sheet-"]],
  [2024, "727373-question-paper", "727375-mark-scheme", "727376-examiners-report", ["Formulae sheet", "727377-formulae-sheet-"]],
  [2023, "704596-question-paper", "704598-mark-scheme", "704599-examiners-report", ["Formulae sheet", "673220-formulae-sheet"]],
  [2022, "677805-question-paper", "677807-mark-scheme", "677808-examiners-report", ["Paper with formulae insert", "685829-question-paper-formulae-sheet-insert"]],
  [2019, "619293-question-paper", "619295-mark-scheme", "620177-examiners-report"],
];

const legacy: Series[] = [
  [2018, "537601-question-paper", "529784-mark-scheme", "538384-examiners-report", ["Printed answer book", "537602-printed-answer-book"]],
  [2017, "469377-question-paper", "470570-mark-scheme", "415362-examiners-report", ["Printed answer book", "469392-printed-answer-book"]],
  [2016, "407120-question-paper", "409688-mark-scheme", undefined, ["Printed answer book", "407121-printed-answer-book"]],
  [2015, "318351-question-paper", "319665-mark-scheme", undefined, ["Printed answer book", "318352-printed-answer-book"]],
  [2014, "243798-question-paper", undefined, undefined, ["Printed answer book", "243799-printed-answer-book"]],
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
    extras: extra ? [{ label: extra[0], url: pdf(extra[1]) }] : undefined,
    legacy,
  }));
}

export const ocrFsmq: SubjectPastPapers = {
  source: { label: "OCR assessment resources", url: hub },
  legacySource: { label: "OCR legacy specification", url: "https://www.ocr.org.uk/administration/support-and-tools/subject-updates/fsmq-amendment-240118/" },
  papers: [
    ...papers(current),
    ...papers(legacy, true),
    {
      year: 2020, session: "Specimen (2020)", title: "Additional Mathematics · Specimen",
      group: "Paper 1", code: "6993/01", durationMinutes: 120, maxMarks: 100,
      questionPaper: pdf("457920-specimen-paper"),
      markScheme: pdf("457920-specimen-paper"),
    },
  ],
};
