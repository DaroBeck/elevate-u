import type { BankQuestionRef } from "./questionBankIndex";
import { estimateBankDifficulty, type BankObjectiveKey } from "./questionBankMarks";
import references from "./questionBankData/verified-question-references.json";

type IndexedRow = Pick<BankQuestionRef,"ref"|"marks"|"codes"|"format"|"skills"|"questionPage"|"contextPage"|"schemePage"> & { objective?: BankObjectiveKey };
type OfficialEdition = {
  boardName: string; subjectName: string;
  paperCode: string; year: number; sitting: string; paperLabel: string;
  tier: string | null; questionPdf: string; schemePdf: string; rows: IndexedRow[];
};
const verified = references as Readonly<Record<string,OfficialEdition[]>>;
const safe = (s:string) => s.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"");

function summary(row: IndexedRow) {
  if (row.objective) return "Use the numbered choices in the original paper. Check your answer here when you are ready.";
  if (row.skills.includes("calculation")) return "Open the original question for the values and units. Use the mark scheme to check both your working and final answer.";
  if (row.skills.includes("data-interpretation")) return "Use the tables, graphs or other information supplied with the original question.";
  if (row.skills.includes("source-analysis")) return "Open the original question and its source material before answering.";
  return "Read the original question and any accompanying material before checking your answer against the official mark scheme.";
}

export function getRolloutQuestionRefs(level: string, subject: string, board: string): BankQuestionRef[] {
  const route = `${level}/${subject}/${board}`;
  const qualLevel = level === "a-level" || level === "as-level" ? level : undefined;
  const seen = new Set<string>();
  return (verified[route] ?? []).flatMap(edition => edition.rows.flatMap(row => {
    const id = [safe(route),edition.year,safe(edition.sitting),safe(edition.paperCode),row.ref].join("-");
    if (seen.has(id)) return [];
    seen.add(id);
    return [{
      ...row,id,
      title:`Question ${row.ref}`,
      preview:summary(row),
      boardName:edition.boardName, subjectName:edition.subjectName, paperLabel:edition.paperLabel,
      paperId:`:${edition.paperLabel}`, paperCode:edition.paperCode, year:edition.year, sitting:edition.sitting,
      tier:edition.tier || undefined, qualLevel, questionPdf:edition.questionPdf, schemePdf:edition.schemePdf,
      difficulty:estimateBankDifficulty(row.marks,row.format,row.skills), indexingStage:"verified-reference",
    }];
  }));
}
