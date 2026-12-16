import type { MembershipTier } from "./membership";

// Display-only roadmap. Readiness and runtime authorisation are separate.
export type ResourceAccess = "public" | "account" | "novice" | "master";

export const membershipPrices = {
  free: { monthly: 0, yearly: 0 },
  novice: { monthly: 6, yearly: 60 },
  master: { monthly: 10, yearly: 100 },
} as const satisfies Record<MembershipTier, { monthly: number; yearly: number }>;

export const resourceAccessMetals = { account: "Bronze", novice: "Silver", master: "Gold" } as const;

export const resourceAccessLabels: Record<ResourceAccess, string> = {
  public: "Free access",
  account: "Free account",
  novice: `Novice · £${membershipPrices.novice.monthly}/month`,
  master: `Master · £${membershipPrices.master.monthly}/month`,
};

export const resourceAccessByContent: Readonly<Record<string, { access: ResourceAccess; note?: string }>> = {
  "topic-frequency": { access: "public" },
  "blurt-mode": { access: "public" },
  "past-papers": { access: "public" },
  "question-bank": { access: "public" },
  "topic-practice": { access: "novice" },
  "revision-notes": { access: "novice" },
  "flashcards": { access: "novice", note: "In-site study with Novice · exports planned for Master" },
  "mindmaps": { access: "novice" },
  "learning-checklist": { access: "public" },
  "subject-mastery": { access: "account", note: "Free account to track your progress" },
  "mock-papers": { access: "master" },
  "full-course": { access: "master" },
};
