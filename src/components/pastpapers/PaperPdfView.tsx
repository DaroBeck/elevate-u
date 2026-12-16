"use client";

import { DocumentLink } from "@/components/shared/DocumentLink";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { pdfStartingPage, pdfViewport } from "../../lib/pdfViewport";

export function PaperPdfView({ url, label }: { url: string; label: string }) {
  const [page, setPage] = useState<number>();
  const [zoom, setZoom] = useState<string>();
  const selected = page ?? pdfStartingPage(url);
  const control = "inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border border-[var(--surface-border)] bg-primary px-2 text-sm disabled:opacity-40";
  const href = pdfViewport(url, page, zoom);

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 border-b border-[var(--surface-border)] p-2" role="group" aria-label="PDF controls">
        <button type="button" className={control} aria-label="Previous page" disabled={selected <= 1} onClick={() => setPage(selected - 1)}><ChevronLeft aria-hidden="true" className="size-4" /></button>
        <form className="flex items-center gap-1" onSubmit={event => {
          event.preventDefault();
          const value = Number(new FormData(event.currentTarget).get("page"));
          if (Number.isInteger(value) && value >= 1 && value <= 9999) setPage(value);
        }}>
          <label className="text-xs">Page <input key={selected} name="page" type="number" inputMode="numeric" min="1" max="9999" step="1" required defaultValue={selected} className={control + " w-[4.5rem]"} /></label>
          <button type="submit" className={control}>Go</button>
        </form>
        <button type="button" className={control} aria-label="Next page" disabled={selected >= 9999} onClick={() => setPage(selected + 1)}><ChevronRight aria-hidden="true" className="size-4" /></button>
        <label className="text-xs">Zoom <select className={control} value={zoom ?? ""} onChange={event => setZoom(event.target.value || undefined)}>
          <option value="">Default</option><option value="width">Fit width</option><option value="75">75%</option><option value="100">100%</option><option value="125">125%</option><option value="150">150%</option><option value="200">200%</option>
        </select></label>
        <p className="basis-full text-xs text-secondary">If your browser doesn’t show the preview or apply these controls, <DocumentLink href={href} className="font-semibold text-accent underline">open the PDF separately</DocumentLink>.</p>
      </div>
      <div className="relative min-h-[56dvh] flex-1 bg-[var(--surface-strong)] lg:min-h-0">
        <iframe src={href} title={label} className="absolute inset-0 block h-full w-full border-0" referrerPolicy="no-referrer" />
      </div>
    </>
  );
}
