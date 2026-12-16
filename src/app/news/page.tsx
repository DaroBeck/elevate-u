import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { isPreviewDeployment } from "@/lib/siteDiscovery";

export const metadata: Metadata = {
  title: "What’s new | ElevateU",
  description: "Student-facing updates to past papers, the Student Hub and ElevateU’s revision tools.",
};

const releases = [
  { date:"2026-12-16", label:"16 December 2026", title:"Take your past papers offline",
    body:"Download a paper pack with its available PDFs, or choose a whole sitting or year. Larger packs include a list of links for files that don’t fit or are hosted elsewhere. Turn on No spoilers if you want to hide answer files while you work.",
    href:"/gcse/biology/aqa/past-papers", link:"Try the Biology paper packs" },
  { date:"2026-12-16", label:"16 December 2026", title:"Know what you can do and what to revisit",
    body:"Open the Personal Learning Checklist from a subject page. Rate topics and skills as you revise, filter by confidence, or print a copy. Ratings stay on this browser, and the level of detail varies by course.",
    href:"/gcse/mathematics/aqa/learning-checklist", link:"See the AQA Maths checklist" },
  { date:"2026-12-16", label:"16 December 2026", title:"Plan a lighter revision week",
    body:"When time is tight, turn on Busy Week in Today for shorter suggestions. Weekly Review in Progress compares what you planned with what you completed.",
    href:"/hub", link:"Open Student Hub" },
  { date:"2026-12-15", label:"15 December 2026", title:"Past papers are easier to scan",
    body:"Past papers are now laid out by sitting and component. When a course has both AS and A Level papers, they appear in separate tables. The timing, scores and checkboxes are still beside each paper.",
    href:"/a-level/chemistry/edexcel/past-papers", link:"See the Edexcel Chemistry archive" },
  { date:"2026-12-14", label:"14 December 2026", title:"A quicker way back into revision",
    body:"Open the Student Hub to pick up recent work, use a short study timer or check your exam countdown. You can still enter your own school start times.",
    href:"/hub", link:"Open Student Hub" },
];

export default function NewsPage() {
  const preview = isPreviewDeployment();
  return <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-16">
    <header>
      <p className="flex items-center gap-2 text-sm font-semibold text-accent"><Sparkles size={17} aria-hidden="true" /> Updates for students</p>
      <h1 className="mt-2 text-4xl font-extrabold tracking-tight">What’s new</h1>
      <p className="mt-3 text-secondary">The changes that make a difference when you’re studying, in one place.</p>
    </header>
    {preview && <aside className="mt-6 rounded-xl border border-accent/30 bg-accent/10 p-4 text-sm">
      <strong>Preview build:</strong> You may see newer features here that haven’t reached the live site.
    </aside>}
    <ol className="mt-8 space-y-4" aria-label="Release notes">
      {releases.map(update=><li key={update.date + update.title}>
        <article className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-5 sm:p-6">
          <time dateTime={update.date} className="text-sm font-medium text-secondary">{update.label}</time>
          <h2 className="mt-1 text-xl font-bold">{update.title}</h2>
          <p className="mt-2 text-sm leading-relaxed text-secondary sm:text-base">{update.body}</p>
          <Link href={update.href} className="mt-2 inline-flex min-h-11 items-center gap-1.5 rounded text-sm font-semibold text-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-accent">
            {update.link} <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </article>
      </li>)}
    </ol>
    <p className="mt-7 text-sm text-secondary">Have a small change that would make studying easier? <Link href="/suggestions" className="font-semibold text-accent underline underline-offset-4">Send feedback</Link>.</p>
  </div>;
}
