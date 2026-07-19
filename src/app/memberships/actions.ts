"use server";

import { currentUser } from "@clerk/nextjs/server";
import { headers } from "next/headers";
import { getStripe, isStripeConfigured, priceIdFor } from "@/lib/stripe";

export type CheckoutResult = { ok: boolean; url?: string; message?: string };

// Starts a Stripe Checkout session for a paid tier and returns the URL for the
// client to redirect to. Membership is granted by the webhook on success.
export async function createCheckoutSession(input: {
  tier: "novice" | "master";
  yearly: boolean;
}): Promise<CheckoutResult> {
  if (!isStripeConfigured) {
    return { ok: false, message: "Payments aren't set up yet — check back soon." };
  }
  const user = await currentUser();
  if (!user) return { ok: false, message: "Please sign in first." };

  const price = priceIdFor(input.tier, input.yearly);
  if (!price) return { ok: false, message: "This plan isn't available yet." };

  try {
    const stripe = getStripe();
    const origin =
      (await headers()).get("origin") ||
      process.env.NEXT_PUBLIC_APP_URL ||
      "http://localhost:3000";
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price, quantity: 1 }],
      customer_email: user.emailAddresses[0]?.emailAddress,
      client_reference_id: user.id,
      metadata: { userId: user.id, tier: input.tier },
      subscription_data: { metadata: { userId: user.id, tier: input.tier } },
      success_url: `${origin}/memberships?checkout=success`,
      cancel_url: `${origin}/memberships?checkout=canceled`,
      allow_promotion_codes: true,
    });
    return { ok: true, url: session.url ?? undefined };
  } catch {
    return { ok: false, message: "Couldn't start checkout — please try again." };
  }
}
