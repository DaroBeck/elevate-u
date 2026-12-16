"use client";

import { useUser } from "@clerk/nextjs";
import { useEffect, useState, useTransition } from "react";
import { createCheckoutSession, type CheckoutPlan } from "@/app/memberships/actions";
import { createBillingPortalSession } from "@/app/settings/actions";
import { hasUsedGoldTrial, membershipFromMetadata } from "@/lib/membership";
import { MembershipPlanCards } from "./MembershipTiers";

// Only call the Clerk hook when the app actually has a provider.
export function MembershipTiers({ authEnabled, onSale }: { authEnabled: boolean; onSale: boolean }) {
  return authEnabled ? <AccountPlans onSale={onSale} /> : <MembershipPlanCards authEnabled={false} />;
}

function AccountPlans({ onSale }: { onSale: boolean }) {
  const { isLoaded, isSignedIn, user } = useUser();
  const status = isLoaded && isSignedIn ? membershipFromMetadata(user?.publicMetadata) : undefined;
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string>();

  useEffect(() => {
    const result = new URLSearchParams(window.location.search).get("checkout");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read Stripe's return flag once after hydration
    if (result === "success") setMessage("Thank you! Your plan will be ready in a moment. Refresh if it hasn’t changed yet.");
    else if (result === "canceled") setMessage("Checkout was cancelled. Nothing was charged.");
    if (result === "success") void user?.reload();
  }, [user]);

  function go(action: () => Promise<{ ok: boolean; url?: string; message?: string }>) {
    setMessage(undefined);
    startTransition(async () => {
      const res = await action();
      if (res.ok && res.url) window.location.href = res.url;
      else setMessage(res.message ?? "Something went wrong. Please try again.");
    });
  }

  return <MembershipPlanCards authEnabled currentTier={status?.tier} checkout={onSale ? {
    signedIn: Boolean(isLoaded && isSignedIn),
    trialUsed: hasUsedGoldTrial(user?.publicMetadata),
    seasonPass: Boolean(status?.seasonPass),
    pending,
    message,
    start: (plan: CheckoutPlan, yearly: boolean) => go(() => createCheckoutSession({ plan, yearly })),
    manage: () => go(createBillingPortalSession),
  } : undefined} />;
}
