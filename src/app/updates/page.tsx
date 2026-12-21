import type { Metadata } from "next";
import { Sparkles } from "lucide-react";
import { UpdatesBoard } from "@/components/updates/UpdatesBoard";

import { updatesPublic } from "@/lib/updatesLaunch";
import { publishedSiteUpdates } from "@/lib/siteUpdates.server";

export function generateMetadata(): Metadata {
  if (!updatesPublic()) return {
    title: "Updates | ElevateU",
    description: "Updates will appear here after ElevateU officially launches.",
    robots: { index: false, follow: true },
  };
  return {
  title: "Updates | ElevateU",
  description: "Every change to ElevateU: new past papers and resources, new features, improvements and bug fixes. Suggest an idea or report a bug.",
  };
}

export default function UpdatesPage() {
  const launched = updatesPublic();
  return <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
    <header className="max-w-2xl">
      <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-brain"><Sparkles className="size-4" aria-hidden="true" />Updates board</p>
      <h1 className="brand-underline mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">What’s new on ElevateU</h1>
      <p className="mt-4 leading-relaxed text-secondary">{launched ? "New resources, new features, improvements and fixes, as they happen. Found something broken or have an idea? Tell us on the right." : "Updates will appear here after ElevateU officially launches. You can still suggest an idea or report a bug."}</p>
    </header>
    <div className="mt-8"><UpdatesBoard updates={publishedSiteUpdates()} launched={launched} /></div>
  </div>;
}
