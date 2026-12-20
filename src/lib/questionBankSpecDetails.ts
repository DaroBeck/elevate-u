import { fsmqQuestionBankDetails, gcseMathsQuestionBankDetails, meiQuestionBankDetails, otherFurtherMathsDetails } from "./questionBankFurtherMaths";
import type { BankSpecDetails } from "./questionBank";
import type { Level } from "./subjects";

type OutlineDetailsByCourse = Readonly<Record<string, BankSpecDetails>>;

// Load the board-verified topic metadata server-side, and send only the current
// course to the picker. Each level can be updated without touching the others.
const loaders = {
  gcse: () => import("./questionBankSpecData/gcse.json"),
  igcse: () => import("./questionBankSpecData/igcse.json"),
  "o-level": () => import("./questionBankSpecData/o-level.json"),
  "as-level": () => import("./questionBankSpecData/as-level.json"),
  "a-level": () => import("./questionBankSpecData/a-level.json"),
  ib: () => import("./questionBankSpecData/ib.json"),
  ap: () => import("./questionBankSpecData/ap.json"),
  "level-2": () => import("./questionBankSpecData/level-2.json"),
  "level-3": () => import("./questionBankSpecData/level-3.json"),
} satisfies Partial<Record<Level, () => Promise<{ default: OutlineDetailsByCourse }>>>;

export async function getBankSpecificationDetails(level: string, subject: string, board: string): Promise<BankSpecDetails> {
  if (!Object.hasOwn(loaders, level)) return {};
  const mod = await loaders[level as keyof typeof loaders]();
  const courses: OutlineDetailsByCourse = mod.default;
  const details = courses[`${level}/${subject}/${board}`] ?? {};
  const refinements = { ...meiQuestionBankDetails(level, subject, board), ...otherFurtherMathsDetails(level, subject, board), ...gcseMathsQuestionBankDetails(level, subject, board), ...fsmqQuestionBankDetails(level, subject, board) };
  const merged: Record<string, BankSpecDetails[string]> = { ...details };
  for (const [id, row] of Object.entries(refinements)) {
    merged[id] = { ...merged[id], ...row, topics: { ...merged[id]?.topics, ...row.topics } };
  }
  return merged;
}
