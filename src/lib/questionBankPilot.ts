import { estimateBankDifficulty, type BankObjectiveKey } from "./questionBankMarks";
import type { BankQuestionRef } from "./questionBankIndex";
import aqaBiology from "./questionBankData/aqa-gcse-biology-cell-biology.json";

// The numeric positions only: confirmed against the original QP and its MS.
const objective: Record<string,BankObjectiveKey> = {
  "2022-F:02.1": { optionCount:4, answers:[2] },
  "2022-F:02.5": { optionCount:4, answers:[2] },
  "2022-F:04.2": { optionCount:3, answers:[3] },
  "2022-F:04.6": { optionCount:5, answers:[3,5] },
  "2022-H:01.4": { optionCount:4, answers:[1] },
  "2023-F:01.5": { optionCount:3, answers:[1] },
  "2023-F:01.7": { optionCount:3, answers:[2] },
  "2023-F:01.8": { optionCount:3, answers:[2] },
  "2023-F:01.9": { optionCount:3, answers:[3] },
  "2023-F:04.3": { optionCount:3, answers:[3] },
};

// A primary-source link index, not extracts. Only the independently written
// short labels and source locators are stored; no question or scheme text.
export function getQuestionBankPilot(level: string, subject: string, board: string): BankQuestionRef[] {
  if (`${level}/${subject}/${board}` !== "gcse/biology/aqa") return [];
  return aqaBiology.map(row => {
    const [y,tierCode] = row.edition.split("-");
    const aqa = `https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/${y}/june/AQA-84611${tierCode}`;
    return {
      ...row,
      difficulty: estimateBankDifficulty(row.marks,row.format,row.skills),
      objective: objective[`${row.edition}:${row.ref}`],
      boardName: "AQA", subjectName: "GCSE Biology", paperLabel: "Paper 1",
      id: `aqa-8461-${row.edition}-${row.ref}`,
      year: Number(y), sitting: `June ${y}`, paperCode: `8461/1${tierCode}`,
      paperId: ":Paper 1", tier: tierCode === "F" ? "foundation" : "higher",
      questionPdf: `${aqa}-QP-JUN${y.slice(-2)}.PDF`,
      schemePdf: `${aqa}-MS-JUN${y.slice(-2)}.PDF`,
      ...(y === "2023" ? { examinerPdf: `${aqa}-WRE-JUN23.PDF` } : {}),
    };
  });
}
