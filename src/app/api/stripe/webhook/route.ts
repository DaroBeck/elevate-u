import { clerkClient } from "@clerk/nextjs/server";
import type Stripe from "stripe";
import { getStripe, isStripeConfigured } from "@/lib/stripe";

// Stripe → ElevateU webhook. On a completed checkout it grants the purchased
// membership tier on the user's Clerk metadata; on cancellation it reverts to
// free. Point your Stripe webhook at /api/stripe/webhook and set
// STRIPE_WEBHOOK_SECRET.
export async function POST(req: Request) {
  if (!isStripeConfigured) {
    return new Response("Stripe not configured", { status: 200 });
  }

  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = req.headers.get("stripe-signature");
  const body = await req.text();

  let event: Stripe.Event;
  try {
    if (secret) {
      // A signing secret is configured — require and verify the signature.
      if (!signature) return new Response("Missing signature", { status: 400 });
      event = stripe.webhooks.constructEvent(body, signature, secret);
    } else {
      // No signing secret configured — parse unverified (dev only).
      event = JSON.parse(body) as Stripe.Event;
    }
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }

  async function setMembership(userId: string, membership: string) {
    const client = await clerkClient();
    await client.users.updateUserMetadata(userId, {
      publicMetadata: { membership },
    });
  }

  try {
    if (event.type === "checkout.session.completed") {
      const s = event.data.object as Stripe.Checkout.Session;
      const userId = s.metadata?.userId ?? s.client_reference_id ?? undefined;
      const tier = s.metadata?.tier;
      if (userId && tier) await setMembership(userId, tier);
    } else if (event.type === "customer.subscription.deleted") {
      const sub = event.data.object as Stripe.Subscription;
      const userId = sub.metadata?.userId;
      if (userId) await setMembership(userId, "free");
    }
  } catch {
    return new Response("Handler error", { status: 500 });
  }

  return new Response("ok", { status: 200 });
}
