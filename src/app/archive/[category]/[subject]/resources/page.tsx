import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, BookOpen, FileText } from "lucide-react";
import { LegacyArchiveSources } from "@/components/pastpapers/LegacyArchiveSources";
import { DocumentLink } from "@/components/shared/DocumentLink";
import {
  archiveCategoryPath, getArchiveResourceEntry, isArchiveQuestionPaper, isExamMaterial,
} from "@/lib/withdrawnQualificationResources";
import { publicSiteOrigin } from "@/lib/siteDiscovery";
import { archivedQualificationSuccessor } from "@/lib/withdrawnQualificationSuccessors";
import type { ArchiveResource } from "@/lib/withdrawnQualificationCatalogue";

type Props = { params: Promise<{ category: string; subject: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category, subject } = await params;
  const entry = getArchiveResourceEntry(category, subject);
  if (!entry) return {};
  const { group, record, code, path, resources } = entry;
  return {
    title: `${record.title}${code ? " (" + code + ")" : ""} Resources · ${group.title} | ElevateU`,
    description: `Archived ${group.title} resources for ${record.title}: historical exam materials and official records.`,
    alternates: { canonical: new URL(path, publicSiteOrigin).href },
    ...(!resources.length ? { robots: {index:false,follow:true} } : {}),
  };
}

function ResourceList({ resources }: { resources: readonly ArchiveResource[] }) {
  return <ul className="grid gap-2 sm:grid-cols-2">
    {resources.map(({href,label,attribution}) => <li key={href} className="min-w-0">
      <DocumentLink href={href} className={`flex min-h-11 items-center gap-2 rounded-lg border border-[var(--surface-border)] px-3 py-2 text-sm font-semibold text-accent underline hover:bg-accent/10 ${attribution ? "" : "h-full"}`}>
        <FileText className="size-4 shrink-0" aria-hidden="true"/><span className="break-words">{label}</span>
      </DocumentLink>
      {attribution && <p className="mt-1.5 px-3 text-xs text-secondary">
        {attribution.notice} <DocumentLink href={attribution.source} className="underline">Original PDF</DocumentLink>{" · "}
        <a href={attribution.licence} className="underline">{attribution.licenceLabel ?? "Open Government Licence"}</a>
      </p>}
    </li>)}
  </ul>;
}

export default async function ArchivedSubjectResourcesPage({ params }: Props) {
  const { category, subject } = await params;
  const entry = getArchiveResourceEntry(category, subject);
  if (!entry) notFound();
  const { group, record, code, resources, hasRetiredApAssets, discovery } = entry;
  const successor = archivedQualificationSuccessor(category, subject);
  const papers = resources.filter(isExamMaterial);
  const hasQuestionPapers = resources.some(isArchiveQuestionPaper);
  const official = resources.filter(resource=>!isExamMaterial(resource));
  const sources = [
    ...(record.source ? [{label:"Official record for this entry",href:record.source}] : []),
    ...group.sources,
  ].filter((source, i, all) => all.findIndex(other => other.href === source.href) === i);
  return <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
    <nav aria-label="Qualification Archive breadcrumb" className="mb-5 flex flex-wrap gap-x-4 text-sm">
      <Link href="/archive" className="inline-flex min-h-11 items-center gap-2 font-semibold text-accent underline">
        <ArrowLeft className="size-4" aria-hidden="true"/> Qualification Archive
      </Link>
      <Link href={archiveCategoryPath(group.id)} className="inline-flex min-h-11 items-center text-accent underline">{group.title}</Link>
    </nav>
    <header className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-5 sm:p-7">
      <p className="text-sm font-semibold text-secondary">{group.classification === "superseded-specification" ? "Legacy specification" : group.classification === "closed-to-new-enrolments" ? "Closed to new enrolments" : "Withdrawn"} · {group.scope}{code ? ` · ${code}` : ""}</p>
      <h1 className="brand-underline mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Resources</h1>
      <p className="mt-3 text-xl font-semibold">{record.title}</p>
      {(record.date || record.detail) && <p className="mt-2 max-w-2xl text-sm text-secondary">{[record.date, record.detail].filter(Boolean).join(" · ")}</p>}
    </header>
    {successor && <section aria-labelledby="archive-successor" className="mt-6 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-5">
      <h2 id="archive-successor" className="flex items-center gap-2 text-lg font-bold">
        <ArrowRight className="size-5 shrink-0 text-accent" aria-hidden="true"/>
        {successor.kind === "replacement" ? "What replaced this?" : successor.kind === "alternative" ? "Suggested alternatives" : "Current qualification pathway"}
      </h2>
      <p className="mt-2 max-w-2xl text-sm text-secondary">{successor.detail}</p>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {successor.options.map(option => <li key={option.href}>
          <DocumentLink href={option.href} className="flex min-h-11 items-center gap-2 rounded-lg border border-[var(--surface-border)] px-3 py-2 text-sm font-semibold text-accent underline hover:bg-accent/10">
            {option.label}
          </DocumentLink>
        </li>)}
      </ul>
      <DocumentLink href={successor.source.href} className="mt-1 inline-flex min-h-11 items-center text-xs text-secondary underline">
        Source: {successor.source.label}
      </DocumentLink>
    </section>}
    <section aria-labelledby="archive-papers" className="mt-6 rounded-2xl border border-[var(--surface-border)] p-5">
      <h2 id="archive-papers" className="mb-3 flex items-center gap-2 text-lg font-bold"><FileText className="size-5 text-accent" aria-hidden="true"/>Past papers</h2>
      {hasRetiredApAssets && <p className="mb-3 text-sm text-secondary">Some original College Board PDFs are no longer available at their published addresses. Those links are not listed as past papers.</p>}
      {!hasQuestionPapers && <p className="mb-3 text-sm text-secondary">No public question papers have been verified for this entry yet.</p>}
      {papers.length > 0 && <ResourceList resources={papers}/>}
    </section>
    <section aria-labelledby="archive-official" className="mt-4 rounded-2xl border border-[var(--surface-border)] p-5">
      <h2 id="archive-official" className="mb-3 flex items-center gap-2 text-lg font-bold"><BookOpen className="size-5 text-accent" aria-hidden="true"/>Specification and official resources</h2>
      {official.length ? <ResourceList resources={official}/> : <p className="text-sm text-secondary">No public specification or subject-specific documents have been verified for this entry yet.</p>}
      {!!sources.length && <>
        <h3 className="mb-2 mt-5 text-sm font-bold">Official records and source archives</h3>
        <ResourceList resources={sources}/>
      </>}
    </section>
    <LegacyArchiveSources sources={discovery}/>
  </div>;
}
