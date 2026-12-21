import type { BankQuestionRef, BankResultTag } from "./questionBankIndex";

export const RECENT_RETRY_MS = 14 * 24 * 60 * 60 * 1000;

/** Only a verified, fine-grained syllabus tag can establish the same skill. */
function skillKey(q: BankQuestionRef, tags: ReadonlyMap<string, BankResultTag>) {
  const matched = [...new Set(q.codes)].flatMap(code => tags.get(code) ?? []);
  const leaves = matched.filter(tag => tag.ids.length === 1);
  if (!leaves.length) return "";
  const ids = new Set(leaves.map(tag => tag.ids[0]));
  // Do not quietly drop a second, broader topic that the identified skill does not cover.
  if (matched.length !== new Set(q.codes).size || matched.some(tag => !tag.ids.some(id => ids.has(id)))) return "";
  return [...ids].sort().join("|");
}

function parentQuestion(q: BankQuestionRef) {
  return [q.sitting, q.paperCode, q.ref.trim().replace(/^q\s*/i, "").split(/[a-zA-Z.(\s]/)[0]].join(":");
}

function prompt(q: BankQuestionRef) {
  return q.preview.normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
}

function samePrintedQuestion(a: BankQuestionRef, b: BankQuestionRef) {
  const preview = prompt(a);
  return a.id === b.id || a.twin?.id === b.id || b.twin?.id === a.id ||
    parentQuestion(a) === parentQuestion(b) ||
    Boolean(preview.length >= 40 && preview === prompt(b)) ||
    Boolean(a.images && b.images && a.images.base === b.images.base &&
      a.images.question.some(([key]) => b.images?.question.some(([other]) => key === other)));
}

/** Refuse to guess if the bank has no reliably comparable unseen calculation. */
export function pickFreshCalculation(
  source: BankQuestionRef,
  pool: readonly BankQuestionRef[],
  tags: ReadonlyMap<string, BankResultTag>,
  seen: ReadonlySet<string>,
  index: readonly BankQuestionRef[] = pool,
) {
  const skill = skillKey(source, tags);
  if (!source.skills.includes("calculation") || !source.difficulty || !skill || source.marks < 1) return;
  const sameTag = (q: BankQuestionRef) => skillKey(q, tags) === skill;
  const prior = index.filter(q => seen.has(q.id) || Boolean(q.twin && seen.has(q.twin.id)));
  const styles = [...new Set(source.skills)].sort().join("|");
  return pool.filter(q => !seen.has(q.id) && (!q.twin || !seen.has(q.twin.id)) &&
    q.boardName === source.boardName && q.subjectName === source.subjectName &&
    q.tier === source.tier && q.qualLevel === source.qualLevel &&
    q.format === source.format && q.difficulty === source.difficulty &&
    Number.isInteger(q.marks) && q.marks > 0 && Math.abs(q.marks - source.marks) <= 1 &&
    [...new Set(q.skills)].sort().join("|") === styles && sameTag(q) &&
    !samePrintedQuestion(source, q) && !prior.some(previous => samePrintedQuestion(previous, q))
  ).sort((a,b) => Math.abs(a.marks - source.marks) - Math.abs(b.marks - source.marks) ||
    Number(a.sitting === source.sitting) - Number(b.sitting === source.sitting) ||
    b.year - a.year || a.id.localeCompare(b.id))[0];
}

export function recentRetryViews(raw: string | null, now: number): Record<string, number> {
  try {
    const saved = JSON.parse(raw ?? "{}");
    if (!saved || Array.isArray(saved) || typeof saved !== "object") return {};
    return Object.fromEntries(Object.entries(saved).filter((entry): entry is [string, number] =>
      typeof entry[1] === "number" && entry[1] <= now && now - entry[1] < RECENT_RETRY_MS));
  } catch { return {}; }
}
