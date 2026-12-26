import type { BankQuestionRef } from "./questionBankIndex";

export type BankCropKind = "stem" | "question" | "scheme";

/** Identify a failed crop by its bank key, including shared context and shared mark schemes. */
export function describeBankCrop(parts: readonly BankQuestionRef[], key: string, document: "question" | "scheme") {
  const matches: { part: BankQuestionRef; kind: BankCropKind }[] = [];
  for (const part of parts) {
    if (document === "scheme") {
      if (part.images?.scheme.some(image => image[0] === key)) matches.push({ part, kind: "scheme" });
    } else if (part.images?.question.some(image => image[0] === key)) {
      matches.push({ part, kind: "question" });
    } else if (part.images?.stem.some(image => image[0] === key)) {
      matches.push({ part, kind: "stem" });
    }
  }
  const first = matches[0];
  if (!first) return undefined;
  const { part, kind } = first;
  const page = kind === "scheme" ? part.schemePage : kind === "stem" ? part.contextPage : part.questionPage;
  // Page metadata describes the question (or shared context) start, not necessarily the exact page of a crop.
  const sourcePage = Number.isInteger(page) && page > 0 ? page : undefined;
  const sourceUrl = kind === "scheme" ? part.schemePdf : part.questionPdf;
  const label = kind === "scheme" ? "mark scheme" : kind === "stem" ? "question context" : "question";
  const refs = [...new Set(matches.map(match => match.part.ref))];
  return {
    part, kind, key, label, sourcePage,
    href: sourceUrl ? sourceUrl.split("#")[0] + (sourcePage ? "#page=" + sourcePage : "") : undefined,
    refs,
    item: `Broken crop ${key} · ${label} · ${part.paperCode} · Q${part.ref}`.slice(0,120),
    details: `The ${label} crop ${key} would not load. ${part.sitting} · ${part.paperCode} · Q${refs.join(", Q")}. Question reference: ${part.id}.`.slice(0,1000),
  };
}

export type BankCropRecovery = NonNullable<ReturnType<typeof describeBankCrop>>;

/** Combined AS/A-level banks can display an AS question on the A-level page. Report to its real route. */
export function cropReportTarget(path: string, recovery: BankCropRecovery) {
  const [, displayedLevel, subject, board, section] = path.split("/");
  if (!displayedLevel || !subject || !board || section !== "question-bank") return undefined;
  const level = recovery.part.qualLevel ?? displayedLevel;
  return { level, subject, board, section, questionId: recovery.part.id, cropKey: recovery.key, cropKind: recovery.kind };
}
