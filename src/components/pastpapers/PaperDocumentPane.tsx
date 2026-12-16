"use client";

import { DocumentLink } from "@/components/shared/DocumentLink";
import { ArrowLeft, ArrowRight, ArrowUpRight, FileText, GripVertical } from "lucide-react";
import { PaperPdfView } from "./PaperPdfView";
import { useId, useRef, useState } from "react";

export type PaperDocument = { label: string; url: string; inline: boolean };

export function PaperDocumentPane({ documents, label, onReorder }: {
  documents: PaperDocument[]; label: string; onReorder: (from: string, to: string) => void;
}) {
  const id = useId();
  const [requestedUrl, setRequestedUrl] = useState(documents[0]?.url);
  const [opened, setOpened] = useState(() => new Set([documents[0]?.url]));
  const dragged = useRef<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [feedback, setFeedback] = useState("");
  const active = Math.max(0, documents.findIndex((doc) => doc.url === requestedUrl));
  const tabControl = "grid size-11 shrink-0 place-items-center rounded-md border border-[var(--surface-border)] text-secondary hover:text-accent disabled:opacity-35";

  function choose(index: number) {
    const item = documents[index];
    if (!item) return;
    setRequestedUrl(item.url);
    setOpened((prev) => new Set([...prev, item.url]));
  }

  function move(from: string, to: string) {
    if (from === to) return;
    const source = documents.find(doc => doc.url === from);
    const index = documents.findIndex(doc => doc.url === to);
    if (!source || index < 0) return;
    onReorder(from, to);
    setFeedback(`${source.label} moved to position ${index + 1} of ${documents.length}.`);
  }

  return (
    <section aria-label={label} className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-[var(--surface-border)] bg-[var(--surface)]">
      {documents.length > 1 && (
        <label className="flex min-w-0 flex-col gap-1 border-b border-[var(--surface-border)] p-2 text-xs font-semibold sm:hidden">
          Switch document
          <select className="min-h-11 min-w-0 w-full rounded-md border border-[var(--surface-border)] bg-primary px-2 text-sm" value={active} onChange={event => choose(Number(event.target.value))}>
            {documents.map((doc, index) => <option key={doc.url} value={index}>{doc.label}</option>)}
          </select>
        </label>
      )}
      <div role="tablist" aria-label={label + " tabs"} className={`${documents.length > 1 ? "hidden sm:flex" : "flex"} min-w-0 shrink-0 flex-wrap gap-1 border-b border-[var(--surface-border)] p-1.5`}>
        {documents.map((doc, index) => (
          <button key={doc.url} type="button" id={`${id}-tab-${index}`} role="tab" aria-selected={active === index}
            aria-controls={`${id}-panel-${index}`} tabIndex={active === index ? 0 : -1} draggable={documents.length > 1}
            className={`inline-flex min-h-11 max-w-full items-center gap-1 rounded-lg border border-transparent px-2.5 text-left text-sm leading-snug break-words font-semibold ${active === index ? "bg-accent/15 text-accent" : "text-secondary hover:bg-[var(--surface-strong)] hover:text-foreground"} ${over === doc.url ? "border-accent" : ""}`}
            onClick={() => choose(index)}
            onDragStart={(event) => {
              if (documents.length < 2) return;
              dragged.current = doc.url;
              event.dataTransfer.setData("text/plain", doc.label);
              event.dataTransfer.effectAllowed = "move";
            }}
            onDragOver={(event) => {
              if (!dragged.current || dragged.current === doc.url) return;
              event.preventDefault();
              event.dataTransfer.dropEffect = "move";
              setOver(doc.url);
            }}
            onDragLeave={() => setOver(null)}
            onDragEnd={() => { dragged.current = null; setOver(null); }}
            onDrop={(event) => {
              if (!dragged.current) return;
              event.preventDefault();
              move(dragged.current, doc.url);
              dragged.current = null; setOver(null);
            }}
            onKeyDown={(event) => {
              const target = event.key === "ArrowRight" ? (index + 1) % documents.length :
                event.key === "ArrowLeft" ? (index + documents.length - 1) % documents.length :
                  event.key === "Home" ? 0 : event.key === "End" ? documents.length - 1 : null;
              if (target === null) return;
              event.preventDefault();
              if (event.altKey && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
                const next = index + (event.key === "ArrowLeft" ? -1 : 1);
                if (documents[next]) move(doc.url, documents[next].url);
              } else {
                choose(target);
                document.getElementById(`${id}-tab-${target}`)?.focus();
              }
            }}>
            {documents.length > 1 && <GripVertical className="size-3.5 shrink-0 cursor-grab opacity-65" aria-hidden="true" />}
            <span className="min-w-0 break-words">{doc.label}</span>
          </button>
        ))}
      </div>
      <p role="status" aria-live="polite" className="sr-only">{feedback}</p>
      {documents.map((doc, index) => (
        <div key={doc.url} role="tabpanel" id={`${id}-panel-${index}`} aria-labelledby={`${id}-tab-${index}`}
          hidden={active !== index} className="min-h-0 flex-1 [&:not([hidden])]:flex [&:not([hidden])]:flex-col">
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-2 gap-y-1 border-b border-[var(--surface-border)] bg-primary px-2.5 py-1.5">
            <DocumentLink href={doc.url} aria-label={`Open ${doc.label} in browser`}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-accent/10 px-2.5 text-xs font-bold text-accent hover:bg-accent/20 hover:underline">
              <ArrowUpRight className="size-4" aria-hidden="true" />{doc.inline ? "Open PDF in browser" : "Open document in browser"}
            </DocumentLink>
            {documents.length > 1 && <div role="group" aria-label="Reorder selected tab" className="flex gap-1">
              <button type="button" className={tabControl} aria-label="Move selected tab left" title="Move selected tab left" disabled={index === 0}
                onClick={() => move(doc.url, documents[index - 1].url)}><ArrowLeft className="size-4" aria-hidden="true" /></button>
              <button type="button" className={tabControl} aria-label="Move selected tab right" title="Move selected tab right" disabled={index === documents.length - 1}
                onClick={() => move(doc.url, documents[index + 1].url)}><ArrowRight className="size-4" aria-hidden="true" /></button>
            </div>}
          </div>
          {doc.inline ? (
            (active === index || opened.has(doc.url)) && <PaperPdfView url={doc.url} label={label + ": " + doc.label} />
          ) : (
            <div className="grid min-h-32 flex-1 content-center justify-items-center gap-2 p-5 text-center">
              <FileText className="size-6 text-accent" aria-hidden="true" />
              <p className="text-sm text-secondary">This resource opens on the exam board’s site.</p>
            </div>
          )}
        </div>
      ))}
    </section>
  );
}
