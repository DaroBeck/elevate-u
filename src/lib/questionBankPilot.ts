import type { BankQuestionRef } from "./questionBankIndex";
import aqaBiology from "./questionBankData/aqa-gcse-biology-cell-biology.json";

// A primary-source link index, not extracts. Only the independently written
// short labels and source locators are stored; no question or scheme text.
export function getQuestionBankPilot(level: string, subject: string, board: string): BankQuestionRef[] {
  if (`${level}/${subject}/${board}` !== "gcse/biology/aqa") return [];
  return aqaBiology.map(row => {
    const [y,tierCode] = row.edition.split("-");
    const aqa = `https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/${y}/june/AQA-84611${tierCode}`;
    return {
      ...row,
      id: `aqa-8461-${row.edition}-${row.ref}`,
      year: Number(y), sitting: `June ${y}`, paperCode: `8461/1${tierCode}`,
      paperId: ":Paper 1", tier: tierCode === "F" ? "foundation" : "higher",
      questionPdf: `${aqa}-QP-JUN${y.slice(-2)}.PDF`,
      schemePdf: `${aqa}-MS-JUN${y.slice(-2)}.PDF`,
      ...(y === "2023" ? { examinerPdf: `${aqa}-WRE-JUN23.PDF` } : {}),
    };
  });
}
