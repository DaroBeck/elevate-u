export type FocusDetails = { subject: string; subjectKey?: string; activity: string };

export const focusTasks = ["Past paper", "Homework", "Topic questions", "Revision notes", "Flashcards", "Other"] as const;

function label(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/[\p{Cc}\p{Cf}]/gu, "").trim().replace(/\s+/g, " ").slice(0, 72);
}

export function cleanFocusDetails(input: unknown): FocusDetails | undefined {
  if (!input || typeof input !== "object") return;
  const row = input as Partial<FocusDetails>;
  const subject = label(row.subject), activity = label(row.activity);
  if (!subject && !activity) return;
  const subjectKey = typeof row.subjectKey === "string" && /^\/[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+$/.test(row.subjectKey) &&
    row.subjectKey.length <= 210 ? row.subjectKey : undefined;
  return { subject, activity, ...(subject && subjectKey ? { subjectKey } : {}) };
}
