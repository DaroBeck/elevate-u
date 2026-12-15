import type { Metadata } from "next";
import { Suspense } from "react";
import { MembershipTiers } from "@/components/memberships/MembershipTiers";
import { isClerkConfigured } from "@/lib/clerk";

export const metadata: Metadata = {
  title: "Memberships | ElevateU",
};

export default function MembershipsPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:py-20">
      <div className="text-center">
        <h1 className="brand-underline text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Choose your membership
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-sm text-secondary sm:text-base">
          Start for free, or unlock more revision tools as you go. You can
          switch or cancel anytime.
        </p>
      </div>

      <div className="mt-10">
        <Suspense fallback={null}>
          <MembershipTiers authEnabled={isClerkConfigured} />
        </Suspense>
      </div>
    </div>
  );
}
