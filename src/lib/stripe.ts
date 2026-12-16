import "server-only";
import Stripe from "stripe";

// Payments are gated behind config, like Clerk — the app runs fully without a
// Stripe key; the membership buttons just fall back to a "coming soon" message.
export const isStripeConfigured = Boolean(process.env.STRIPE_SECRET_KEY);

export function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("Stripe is not configured (set STRIPE_SECRET_KEY).");
  return new Stripe(key);
}

// The Stripe Price id for a paid tier + billing period, from env vars:
//   STRIPE_PRICE_NOVICE_MONTHLY / _YEARLY, STRIPE_PRICE_MASTER_MONTHLY / _YEARLY
export function priceIdFor(
  tier: "novice" | "master",
  yearly: boolean,
): string | null {
  const key = `STRIPE_PRICE_${tier.toUpperCase()}_${yearly ? "YEARLY" : "MONTHLY"}`;
  return process.env[key] || null;
}

// Checkout is only offered when everything it needs is set AND the switch is
// on, so keys can be added (and tested) before anything goes on sale.
//   PAYMENTS_ENABLED=true, STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, Clerk keys
export function paymentsLive(): boolean {
  return process.env.PAYMENTS_ENABLED === "true" && isStripeConfigured &&
    Boolean(process.env.STRIPE_WEBHOOK_SECRET) && Boolean(process.env.CLERK_SECRET_KEY);
}

// One-off Exam Season Pass price (STRIPE_PRICE_SEASON_PASS).
export function seasonPassPriceId(): string | null {
  return process.env.STRIPE_PRICE_SEASON_PASS || null;
}

// Which tier a subscription's price belongs to, so a plan switched in the
// billing portal still sets the right tier.
export function tierForPrice(priceId: string | undefined | null): "novice" | "master" | null {
  if (!priceId) return null;
  for (const tier of ["novice", "master"] as const) {
    if (priceId === priceIdFor(tier, false) || priceId === priceIdFor(tier, true)) return tier;
  }
  return null;
}
