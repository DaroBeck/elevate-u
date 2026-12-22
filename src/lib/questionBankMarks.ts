export const bankScoreStorageKey = "elevateu:question-scores:v1";
export const bankScoresChanged = "elevateu:question-scores-changed";

export type BankDifficulty = "warm-up" | "core" | "stretch" | "challenge";
/** `alsoAccepted`: other options the mark scheme allows on a one-mark question ("B ✓ ALLOW A", "B OR C"). */
export type BankObjectiveKey = { optionCount: number; answers: number[]; letters?: boolean; alsoAccepted?: number[] };
/** `at`: when it was marked (scores saved before this was recorded have none). */
export type BankQuestionScore = { awarded: number; max: number; method: "checked" | "self"; at?: number };

export const bankDifficultyLabels: Record<BankDifficulty,string> = {
  "warm-up":"Warm-up", core:"Core", stretch:"Stretch", challenge:"Challenge",
};

// A starting estimate for the pilot, not an exam-board or third-party rating.
export function estimateBankDifficulty(marks: number, format: string, skills: readonly string[]): BankDifficulty {
  if (marks >= 5) return "challenge";
  if (marks >= 3 || (marks >= 2 && skills.includes("calculation"))) return "stretch";
  return marks === 1 && (format === "multiple-choice" || format === "short-answer") && !skills.length ? "warm-up" : "core";
}

export function checkBankChoices(key: BankObjectiveKey, choices: readonly number[], max: number): BankQuestionScore | undefined {
  if (!Number.isInteger(key.optionCount) || !Number.isInteger(max) || max < 1 || key.answers.length !== max) return;
  const accepted = new Set(key.answers);
  const selected = new Set(choices);
  const valid = (i: number) => Number.isInteger(i) && i >= 1 && i <= key.optionCount;
  if (accepted.size !== max || !key.answers.every(valid) || selectionsInvalid()) return;
  if (max === 1) key.alsoAccepted?.filter(valid).forEach(i => accepted.add(i));
  const awarded = Math.min(max, choices.filter(i => accepted.has(i)).length);
  return { awarded, max, method:"checked" };

  function selectionsInvalid() {
    return selected.size !== max || choices.length !== selected.size || !choices.every(valid);
  }
}

export function recordableBankScore(entered: string, max: number): BankQuestionScore | undefined {
  if (!/^\d+$/.test(entered.trim()) || !Number.isInteger(max) || max < 1) return;
  const awarded = Number(entered);
  if (!Number.isSafeInteger(awarded) || awarded > max) return;
  return { awarded,max,method:"self" };
}

export function parseBankScores(raw: string | null): Record<string,BankQuestionScore> {
  const result: Record<string,BankQuestionScore> = {};
  try {
    const value = JSON.parse(raw ?? "{}");
    if (!value || typeof value !== "object" || Array.isArray(value)) return result;
    for (const [id, v] of Object.entries(value)) {
      if (!/^[a-z0-9][a-z0-9_.:-]{0,249}$/i.test(id) || ["constructor", "__proto__", "prototype"].includes(id)) continue;
      if (!v || typeof v !== "object" || !("awarded" in v && "max" in v && "method" in v)) continue;
      if (typeof v.awarded !== "number" || typeof v.max !== "number" || !Number.isInteger(v.awarded) ||
        !Number.isInteger(v.max) || v.awarded < 0 || v.max < 1 || v.awarded > v.max || v.max > 150 ||
        (v.method !== "checked" && v.method !== "self")) continue;
      const at = "at" in v && typeof v.at === "number" && Number.isFinite(v.at) && v.at > 0 ? v.at : undefined;
      result[id] = { awarded:v.awarded, max:v.max, method:v.method, ...(at ? { at } : {}) };
    }
  } catch { /* Malformed records are not treated as scores. */ }
  return result;
}

/** Combine display scores, leaving the standalone question and session stores independent. */
export function mergeBankScores(
  solo: Readonly<Record<string, BankQuestionScore>>,
  sessions: Readonly<Record<string, BankQuestionScore>>,
): Record<string, BankQuestionScore> {
  const result = { ...solo };
  for (const [id, score] of Object.entries(sessions)) {
    if (!Object.hasOwn(result, id) || (score.at ?? 0) > (result[id].at ?? 0)) result[id] = score;
  }
  return result;
}
