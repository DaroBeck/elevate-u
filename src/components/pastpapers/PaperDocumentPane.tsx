"use client";

import { ArrowUpRight, FileText } from "lucide-react";
import { useId, useState } from "react";

export type PaperDocument = { label: string; url: string; inline: boolean };

export function PaperDocumentPane({ documents, label }: { documents: PaperDocument[]; label: string }) {
  const id = useId();
  const [requestedUrl, setRequestedUrl] = useState(documents[0]?.url);
  const [opened, setOpened] = useState(() => new Set([documents[0]?.url]));
  const active = Math.max(0, documents.findIndex((doc) => doc.url === requestedUrl));

  function choose(index: number) {
    const url = documents[index].url;
    setRequestedUrl(url);
    setOpened((prev) => new Set([...prev, url]));
  }

  return (
    <section aria-label={label} className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-[var(--surface-border)] bg-[var(--surface)]">
      <div role="tablist" aria-label={label + " tabs"} className="flex shrink-0 gap-1 overflow-x-auto border-b border-[var(--surface-border)] p-1.5">
        {documents.map((doc, index) => (
          <button key={doc.url} type="button" id={`${id}-tab-${index}`} role="tab" aria-selected={active === index}
            aria-controls={`${id}-panel-${index}`} tabIndex={active === index ? 0 : -1}
            className={`min-h-9 shrink-0 rounded-lg px-3 text-xs font-semibold ${active === index ? "bg-accent/15 text-accent" : "text-secondary hover:bg-[var(--surface-strong)] hover:text-foreground"}`}
            onClick={() => choose(index)}
            onKeyDown={(event) => {
              const target = event.key === "ArrowRight" ? (index + 1) % documents.length :
                event.key === "ArrowLeft" ? (index + documents.length - 1) % documents.length :
                  event.key === "Home" ? 0 : event.key === "End" ? documents.length - 1 : null;
              if (target === null) return;
              event.preventDefault();
              choose(target);
              document.getElementById(`${id}-tab-${target}`)?.focus();
            }}>
            {doc.label}
          </button>
        ))}
      </div>
      {documents.map((doc, index) => (
        <div key={doc.url} role="tabpanel" id={`${id}-panel-${index}`} aria-labelledby={`${id}-tab-${index}`}
          hidden={active !== index} className="min-h-0 flex-1 [&:not([hidden])]:flex [&:not([hidden])]:flex-col">
          {doc.inline ? (
            <>
              <div className="relative min-h-[48dvh] flex-1 bg-[var(--surface-strong)] lg:min-h-0">
                {opened.has(doc.url) && <iframe src={doc.url} title={label + ": " + doc.label} className="absolute inset-0 block h-full w-full border-0" referrerPolicy="no-referrer" />}
              </div>
              <div className="flex shrink-0 items-center justify-between gap-2 px-3 py-2 text-xs text-secondary">
                <span>Preview not showing?</span>
                <a href={doc.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-accent hover:underline">
                  Open this PDF <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </a>
              </div>
            </>
          ) : (
            <div className="grid min-h-48 flex-1 content-center justify-items-center gap-2 p-5 text-center">
              <FileText className="size-6 text-accent" aria-hidden="true" />
              <p className="text-sm text-secondary">This resource opens on the exam board’s site.</p>
              <a href={doc.url} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-accent hover:underline">Open {doc.label} ↗</a>
            </div>
          )}
        </div>
      ))}
    </section>
  );
}
