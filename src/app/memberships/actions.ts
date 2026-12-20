"use server";

import { currentUser } from "@clerk/nextjs/server";
import { headers } from "next/headers";
import { goldTrial } from "@/lib/resourceAccess";
import { hasUsedGoldTrial, membershipFromMetadata, seasonPassWindow } from "@/lib/membership";
import { getStripe, paymentsLive, priceIdFor, seasonPassPriceId } from "@/lib/stripe";

export type CheckoutResult = { ok: boolean; url?: string; message?: string };
export type CheckoutPlan = "novice" | "master" | "season-pass";

async function origin() {
  return (await headers()).get("origin") || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
}

// Starts a Stripe Checkout session and returns its URL. The plan is granted by
// the webhook (/api/stripe/webhook), never here.
export async function createCheckoutSession(input: { plan: CheckoutPlan; yearly: boolean }): Promise<CheckoutResult> {
  if (!paymentsLive()) return { ok: false, message: "Checkout couldn't start just now. Please try again in a moment." };
  const user = await currentUser();
  if (!user) return { ok: false, message: "Please sign in first." };
  // Same lookup as Settings' billing (getBillingInfo / the portal), so it finds the same customer.
  const email = user.emailAddresses[0]?.emailAddress;
  const status = membershipFromMetadata(user.publicMetadata);

  try {
    const stripe = getStripe();
    const base = await origin();
    // Reuse one Stripe customer per account so billing history and trials stay together.
    const existing = email ? (await stripe.customers.list({ email, limit: 1 })).data[0] : undefined;
    const customer = existing?.id ?? (await stripe.customers.create({ email, metadata: { userId: user.id } })).id;
    const common = {
      customer,
      client_reference_id: user.id,
      success_url: `${base}/memberships?checkout=success`,
      cancel_url: `${base}/memberships?checkout=canceled`,
    };

    if (input.plan === "season-pass") {
      const price = seasonPassPriceId();
      const window = seasonPassWindow();
      if (!price) return { ok: false, message: "Checkout couldn't start just now. Please try again in a moment." };
      if (!window.onSale) return { ok: false, message: "The Exam Season Pass is on sale from 1 March to 15 June." };
      if (status.seasonPass) return { ok: false, message: "You already have this season’s pass." };
      const session = await stripe.checkout.sessions.create({
        ...common,
        mode: "payment",
        line_items: [{ price, quantity: 1 }],
        metadata: { userId: user.id, plan: "season-pass", endsAt: String(window.endsAt) },
        payment_intent_data: { metadata: { userId: user.id, plan: "season-pass" } },
      });
      return { ok: true, url: session.url ?? undefined };
    }

    const price = priceIdFor(input.plan, input.yearly);
    if (!price) return { ok: false, message: "Checkout couldn't start just now. Please try again in a moment." };
    const subs = (await stripe.subscriptions.list({ customer, status: "all", limit: 10 })).data;
    if (subs.some(s => ["active", "trialing", "past_due"].includes(s.status))) {
      return { ok: false, message: "You already have a plan. Use “Manage plan” in Settings to change it." };
    }
    // One Gold trial per account (and per billing customer), card taken up front.
    const trial = input.plan === "master" && !hasUsedGoldTrial(user.publicMetadata) && !subs.some(s => s.trial_start);
    const session = await stripe.checkout.sessions.create({
      ...common,
      mode: "subscription",
      line_items: [{ price, quantity: 1 }],
      payment_method_collection: "always",
      allow_promotion_codes: true,
      metadata: { userId: user.id, tier: input.plan, trial: trial ? "yes" : "no" },
      subscription_data: {
        metadata: { userId: user.id, tier: input.plan },
        ...(trial ? { trial_period_days: goldTrial.days } : {}),
      },
    });
    return { ok: true, url: session.url ?? undefined };
  } catch {
    return { ok: false, message: "Couldn't start checkout. Please try again." };
  }
}
