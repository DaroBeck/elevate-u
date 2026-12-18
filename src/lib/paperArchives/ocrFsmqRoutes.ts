import type { PastPaper, SubjectPastPapers } from "../pastPapers";

export const ocrAdditionalMaths = "/level-3/additional-maths/ocr";
export const ocrFoundations = "/level-2/foundations-of-advanced-mathematics/ocr";
export const ocrFoundationsSpecification = "https://www.ocr.org.uk/images/67821-specification.pdf";
export const ocrFoundationsWithdrawal = "https://www.ocr.org.uk/administration/support-and-tools/subject-updates/fsmq-withdrawal-280917/";
export const ocrLegacyAdditionalSpecification = "https://freeexampapers.com/exam-papers/FSMQ/OCR/Additional-Maths/Resources/Specificat13169.pdf";
export const ocrFsmqRouting = [
  { key: "current", href: ocrAdditionalMaths + "/past-papers?spec=current", title: "Additional Maths · current", detail: "Level 3 · 6993 · first assessed in 2019" },
  { key: "late", href: ocrAdditionalMaths + "/past-papers?spec=legacy&period=2009-2018", title: "Additional Maths · 2009–2018", detail: "Level 3 · 6993 · legacy archive" },
  { key: "early", href: ocrAdditionalMaths + "/past-papers?spec=legacy&period=2003-2008", title: "Additional Maths · 2003–2008", detail: "Level 3 · 6993 · legacy archive" },
  { key: "foundations", href: ocrFoundations + "/past-papers", title: "Foundations of Advanced Mathematics", detail: "Level 2 · 6989 · separate withdrawn qualification" },
] as const;

const pdf = (file:string) => "https://www.ocr.org.uk/Images/" + file + ".pdf";
const june2007Support = "https://kellymaths.com/assets/foam/markschemes/FoAM%20Mark%20Scheme%20June%202007.pdf";
function row(year: number, month: "January" | "June", documents: Pick<PastPaper, "questionPaper" | "markScheme" | "examinerReport">): PastPaper {
  return { year, session: `${month} ${year}`, group: "Multiple choice", title: "Foundations of Advanced Mathematics (MEI)",
    code: "6989/01", legacy: true, durationMinutes: 120, maxMarks: 40, ...documents };
}

export const ocrFoundationsArchive: SubjectPastPapers = {
  source: { label: "OCR 6989 withdrawal notice", url: ocrFoundationsWithdrawal },
  legacySource: { label: "OCR Foundations specification (6989)", url: ocrFoundationsSpecification },
  archiveNote: "This is a partial archive of verified OCR 6989 documents. It does not include any 6993 Additional Maths papers.",
  papers: [
    row(2018, "June", {questionPaper:pdf("537609-question-paper-6989-01-foundations-of-advanced-mathematics"),
      markScheme:pdf("537614-mark-scheme-unit-6989-01-foundations-of-advanced-mathematics")}),
    row(2018, "January", {markScheme:pdf("513946-mark-scheme-unit-6989-multiple-choice")}),
    // OCR's filename says 6993, but the actual June 2017 cover identifies 6989/01.
    row(2017, "June", {questionPaper:pdf("469400-question-paper-unit-6993-01-additional-mathematics-advanced-level"),
      markScheme:pdf("587017-mark-scheme-unit-6989-multiple-choice")}),
    row(2017, "January", {examinerReport:pdf("375947-examiners-report-january")}),
    row(2016, "June", {questionPaper:pdf("407123-question-paper-unit-6989-01-foundation-of-advanced-mathematics-intermediate-level"),
      markScheme:pdf("409689-mark-scheme-unit-6989-multiple-choice-june")}),
    row(2016, "January", {examinerReport:pdf("297001-examiners-report-january")}),
    row(2012, "January", {questionPaper:pdf("79050-question-paper-unit-6989-foundation-of-advanced-mathematics-intermediate-level"),
      examinerReport:pdf("64431-examiners-reports-january")}),
    row(2011, "January", {markScheme:pdf("60018-mark-scheme-unit-6989-01-multiple-choice-january")}),
    row(2010, "January", {examinerReport:pdf("61199-examiner-s-report-january")}),
    row(2011, "June", {questionPaper:pdf("65979-question-paper-unit-6989-foundation-of-advanced-mathematics-intermediate-level")}),
    row(2009, "June", {questionPaper:pdf("65487-question-paper-unit-6989-01-foundation-of-advanced-mathematics-intermediate-level")}),
    { ...row(2007, "June", {markScheme:june2007Support, examinerReport:june2007Support}), markSchemeLabel:"Mark scheme and report (combined)" },
    row(2007, "January", {questionPaper:"https://kellymaths.com/assets/foam/questionpapers/2007%20Jan%20Foundations%20of%20Advanced%20Maths%20Past%20Paper.pdf"}),
  ],
};
