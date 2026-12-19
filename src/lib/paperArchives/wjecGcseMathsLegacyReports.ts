import data from "./addons/wjec-gcse-maths-legacy-reports.json";
import type { SubjectPastPapers } from "../pastPapers";

const wrong2018 = "https://www.wjec.co.uk/media/bqtpsr0e/gcse-mathematics-numeracy-examiner-report-november-2018.pdf";
const reports: Readonly<Record<string,string>> = data;

export function fillWjecGcseMathsLegacyReports(archive: SubjectPastPapers): SubjectPastPapers {
  return {
    ...archive,
    papers: archive.papers.map(paper => {
      if (!paper.legacy || paper.modified || !paper.questionPaper || (paper.kind && paper.kind !== "past")) return paper;
      const file = paper.questionPaper.split(/[?#]/,1)[0].split("/").at(-1) ?? "";
      const code = /-(3300|3310)(?:u\d{2}-\d|-[0-9]{2})\.pdf$/i.exec(file)?.[1];
      if (!code) return paper;
      const examinerReport = reports[`${paper.session}|${code}`];
      const mismatch = code==="3300"&&paper.session==="November 2018"&&paper.examinerReport===wrong2018;
      return examinerReport&&(!paper.examinerReport||mismatch) ? {...paper, examinerReport} : paper;
    }),
  };
}
