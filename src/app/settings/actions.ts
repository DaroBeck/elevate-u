"use server";

import { clerkClient, currentUser } from "@clerk/nextjs/server";
import { headers } from "next/headers";
import { getBillingInfo, type BillingInfo } from "@/lib/billing";
import { getStripe, isStripeConfigured } from "@/lib/stripe";

export type ActionResult = { ok: boolean; url?: string; message?: string };

// Billing snapshot for the current signed-in user, callable from the client
// (the settings pages live inside Clerk's profile modal, so there's no server
// page to fetch this for them). Stripe secrets stay server-side.
export async function getBillingSnapshot(): Promise<BillingInfo> {
  const user = await currentUser();
  const email = user?.emailAddresses[0]?.emailAddress;
  if (!email) {
    return { configured: false, customerId: null, subscription: null, invoices: [] };
  }
  return getBillingInfo(email);
}

async function originUrl(): Promise<string> {
  return (
    (await headers()).get("origin") ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "http://localhost:3000"
  );
}

// Opens the Stripe-hosted billing portal, where the user can update their card,
// switch billing cycle, or cancel. Returns a URL for the client to redirect to.
export async function createBillingPortalSession(): Promise<ActionResult> {
  if (!isStripeConfigured) {
    return { ok: false, message: "Billing isn't set up yet." };
  }
  const user = await currentUser();
  const email = user?.emailAddresses[0]?.emailAddress;
  if (!user || !email) return { ok: false, message: "Please sign in first." };

  try {
    const stripe = getStripe();
    const customers = await stripe.customers.list({ email, limit: 1 });
    const customerId = customers.data[0]?.id;
    if (!customerId) {
      return {
        ok: false,
        message: "No billing account yet — start a membership first.",
      };
    }
    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: `${await originUrl()}/settings?tab=membership`,
    });
    return { ok: true, url: session.url };
  } catch {
    return { ok: false, message: "Couldn't open billing — please try again." };
  }
}

// Persists the user's email-notification preferences on Clerk public metadata.
export async function updateEmailPrefs(prefs: {
  product: boolean;
  progress: boolean;
  marketing: boolean;
}): Promise<ActionResult> {
  const user = await currentUser();
  if (!user) return { ok: false, message: "Please sign in first." };
  try {
    const client = await clerkClient();
    await client.users.updateUserMetadata(user.id, {
      publicMetadata: { emailPrefs: prefs },
    });
    return { ok: true };
  } catch {
    return { ok: false, message: "Couldn't save — please try again." };
  }
}
