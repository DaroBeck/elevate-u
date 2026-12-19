import { accountSubjectPaths } from "./subjectLimits";

// Client-safe membership helpers. A user's tier is stored on Clerk's public
// metadata (publicMetadata.membership); the server lookup lives in
// membership.server.ts.
//
// Tiers (matching the /memberships page):
//   free   — a single subtopic's notes, non-downloadable
//   novice — all revision notes, non-downloadable            (£6/mo)
//   master — all revision notes, downloadable + copyable     (£10/mo)
export type MembershipTier = "free" | "novice" | "master";

export const TIER_RANK: Record<MembershipTier, number> = {
  free: 0,
  novice: 1,
  master: 2,
};

export const TIER_LABELS: Record<MembershipTier, string> = {
  free: "Bronze",
  novice: "Silver",
  master: "Gold",
};

export function isMembershipTier(value: unknown): value is MembershipTier {
  return value === "free" || value === "novice" || value === "master";
}

export function parseMembershipTier(value: unknown): MembershipTier {
  return isMembershipTier(value) ? value : "free";
}

// The first subtopic of a subject is free; everything else needs Novice+.
export function canViewSubtopic(
  globalIndex: number,
  tier: MembershipTier,
): boolean {
  return globalIndex === 0 || TIER_RANK[tier] >= TIER_RANK.novice;
}

// Only Gold (master) can download or copy the notes, and not during the free
// Gold trial: downloads unlock with the first payment (see goldTrial).
export function canDownloadNotes(tier: MembershipTier, onTrial = false): boolean {
  return !onTrial && TIER_RANK[tier] >= TIER_RANK.master;
}

// What a user can use right now, from their Clerk public metadata (written by
// the Stripe webhook):
//   membership        "free" | "novice" | "master"   the subscription's tier
//   membershipTrial   true while a Gold subscription is in its free trial
//   goldTrialUsed     true once an account has started a Gold trial
//   seasonPassEndsAt  ms timestamp; an Exam Season Pass gives Gold until then
export type MembershipStatus = { tier: MembershipTier; onTrial: boolean; seasonPass: boolean };

export function membershipFromMetadata(meta: unknown, now = Date.now()): MembershipStatus {
  const m = (meta && typeof meta === "object" ? meta : {}) as Record<string, unknown>;
  const tier = parseMembershipTier(m.membership);
  const passEnds = typeof m.seasonPassEndsAt === "number" ? m.seasonPassEndsAt : 0;
  if (passEnds > now) return { tier: "master", onTrial: false, seasonPass: true };
  return { tier, onTrial: tier === "master" && m.membershipTrial === true, seasonPass: false };
}

export function hasUsedGoldTrial(meta: unknown): boolean {
  return Boolean(meta && typeof meta === "object" && (meta as Record<string, unknown>).goldTrialUsed === true);
}

// The Exam Season Pass is sold from 1 March to 15 June and runs to the end of
// June (UTC), so it can't be bought in the autumn as cheap year-round Gold.
export function seasonPassWindow(now = new Date()): { onSale: boolean; endsAt: number } {
  const year = now.getUTCFullYear();
  const opens = Date.UTC(year, 2, 1), closes = Date.UTC(year, 5, 16), endsAt = Date.UTC(year, 6, 1);
  const t = now.getTime();
  return { onSale: t >= opens && t < closes, endsAt };
}


export function revisionDownloadAccess(membership: MembershipStatus, accountSubjects: unknown, coursePath: string): "allowed" | "plan" | "subject" {
  if (!canDownloadNotes(membership.tier,membership.onTrial)) return "plan";
  return accountSubjectPaths(accountSubjects).includes(coursePath) ? "allowed" : "subject";
}
