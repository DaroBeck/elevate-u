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
