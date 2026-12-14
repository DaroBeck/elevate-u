import { Gift } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { MembershipTiers } from "@/components/memberships/MembershipTiers";
import { isClerkConfigured } from "@/lib/clerk";

export const metadata: Metadata = {
  title: "Memberships | ElevateU",
};

// Placeholder invite until the real ElevateU Discord server is set up.
const DISCORD_INVITE_URL = "https://discord.gg/elevateu";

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

      <div className="mx-auto mt-16 flex max-w-xl flex-col items-center rounded-3xl border border-white/10 bg-white/5 px-6 py-10 text-center">
        <Gift className="size-8 text-accent" aria-hidden="true" />
        <h2 className="mt-4 text-xl font-bold text-foreground">
          Win a Free Membership?
        </h2>
        <p className="mt-2 max-w-sm text-sm text-secondary">
          Join our Discord server using the link below to participate in our
          monthly giveaways.
        </p>
        <a
          href={DISCORD_INVITE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 inline-flex min-h-11 items-center justify-center rounded-full bg-accent px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent/90"
        >
          Join our Discord →
        </a>
      </div>
    </div>
  );
}
