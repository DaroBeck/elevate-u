// Pure mapping from Stripe events to the Clerk public metadata the site reads
// (see membershipFromMetadata). Kept free of Stripe/Clerk clients so it can be tested.

export type MetadataPatch = Record<string, string | number | boolean | null>;

export type SubscriptionFacts = {
  status: string;
  tier: "novice" | "master" | null;
};

// A subscription's current state → what the account gets.
export function patchForSubscription({ status, tier }: SubscriptionFacts): MetadataPatch {
  if (!tier || !["active", "trialing", "past_due"].includes(status)) {
    return { membership: "free", membershipTrial: false };
  }
  const trialing = status === "trialing";
  return {
    membership: tier,
    membershipTrial: trialing && tier === "master",
    ...(trialing && tier === "master" ? { goldTrialUsed: true } : {}),
  };
}

// A paid Exam Season Pass → Gold until the pass ends.
export function patchForSeasonPass(endsAt: number, now = Date.now()): MetadataPatch | null {
  return Number.isFinite(endsAt) && endsAt > now ? { seasonPassEndsAt: endsAt } : null;
}
