import { Lightbulb } from "lucide-react";
import type { Metadata } from "next";
import { SuggestionModal } from "@/components/suggestions/SuggestionModal";
import { QualificationSuggestion } from "@/components/suggestions/QualificationSuggestion";

import { isDatabaseConfigured } from "@/lib/prisma";

export const metadata: Metadata = { title: "Suggestions | ElevateU" };

export default function SuggestionsPage() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-16 sm:py-20 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-accent/10">
        <Lightbulb className="size-6 text-accent" aria-hidden="true" />
      </span>
      <h1 className="brand-underline mt-6 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
        Got an idea for ElevateU?
      </h1>
      <p className="mt-3 text-sm text-secondary sm:text-base">
        Missing a subject, a feature you wish existed, or just some
        feedback? Tell us what would help.
      </p>
      <div className="mt-8">
        <SuggestionModal />
      </div>
      <QualificationSuggestion acceptingSubmissions={isDatabaseConfigured} />
    </div>
  );
}
