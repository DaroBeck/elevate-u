"use client";

import { useUser } from "@clerk/nextjs";
import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AccessBadge } from "@/components/subjects/AccessBadge";
import { membershipPrices, resourceAccessMetals, type ResourceAccess } from "@/lib/resourceAccess";
import { parseMembershipTier, type MembershipTier } from "@/lib/membership";

const plans = [
  {
    tier: "free",
    name: "Free",
    access: "account",
    border: "border-orange-400/35",
    summary: "Get familiar with a topic and start practising.",
    features: [
      { title: "Public resources", detail: "Past papers, mark schemes, specifications, grade boundaries, the past-paper Question Bank and samples of published revision notes. No account needed." },
      { title: "Subject Mastery", detail: "Short guided steps and quick checks to build confidence with the basics before studying in depth." },
      { title: "Your Study Hub", detail: "My Subjects, study planning, exam dates, timers, saved questions and retries. Core tools work without an account." },
    ],
  },
  {
    tier: "novice",
    name: "Novice",
    access: "novice",
    border: "border-slate-400/45",
    summary: "Revise in depth and put what you know into practice.",
    features: [
      { title: "Full revision notes and mind maps", detail: "Detailed explanations and visual summaries for supported courses, on the website." },
      { title: "Topic Practice", detail: "Original exam-style questions and explanations. Real past-paper questions stay free in the Question Bank." },
      { title: "ElevateU flashcards", detail: "Study on-site with planned spaced repetition, custom decks and extra practice for cards you struggle with." },
    ],
  },
  {
    tier: "master",
    name: "Master",
    access: "master",
    border: "border-amber-400/45",
    summary: "Take the full course and prepare under exam conditions.",
    features: [
      { title: "Full Course", detail: "Classroom-style recorded lessons, lesson slides, worksheets and worked examples." },
      { title: "Mock papers and full walkthroughs", detail: "Original timed mocks and step-by-step model answers that explain where marks are earned." },
      { title: "Downloads and flashcard export", detail: "Printable revision notes, Anki decks and import-ready flashcard files for Quizlet." },
    ],
  },
] as const satisfies readonly {
  tier: MembershipTier;
  name: string;
  access: Exclude<ResourceAccess, "public">;
  border: string;
  summary: string;
  features: readonly { title: string; detail: string }[];
}[];

// Only call the Clerk hook when the app actually has a provider.
export function MembershipTiers({ authEnabled }: { authEnabled: boolean }) {
  return authEnabled ? <AccountPlans /> : <MembershipPlanCards authEnabled={false} />;
}

function AccountPlans() {
  const { isLoaded, isSignedIn, user } = useUser();
  const currentTier = isLoaded && isSignedIn ? parseMembershipTier(user?.publicMetadata?.membership) : undefined;
  return <MembershipPlanCards authEnabled currentTier={currentTier} />;
}

export function MembershipPlanCards({ authEnabled, currentTier }: { authEnabled: boolean; currentTier?: MembershipTier }) {
  const [yearly, setYearly] = useState(false);
  return (
    <>
      <div role="group" aria-label="Price period" className="mx-auto flex w-fit gap-1 rounded-full border border-[var(--surface-border)] bg-[var(--surface)] p-1">
        <button type="button" aria-pressed={!yearly} onClick={() => setYearly(false)}
          className="min-h-11 rounded-full px-5 text-sm font-semibold text-secondary aria-pressed:bg-accent/15 aria-pressed:text-foreground">
          Monthly
        </button>
        <button type="button" aria-pressed={yearly} onClick={() => setYearly(true)}
          className="min-h-11 rounded-full px-5 text-sm font-semibold text-secondary aria-pressed:bg-accent/15 aria-pressed:text-foreground">
          Yearly
        </button>
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        {plans.map(plan => {
          const price = membershipPrices[plan.tier][yearly ? "yearly" : "monthly"];
          const paid = plan.tier !== "free";
          return (
            <section key={plan.tier} aria-labelledby={"plan-" + plan.tier}
              className={"flex min-w-0 flex-col rounded-3xl border bg-[var(--surface)] p-5 sm:p-6 " + plan.border}>
              <div><AccessBadge access={plan.access}
                label={resourceAccessMetals[plan.access] + " · " + (plan.tier === "free" ? "Free account" : plan.name)} /></div>
              <h2 id={"plan-" + plan.tier} className="mt-2 text-2xl font-bold">{plan.name}</h2>
              <p className="mt-1 min-h-12 text-sm text-secondary">{plan.summary}</p>
              <p aria-live="polite" className="mt-2">
                <span className="text-3xl font-extrabold tabular-nums">£{price}</span>
                {paid && <span className="ml-1 text-sm text-secondary">/ {yearly ? "year" : "month"}</span>}
              </p>
              <p className="mt-2 text-xs font-semibold text-secondary">
                {plan.tier === "free" ? "No subscription required" : plan.tier === "novice" ? "Everything in Free, plus:" : "Everything in Novice, plus:"}
              </p>
              <ul className="mt-4 flex-1 space-y-4 border-t border-[var(--surface-border)] pt-4">
                {plan.features.map(feature => (
                  <li key={feature.title} className="flex items-start gap-2 text-sm">
                    <Check className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden="true" />
                    <span><strong className="block">{feature.title}</strong><span className="mt-0.5 block leading-relaxed text-secondary">{feature.detail}</span></span>
                  </li>
                ))}
              </ul>
              {currentTier === plan.tier ? <p className="mt-6 text-center text-sm font-semibold text-accent">Your current plan</p>
                : paid ? <p className="mt-6 rounded-xl border border-[var(--surface-border)] px-4 py-3 text-center text-sm font-semibold text-secondary">Planned tier · not on sale</p>
                : <Link href={authEnabled && !currentTier ? "/sign-up" : "/hub"}
                    className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-accent/15 px-3 text-sm font-semibold text-foreground hover:bg-accent/25">
                    {authEnabled && !currentTier ? "Create a free account" : "Explore the Student Hub"}<ArrowRight className="size-4" aria-hidden="true" />
                  </Link>}
            </section>
          );
        })}
      </div>
    </>
  );
}
