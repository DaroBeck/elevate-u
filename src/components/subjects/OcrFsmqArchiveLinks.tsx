import Link from "next/link";
import { ocrFsmqRouting } from "@/lib/paperArchives/ocrFsmqRoutes";

export function OcrFsmqArchiveLinks({ onFoundations = false }: { onFoundations?: boolean }) {
  const options = ocrFsmqRouting;
  return <nav aria-label="OCR FSMQ archives" className="mb-5">
    <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
      {options.map(({ key, href, title, detail }) => <li key={key}>
        {key === "foundations" && onFoundations
          ? <span aria-current="page" className="block rounded-xl border border-accent/50 bg-accent/10 px-3 py-2 text-sm">
              <strong className="block">{title}</strong><span className="text-xs text-secondary">{detail}</span></span>
          : <Link href={href} className="block min-h-11 rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] px-3 py-2 text-sm hover:border-accent">
              <strong className="block text-accent">{title}</strong><span className="text-xs text-secondary">{detail}</span></Link>}
      </li>)}
    </ul>
  </nav>;
}
