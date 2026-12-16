import type { MembershipTier } from "./membership";

// Display-only roadmap. Readiness and runtime authorisation are separate.
export type ResourceAccess = "public" | "account" | "novice" | "master";

export const membershipPrices = {
  free: { monthly: 0, yearly: 0 },
  novice: { monthly: 6, yearly: 60 },
  master: { monthly: 10, yearly: 100 },
} as const satisfies Record<MembershipTier, { monthly: number; yearly: number }>;

// Without an account the Question Bank shows this many questions for each set
// of filters; a free (Bronze) account opens the rest.
export const bankTasterQuestions = 10;

// Only a visitor (accounts on, not signed in) is held to the taster.
export function bankTaster<T>(items: readonly T[], status: "off" | "loading" | "visitor" | "signed-in") {
  const shown = status === "visitor" ? items.slice(0, bankTasterQuestions) : [...items];
  return { shown, locked: items.length - shown.length };
}

// One-off Gold for the run-up to summer exams. Display-only until payments go live.
export const examSeasonPass = { price: 30, from: "March", to: "June", tier: "master" } as const;

// Free 7-day Gold trial: one per account, everything viewable online, but no
// downloads or exports until the first payment, so a trial can't be used to
// bulk-download notes, worksheets, slides or flashcard decks.
export const goldTrial = { days: 7, downloadsDuringTrial: 0, perAccount: 1 } as const;

export const resourceAccessMetals = { account: "Bronze", novice: "Silver", master: "Gold" } as const;

export const resourceAccessLabels: Record<ResourceAccess, string> = {
  public: "Free access",
  account: "Bronze · free account",
  novice: `Silver · £${membershipPrices.novice.monthly}/month`,
  master: `Gold · £${membershipPrices.master.monthly}/month`,
};

export const resourceAccessByContent: Readonly<Record<string, { access: ResourceAccess; note?: string }>> = {
  "topic-frequency": { access: "public" },
  "blurt-mode": { access: "public" },
  "past-papers": { access: "public" },
  "question-bank": { access: "public" },
  "topic-practice": { access: "novice" },
  "revision-notes": { access: "novice" },
  "flashcards": { access: "novice", note: "In-site study with Silver · exports planned for Gold" },
  "mindmaps": { access: "novice" },
  "learning-checklist": { access: "public" },
  "subject-mastery": { access: "account", note: "Free account to track your progress" },
  "mock-papers": { access: "master" },
  "full-course": { access: "master" },
};
