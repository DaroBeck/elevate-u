import { ArrowUpRight, Download } from "lucide-react";
import { DocumentLink } from "@/components/shared/DocumentLink";
import { getMeiLegacyPacks } from "@/lib/paperArchives/meiLegacyPacks";

export function LegacyMeiPacks({ archive, qualification }: { archive: string; qualification?: "as-level" | "a-level" }) {
  const packs = getMeiLegacyPacks(archive, qualification);
  if (!packs.length) return null;
  const eras = [...new Set(packs.map(({ curriculum }) => curriculum))].sort((a,b) => b-a);
  return <details className="mt-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] px-3 py-2">
    <summary className="min-h-10 cursor-pointer py-2 font-semibold text-foreground">MEI past-paper packs ({packs.length})</summary>
    <p className="pb-3 text-sm text-secondary">These ZIPs are downloaded from MEI, OCR’s curriculum partner. They sit alongside the individual papers below and may include the same sittings.</p>
    {eras.map(era => <section key={era} className="pb-3">
      <h3 className="font-semibold text-foreground">Curriculum {era}</h3>
      <ul className="mt-1 grid min-w-0 gap-2 sm:grid-cols-2">
        {packs.filter(pack => pack.curriculum === era).map(pack => <li key={pack.code} className="min-w-0 rounded-lg border border-[var(--surface-border)] p-2">
          <p className="break-words text-sm font-semibold text-foreground">{pack.code} · {pack.title}</p>
          <p className="mt-1 text-xs text-secondary">{pack.start}–{pack.end} · {pack.sittings} sitting PDFs</p>
          <div className="mt-1 flex flex-wrap items-center gap-x-4">
            <DocumentLink href={pack.url} aria-label={`Download ${pack.code} ZIP from MEI`} className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-accent hover:underline">Download ZIP <Download size={15} aria-hidden="true" /></DocumentLink>
            <DocumentLink href={pack.source} aria-label={`MEI source for ${pack.code}`} className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-accent hover:underline">MEI source <ArrowUpRight size={15} aria-hidden="true" /></DocumentLink>
          </div>
        </li>)}
      </ul>
    </section>)}
  </details>;
}
