import "server-only";
import type Stripe from "stripe";
import { getStripe, isStripeConfigured } from "@/lib/stripe";

// Serializable billing snapshot for the Settings page. All money is in the
// currency's minor unit (pence) as Stripe returns it; format at the edge.
export type BillingSubscription = {
  id: string;
  status: string;
  interval: "month" | "year" | null;
  amount: number | null;
  currency: string;
  currentPeriodEnd: number | null; // unix seconds
  cancelAtPeriodEnd: boolean;
};

export type BillingInvoice = {
  id: string;
  created: number; // unix seconds
  amountPaid: number; // pence
  currency: string;
  status: string | null;
  url: string | null;
  number: string | null;
};

export type BillingInfo = {
  configured: boolean;
  customerId: string | null;
  subscription: BillingSubscription | null;
  invoices: BillingInvoice[];
};

const EMPTY: BillingInfo = {
  configured: false,
  customerId: null,
  subscription: null,
  invoices: [],
};

async function findCustomerId(
  stripe: Stripe,
  email: string,
): Promise<string | null> {
  const res = await stripe.customers.list({ email, limit: 1 });
  return res.data[0]?.id ?? null;
}

// Stripe moved `current_period_end` onto subscription items in newer API
// versions; read whichever is present so we don't depend on the pinned version.
function periodEnd(sub: Stripe.Subscription): number | null {
  const subLevel = (sub as unknown as { current_period_end?: number })
    .current_period_end;
  if (typeof subLevel === "number") return subLevel;
  const item = sub.items.data[0] as unknown as {
    current_period_end?: number;
  };
  return typeof item?.current_period_end === "number"
    ? item.current_period_end
    : null;
}

// Everything the Settings page needs to render the Membership + Payment tabs,
// looked up by the signed-in user's email. Returns empty data (never throws)
// when Stripe isn't configured or the user has no customer record yet.
export async function getBillingInfo(email: string): Promise<BillingInfo> {
  if (!isStripeConfigured || !email) return EMPTY;
  try {
    const stripe = getStripe();
    const customerId = await findCustomerId(stripe, email);
    if (!customerId) return { ...EMPTY, configured: true };

    const [subs, invoices] = await Promise.all([
      stripe.subscriptions.list({
        customer: customerId,
        status: "all",
        limit: 3,
      }),
      stripe.invoices.list({ customer: customerId, limit: 12 }),
    ]);

    // Prefer an active/trialing sub; otherwise the most recent one.
    const active = subs.data.find((s) =>
      ["active", "trialing", "past_due"].includes(s.status),
    );
    const sub = active ?? subs.data[0] ?? null;

    let subscription: BillingSubscription | null = null;
    if (sub) {
      const price = sub.items.data[0]?.price;
      subscription = {
        id: sub.id,
        status: sub.status,
        interval: (price?.recurring?.interval as "month" | "year") ?? null,
        amount: price?.unit_amount ?? null,
        currency: (price?.currency ?? "gbp").toUpperCase(),
        currentPeriodEnd: periodEnd(sub),
        cancelAtPeriodEnd: sub.cancel_at_period_end,
      };
    }

    return {
      configured: true,
      customerId,
      subscription,
      invoices: invoices.data.map((inv) => ({
        id: inv.id ?? "",
        created: inv.created,
        amountPaid: inv.amount_paid,
        currency: inv.currency.toUpperCase(),
        status: inv.status,
        url: inv.hosted_invoice_url ?? null,
        number: inv.number ?? null,
      })),
    };
  } catch {
    return { ...EMPTY, configured: true };
  }
}
