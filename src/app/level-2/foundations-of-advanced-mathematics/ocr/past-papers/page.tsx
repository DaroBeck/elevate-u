import type { Metadata } from "next";
import { DocumentLink } from "@/components/shared/DocumentLink";
import { qualificationArchivePath } from "@/lib/qualificationArchive";
import { PastPapersView } from "@/components/pastpapers/PastPapersView";
import { OcrFsmqArchiveLinks } from "@/components/subjects/OcrFsmqArchiveLinks";
import { SubjectPageHeading } from "@/components/subjects/SubjectPageHeading";
import { ocrFoundations, ocrFoundationsArchive, ocrFoundationsSpecification, ocrFoundationsWithdrawal } from "@/lib/paperArchives/ocrFsmqRoutes";

export const metadata: Metadata = {
  title: "OCR Foundations of Advanced Mathematics (6989) archive | ElevateU",
  description: "The withdrawn Level 2 Foundations of Advanced Mathematics FSMQ: specification and verified past exam documents.",
};

export default async function FoundationsArchivePage({searchParams}:{searchParams:Promise<{focusPaper?:string|string[]}>}) {
  const {focusPaper}=await searchParams;
  const shared=typeof focusPaper==="string"&&focusPaper.length<=1300?focusPaper:null;
  return <div className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
    <SubjectPageHeading levelHref={qualificationArchivePath} levelLabel="Qualification Archive" courseHref={ocrFoundations}
      courseName="OCR · Intermediate FSMQ (6989)" title="Foundations of Advanced Mathematics (MEI)"
      description="Withdrawn qualification. The final assessment was June 2018; no resit was offered. This was not a tier or a specification of 6993 Additional Maths." />
    <OcrFsmqArchiveLinks onFoundations />
    <section aria-labelledby="foundations-spec" className="mb-6 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-4">
      <h2 id="foundations-spec" className="font-bold">Specification and assessment</h2>
      <p className="mt-1 text-sm text-secondary">6989/01 was one two-hour multiple-choice paper with 40 questions. It is separate from the 100-mark Advanced Additional Maths paper.</p>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 text-sm">
        <DocumentLink href={ocrFoundationsSpecification} className="inline-flex min-h-11 items-center font-semibold text-accent underline">OCR 6989 specification (PDF)</DocumentLink>
        <DocumentLink href={ocrFoundationsWithdrawal} className="inline-flex min-h-11 items-center font-semibold text-accent underline">OCR withdrawal notice</DocumentLink>
      </div>
    </section>
    <div id="paper-filters" tabIndex={-1} className="scroll-mt-24 focus:outline-none">
      <PastPapersView data={ocrFoundationsArchive} storageKey={ocrFoundations.slice(1)} pilot initialSharedPaper={shared}
        legacyContext={<p>Both date bands belong to the withdrawn 6989 qualification. The date split is for browsing the archive, not a change of specification.</p>} />
    </div>
  </div>;
}
