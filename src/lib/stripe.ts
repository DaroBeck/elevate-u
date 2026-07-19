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
