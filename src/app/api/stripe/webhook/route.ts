import { clerkClient } from "@clerk/nextjs/server";
import type Stripe from "stripe";
import { patchForSeasonPass, patchForSubscription, type MetadataPatch } from "@/lib/membershipWebhook";
import { getStripe, isStripeConfigured, tierForPrice } from "@/lib/stripe";

// Stripe → ElevateU webhook: keeps each account's plan (Clerk public metadata)
// in step with Stripe. Point a Stripe webhook at /api/stripe/webhook with these
// events: checkout.session.completed, customer.subscription.created,
// customer.subscription.updated, customer.subscription.deleted.
// Every request must be signed with STRIPE_WEBHOOK_SECRET; without it nothing
// is accepted, so nobody can grant themselves a plan by posting here.
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!isStripeConfigured || !secret) return new Response("Payments not configured", { status: 503 });

  const stripe = getStripe();
  const signature = req.headers.get("stripe-signature");
  if (!signature) return new Response("Missing signature", { status: 400 });
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(await req.text(), signature, secret);
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }

  async function update(userId: string | undefined | null, patch: MetadataPatch | null) {
    if (!userId || !patch) return;
    const client = await clerkClient();
    await client.users.updateUserMetadata(userId, { publicMetadata: patch });
  }

  function subscriptionPatch(sub: Stripe.Subscription) {
    const tier = tierForPrice(sub.items.data[0]?.price?.id) ??
      (sub.metadata?.tier === "novice" || sub.metadata?.tier === "master" ? sub.metadata.tier : null);
    return patchForSubscription({ status: sub.status, tier });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.userId ?? session.client_reference_id;
        if (session.mode === "payment" && session.metadata?.plan === "season-pass" && session.payment_status === "paid") {
          await update(userId, patchForSeasonPass(Number(session.metadata.endsAt)));
        } else if (session.mode === "subscription" && typeof session.subscription === "string") {
          await update(userId, subscriptionPatch(await stripe.subscriptions.retrieve(session.subscription)));
        }
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        await update(sub.metadata?.userId, event.type === "customer.subscription.deleted"
          ? patchForSubscription({ status: "canceled", tier: null })
          : subscriptionPatch(sub));
        break;
      }
    }
  } catch {
    // Stripe retries on a 5xx, so a brief Clerk outage doesn't lose the update.
    return new Response("Handler error", { status: 500 });
  }
  return new Response("ok", { status: 200 });
}
