"use client";

import { ArrowRight, CalendarRange, Check, Clock, GraduationCap } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AccessBadge } from "@/components/subjects/AccessBadge";
import { examSeasonPass, goldTrial, membershipPrices, resourceAccessLabels, type ResourceAccess } from "@/lib/resourceAccess";
import type { MembershipTier } from "@/lib/membership";

type PlanKey = "guest" | MembershipTier;

const plans = [
  {
    tier: "guest",
    name: "Free",
    access: "public",
    principle: "Find and practise",
    border: "border-accent/30",
    summary: "Everything you need to find papers and start practising.",
    features: [
      { title: "Every past paper", detail: "Question papers, mark schemes and examiner reports, with Sit it under timed conditions and listening audio for languages." },
      { title: "Specifications and exam info", detail: "Specifications, grade boundaries, exam dates, the topic frequency heatmap, formula sheets and the command-word guide." },
      { title: "Topic checklist and course overview", detail: "See every topic in the course, rate yourself red, amber or green, and print the overview." },
      { title: "Question Bank taster", detail: "Try real past-paper questions sorted by topic before you create an account." },
    ],
  },
  {
    tier: "free",
    name: "Bronze",
    access: "account",
    principle: "Save and track",
    border: "border-orange-400/35",
    summary: "Keep everything you do and see how you’re improving.",
    features: [
      { title: "Full Question Bank", detail: "Every past-paper question, with saved questions, retries and a mistake bank." },
      { title: "Progress on every device", detail: "Checklist ratings, paper scores and your Student Hub kept on your account and synced." },
      { title: "Score history and grade predictor", detail: "Log past-paper marks and see which grade you’re heading for." },
      { title: "Student Hub", detail: "My Subjects, exam countdowns, Daily Challenge, streaks, your garden and basic blurting." },
      { title: "Share your progress with a parent or tutor", detail: "A read-only link showing your streak, this week’s study and how each subject is going." },
      { title: "Subject Mastery", detail: "Short guided steps and quick checks to build confidence with the basics." },
    ],
  },
  {
    tier: "novice",
    name: "Silver",
    access: "novice",
    principle: "Learn the content",
    border: "border-slate-400/45",
    summary: "Learn each topic properly and practise exactly what you need.",
    features: [
      { title: "Full revision notes and mind maps", detail: "Detailed explanations and visual summaries for supported courses, on the website." },
      { title: "ElevateU flashcards", detail: "Spaced repetition, custom decks and extra practice for the cards you struggle with." },
      { title: "Topic Practice", detail: "Original exam-style questions in mixed, targeted and difficulty-graded sets." },
      { title: "Weak-topic loop", detail: "Marks you lose in past papers feed straight into your checklist and practice." },
      { title: "Examiner tips and common mistakes", detail: "Where students drop marks on each topic, and how to avoid it." },
      { title: "Planner, goals and deeper heatmaps", detail: "A personal study timetable, weekly goals and stats, and heatmap filters with most-likely-topic lists." },
    ],
  },
  {
    tier: "master",
    name: "Gold",
    access: "master",
    principle: "Guided to a grade",
    border: "border-amber-400/45",
    summary: "A full course and a plan that takes you to the grade you want.",
    features: [
      { title: "Full Course", detail: "Classroom-style recorded lessons, lesson slides, worksheets and worked examples." },
      { title: "Realistic mock papers and mock exam weeks", detail: "Timed mocks with full walkthroughs, and a whole mock week ending in a results report." },
      { title: "Revision plan built around your exams", detail: "Made from your exam dates and weak topics, and rebalanced as you go." },
      { title: "Grade predictor topic breakdown", detail: "See which topics are costing you marks and what to do next to gain them." },
      { title: "Smart blurting and long-answer feedback", detail: "What you write is checked against the specification points, with missed points listed and turned into flashcards." },
      { title: "Downloads and exports", detail: "Printable revision notes, Anki decks and import-ready flashcard files for Quizlet." },
      { title: "Priority answers", detail: "Your questions and resource requests answered first." },
    ],
  },
] as const satisfies readonly {
  tier: PlanKey;
  name: string;
  access: ResourceAccess;
  principle: string;
  border: string;
  summary: string;
  features: readonly { title: string; detail: string }[];
}[];

// Set when memberships are on sale (MembershipCheckout); without it the paid
// plans show as planned and nothing can be bought.
export type CheckoutControls = {
  signedIn: boolean;
  trialUsed: boolean;
  seasonPass: boolean;
  pending: boolean;
  message?: string;
  start: (plan: "novice" | "master" | "season-pass", yearly: boolean) => void;
  manage: () => void;
};

const buyClass = "mt-6 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-accent px-3 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60";
const softClass = "mt-6 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[var(--surface-border)] px-3 text-sm font-semibold text-foreground hover:bg-accent/10 disabled:opacity-60";

export function MembershipPlanCards({ authEnabled, currentTier, checkout }: { authEnabled: boolean; currentTier?: MembershipTier; checkout?: CheckoutControls }) {
  const [yearly, setYearly] = useState(false);
  const paidNow = currentTier === "novice" || currentTier === "master";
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
      {yearly && <p className="mt-3 text-center text-sm font-semibold text-accent">Pay yearly and get 2 months free</p>}
      {checkout?.message && <p role="status" className="mx-auto mt-4 max-w-xl rounded-xl border border-accent/30 bg-accent/10 px-4 py-3 text-center text-sm">{checkout.message}</p>}
      <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {plans.map(plan => {
          const price = plan.tier === "guest" ? 0 : membershipPrices[plan.tier][yearly ? "yearly" : "monthly"];
          const paid = plan.tier === "novice" || plan.tier === "master";
          return (
            <section key={plan.tier} aria-labelledby={"plan-" + plan.tier}
              className={"flex min-w-0 flex-col rounded-3xl border bg-[var(--surface)] p-5 sm:p-6 " + plan.border}>
              <div><AccessBadge access={plan.access}
                label={plan.access === "public" ? "Free · no account" : resourceAccessLabels[plan.access]} /></div>
              <p className="mt-3 text-xs font-bold uppercase tracking-widest text-brain">{plan.principle}</p>
              <h2 id={"plan-" + plan.tier} className="mt-1 text-2xl font-bold">{plan.name}</h2>
              <p className="mt-1 min-h-12 text-sm text-secondary">{plan.summary}</p>
              <p aria-live="polite" className="mt-2">
                <span className="text-3xl font-extrabold tabular-nums">£{price}</span>
                {paid && <span className="ml-1 text-sm text-secondary">/ {yearly ? "year" : "month"}</span>}
              </p>
              <p className="mt-2 text-xs font-semibold text-secondary">
                {plan.tier === "guest" ? "No account needed." : plan.tier === "free" ? "Everything in Free, plus:" : plan.tier === "novice" ? "Everything in Bronze, plus:" : "Everything in Silver, plus:"}
              </p>
              <ul className="mt-4 flex-1 space-y-4 border-t border-[var(--surface-border)] pt-4">
                {plan.features.map(feature => (
                  <li key={feature.title} className="flex items-start gap-2 text-sm">
                    <Check className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden="true" />
                    <span><strong className="block">{feature.title}</strong><span className="mt-0.5 block leading-relaxed text-secondary">{feature.detail}</span></span>
                  </li>
                ))}
              </ul>
              {currentTier === plan.tier ? <div className="mt-6 text-center">
                  <p className="text-sm font-semibold text-accent">Your current plan{plan.tier === "master" && checkout?.seasonPass ? " · Exam Season Pass" : ""}</p>
                  {checkout && paid && !checkout.seasonPass && <button type="button" className={softClass} disabled={checkout.pending} onClick={checkout.manage}>Manage plan</button>}
                </div>
                : paid && checkout ? (!checkout.signedIn
                  ? <Link href="/sign-up" className={buyClass}>Create a free account to start</Link>
                  : paidNow ? <button type="button" className={softClass} disabled={checkout.pending} onClick={checkout.manage}>Change plan</button>
                  : <button type="button" className={buyClass} disabled={checkout.pending} onClick={() => checkout.start(plan.tier as "novice" | "master", yearly)}>
                      {plan.tier === "master" && !checkout.trialUsed ? `Start ${goldTrial.days}-day free trial` : `Choose ${plan.name}`}
                    </button>)
                : paid ? <p className="mt-6 rounded-xl border border-[var(--surface-border)] px-4 py-3 text-center text-sm font-semibold text-secondary">Planned tier · not on sale</p>
                : plan.tier === "guest" ? <Link href="/"
                    className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[var(--surface-border)] px-3 text-sm font-semibold text-foreground hover:bg-accent/10">
                    Pick a subject<ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                : <Link href={authEnabled && !currentTier ? "/sign-up" : "/hub"}
                    className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-accent/15 px-3 text-sm font-semibold text-foreground hover:bg-accent/25">
                    {authEnabled && !currentTier ? "Create a free account" : "Explore the Student Hub"}<ArrowRight className="size-4" aria-hidden="true" />
                  </Link>}
            </section>
          );
        })}
      </div>
      <MembershipExtras checkout={checkout} />
    </>
  );
}

function MembershipExtras({ checkout }: { checkout?: CheckoutControls }) {
  return (
    <div className="mt-6 grid gap-4 lg:grid-cols-3">
      <section aria-labelledby="exam-season-pass" className="rounded-3xl border border-amber-400/45 bg-[var(--surface)] p-5 sm:p-6">
        <h2 id="exam-season-pass" className="flex items-center gap-2 text-lg font-bold"><CalendarRange className="size-5 text-[var(--tier-gold)]" aria-hidden="true" />Exam Season Pass</h2>
        <p className="mt-2"><span className="text-3xl font-extrabold tabular-nums">£{examSeasonPass.price}</span><span className="ml-1 text-sm text-secondary">one-off</span></p>
        <p className="mt-2 text-sm leading-relaxed text-secondary">Everything in Gold from {examSeasonPass.from} to the end of {examSeasonPass.to}, for the final push before summer exams. No subscription and nothing to cancel.</p>
        {!checkout ? <p className="mt-4 text-xs font-semibold text-secondary">Planned · not on sale yet</p>
          : checkout.seasonPass ? <p className="mt-4 text-sm font-semibold text-accent">You have this season’s pass</p>
          : !checkout.signedIn ? <Link href="/sign-up" className={buyClass}>Create a free account to buy</Link>
          : <><button type="button" className={buyClass} disabled={checkout.pending} onClick={() => checkout.start("season-pass", false)}>Buy the pass</button>
            <p className="mt-2 text-xs text-secondary">On sale from 1 March to 15 June.</p></>}
      </section>
      <section aria-labelledby="gold-trial" className="rounded-3xl border border-amber-400/45 bg-[var(--surface)] p-5 sm:p-6">
        <h2 id="gold-trial" className="flex items-center gap-2 text-lg font-bold"><Clock className="size-5 text-[var(--tier-gold)]" aria-hidden="true" />Free {goldTrial.days}-day Gold trial</h2>
        <p className="mt-2 text-sm leading-relaxed text-secondary">Try the full course, mock papers, your revision plan and smart blurting for {goldTrial.days} days, free.</p>
        <ul className="mt-3 space-y-1.5 text-sm text-secondary">
          <li className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden="true" />Use everything in Gold online.</li>
          <li className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden="true" />Downloads and exports unlock once your plan starts.</li>
          <li className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden="true" />One trial per account.</li>
        </ul>
        <p className="mt-4 text-xs font-semibold text-secondary">{checkout ? (checkout.trialUsed ? "You’ve already used your free trial." : "Start it from the Gold plan above. Cancel before day 7 and you won’t be charged.") : "Planned · not available yet"}</p>
      </section>
      <section aria-labelledby="schools" className="rounded-3xl border border-[var(--surface-border)] bg-[var(--surface)] p-5 sm:p-6">
        <h2 id="schools" className="flex items-center gap-2 text-lg font-bold"><GraduationCap className="size-5 text-cap" aria-hidden="true" />Students and schools</h2>
        <p className="mt-2 text-sm leading-relaxed text-secondary">A student discount and school licences for whole year groups are on the way.</p>
        <p className="mt-4 text-xs font-semibold text-secondary">Coming later</p>
      </section>
    </div>
  );
}
