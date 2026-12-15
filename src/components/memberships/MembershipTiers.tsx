"use client";

import { useUser } from "@clerk/nextjs";
import { Check, Crown, Sparkles } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { createCheckoutSession } from "@/app/memberships/actions";
import { parseMembershipTier, TIER_RANK, type MembershipTier } from "@/lib/membership";

type Tier = {
  slug: "free" | "novice" | "master";
  name: string;
  icon: LucideIcon;
  monthlyPrice: number;
  yearlyPrice: number;
  perks: string[];
  highlight?: boolean;
};

const tiers: Tier[] = [
  {
    slug: "free",
    name: "Free",
    icon: Sparkles,
    monthlyPrice: 0,
    yearlyPrice: 0,
    perks: [
      "A single topic's notes (non-downloadable) across 3 different subjects",
      "IP-limited after your free allowance, to keep the free tier fair for everyone",
      "Past papers",
      "Question bank: every past paper question by topic, with mark schemes",
      "Student Hub: progress, weakest topics and retries",
      "Subject Mastery",
    ],
  },
  {
    slug: "novice",
    name: "Novice",
    icon: Check,
    monthlyPrice: 6,
    yearlyPrice: 60,
    highlight: true,
    perks: [
      "Subject Mastery",
      "All revision notes (non-downloadable)",
      "Flashcards (on website)",
      "Topical questions",
      "Past papers and the question bank",
      "Mindmaps",
      "Solved papers and model answers",
    ],
  },
  {
    slug: "master",
    name: "Master",
    icon: Crown,
    monthlyPrice: 10,
    yearlyPrice: 100,
    perks: [
      "Subject Mastery",
      "All revision notes (downloadable)",
      "Flashcards (on website or Anki download)",
      "Topical questions",
      "Past papers and the question bank",
      "Mindmaps",
      "Solved papers and model answers",
    ],
  },
];

// Auth state comes from the server (authEnabled) so we only touch Clerk's
// useUser hook when a ClerkProvider is actually mounted.
export function MembershipTiers({ authEnabled }: { authEnabled: boolean }) {
  return authEnabled ? (
    <AuthedMembershipTiers />
  ) : (
    <MembershipTiersUI signedIn={false} currentTier="free" />
  );
}

function AuthedMembershipTiers() {
  const { isLoaded, isSignedIn, user } = useUser();
  return (
    <MembershipTiersUI
      signedIn={isLoaded && Boolean(isSignedIn)}
      currentTier={parseMembershipTier(user?.publicMetadata?.membership)}
    />
  );
}

function MembershipTiersUI({
  signedIn,
  currentTier,
}: {
  signedIn: boolean;
  currentTier: MembershipTier;
}) {
  const [yearly, setYearly] = useState(false);
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [notice, setNotice] = useState("");
  const [pickPrompt, setPickPrompt] = useState(false);

  const checkoutStatus = params.get("checkout");

  function startCheckout(slug: "novice" | "master") {
    setNotice("");
    startTransition(async () => {
      const res = await createCheckoutSession({ tier: slug, yearly });
      if (res.ok && res.url) window.location.href = res.url;
      else setNotice(res.message ?? "Couldn't start checkout.");
    });
  }

  return (
    <div>
      {checkoutStatus === "success" && (
        <p className="mb-6 rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-center text-sm text-foreground">
          Payment received — your membership will activate in a moment. Refresh
          if it doesn&apos;t appear.
        </p>
      )}
      {checkoutStatus === "canceled" && (
        <p className="mb-6 rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-center text-sm text-secondary">
          Checkout canceled — no charge was made.
        </p>
      )}
      {notice && (
        <p className="mb-6 rounded-xl border border-gold/30 bg-gold/5 px-4 py-3 text-center text-sm text-secondary">
          {notice}
        </p>
      )}
      {pickPrompt && (
        <p className="mb-6 rounded-xl border border-accent/30 bg-accent/10 px-4 py-3 text-center text-sm text-secondary">
          You&apos;re on the Free plan. Choose{" "}
          <span className="font-semibold text-foreground">Novice</span> or{" "}
          <span className="font-semibold text-foreground">Master</span> below to
          unlock everything.
        </p>
      )}
      <div className="flex items-center justify-center gap-3">
        <span
          className={`text-sm font-semibold ${!yearly ? "text-foreground" : "text-secondary"}`}
        >
          Monthly
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={yearly}
          aria-label="Toggle yearly pricing"
          onClick={() => setYearly((v) => !v)}
          className="relative h-7 w-12 shrink-0 rounded-full bg-white/10 transition-colors"
        >
          <span
            className={`absolute left-0 top-1 size-5 rounded-full bg-accent transition-transform ${
              yearly ? "translate-x-6" : "translate-x-1"
            }`}
          />
        </button>
        <span
          className={`text-sm font-semibold ${yearly ? "text-foreground" : "text-secondary"}`}
        >
          Yearly
        </span>
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-3">
        {tiers.map((tier) => {
          const { slug, name, icon: Icon, perks, highlight } = tier;
          const price = yearly ? tier.yearlyPrice : tier.monthlyPrice;
          const isCurrent = signedIn && currentTier === slug;
          const btnClass = `mt-8 inline-flex min-h-11 items-center justify-center rounded-full px-6 py-3 text-sm font-semibold transition-colors disabled:opacity-60 ${
            highlight
              ? "bg-accent text-white hover:bg-accent/90"
              : "border border-white/30 text-foreground hover:bg-white/10"
          }`;
          return (
            <div
              key={slug}
              className={`flex flex-col rounded-3xl border p-6 ${
                highlight ? "border-accent/60 bg-primary-light" : "border-white/10 bg-white/5"
              }`}
            >
              <Icon className="size-8 text-accent" aria-hidden="true" />
              <h3 className="mt-4 text-xl font-bold text-foreground">{name}</h3>

              <p className="mt-2">
                <span className="text-3xl font-bold text-foreground">
                  {price === 0 ? "£0" : `£${price}`}
                </span>
                <span className="text-sm text-secondary">
                  {price === 0 ? "" : yearly ? " / year" : " / month"}
                </span>
              </p>

              <ul className="mt-6 flex flex-1 flex-col gap-3">
                {perks.map((perk) => (
                  <li key={perk} className="flex items-start gap-2 text-sm text-secondary">
                    <Check className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden="true" />
                    <span>{perk}</span>
                  </li>
                ))}
              </ul>

              {isCurrent ? (
                <span className="mt-8 inline-flex min-h-11 items-center justify-center rounded-full border border-accent/40 px-6 py-3 text-sm font-semibold text-accent">
                  Your current plan
                </span>
              ) : slug === "free" ? (
                signedIn ? (
                  <button type="button" onClick={() => setPickPrompt(true)} className={btnClass}>
                    Choose a plan
                  </button>
                ) : (
                  <Link href="/sign-up" className={btnClass}>
                    Sign up free
                  </Link>
                )
              ) : signedIn ? (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => startCheckout(slug)}
                  className={btnClass}
                >
                  {pending
                    ? "Redirecting…"
                    : TIER_RANK[currentTier] > TIER_RANK[slug]
                      ? `Switch to ${name}`
                      : `Upgrade to ${name}`}
                </button>
              ) : (
                <Link
                  href={`/sign-up?redirect_url=${encodeURIComponent("/memberships")}`}
                  className={btnClass}
                >
                  Continue with {name}
                </Link>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
