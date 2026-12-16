import type { Metadata } from "next";
import { Layers3, Play } from "lucide-react";
import { MembershipTiers } from "@/components/memberships/MembershipTiers";
import { isClerkConfigured } from "@/lib/clerk";

export const metadata: Metadata = {
  title: "Memberships | ElevateU",
  description: "Compare ElevateU’s Free, Novice and Master plans, from free past papers to full recorded courses.",
};

export default function MembershipsPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <header className="mx-auto max-w-2xl text-center">
        <p className="text-xs font-bold uppercase tracking-widest text-accent">ElevateU memberships</p>
        <h1 className="brand-underline mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Find your level of support</h1>
        <p className="mt-4 leading-relaxed text-secondary">
          Past papers and the Question Bank stay free. The coloured locks on subject pages tell you which account or plan a feature is intended for.
        </p>
        <p className="mt-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] px-4 py-3 text-sm text-secondary">
          Novice and Master are planned tiers. Resources roll out by subject and exam board, and a lock does not mean the resource is ready yet.
        </p>
      </header>

      <div className="mt-8"><MembershipTiers authEnabled={isClerkConfigured} /></div>

      <section aria-labelledby="ways-to-learn" className="mt-10">
        <h2 id="ways-to-learn" className="text-xl font-bold">Subject Mastery or Full Course?</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <article className="rounded-2xl border border-[var(--surface-border)] p-5">
            <h3 className="flex items-center gap-2 font-bold"><Layers3 className="size-5 text-accent" aria-hidden="true" />Subject Mastery · Free account</h3>
            <p className="mt-2 text-sm leading-relaxed text-secondary">Start here when the topic feels unfamiliar. Build up the essentials a step at a time, check your understanding as you go, then move on to detailed notes and exam practice.</p>
          </article>
          <article className="rounded-2xl border border-[var(--surface-border)] p-5">
            <h3 className="flex items-center gap-2 font-bold"><Play className="size-5 text-accent" aria-hidden="true" />Full Course · Master</h3>
            <p className="mt-2 text-sm leading-relaxed text-secondary">Learn it as you would in a lesson. Follow recorded teaching and worked examples, use the lesson slides, and do the accompanying worksheets.</p>
          </article>
        </div>
      </section>
    </div>
  );
}
