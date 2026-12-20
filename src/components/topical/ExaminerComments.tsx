"use client";

import { DocumentLink } from "@/components/shared/DocumentLink";
import { ExternalLink } from "lucide-react";
import { Fragment, useEffect, useState } from "react";
import type { BankQuestionRef } from "@/lib/questionBankIndex";

type Comments = Record<string, string[]>;
const files = new Map<string, Promise<Comments>>();

// One file per paper, fetched once and shared by every question from that paper.
function load(file: string) {
  let p = files.get(file);
  if (!p) {
    p = fetch(file).then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<Comments>; });
    p.catch(() => files.delete(file));
    files.set(file, p);
  }
  return p;
}

// Boxed notes in OCR's reports, shown as small headings.
const NOTES = /^(Assessment for learning|Misconception|OCR support|Key point|Exemplar \d+|AfL|Common misconception)s?:?$/i;

/** Text with the <sup>/<sub> marks examiner_comments.py keeps; everything else is plain text. */
function Rich({ text }: { text: string }) {
  const parts = text.split(/(<sup>.*?<\/sup>|<sub>.*?<\/sub>)/g);
  const plain = (s: string) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
  return <>{parts.map((part, i) => {
    const m = part.match(/^<(sup|sub)>(.*)<\/\1>$/);
    if (!m) return <Fragment key={i}>{plain(part)}</Fragment>;
    return m[1] === "sup" ? <sup key={i}>{plain(m[2])}</sup> : <sub key={i}>{plain(m[2])}</sub>;
  })}</>;
}

const label = (key: string) => /^\d+$/.test(key) ? `question ${key}` : key;

export function ExaminerComments({ parts, id }: { parts: BankQuestionRef[]; id: string }) {
  const q = parts[0];
  const source = q.examinerComments;
  const [state, setState] = useState<{ file?: string; comments?: Comments; failed?: boolean }>({});
  useEffect(() => {
    if (!source) return;
    let live = true;
    load(source.file).then(comments => { if (live) setState({ file: source.file, comments }); },
      () => { if (live) setState({ file: source.file, failed: true }); });
    return () => { live = false; };
  }, [source]);
  const keys = [...new Set(parts.flatMap(p => p.examinerComments?.keys ?? []))];
  const loaded = state.file === source?.file ? state : {};
  const found = keys.filter(k => loaded.comments?.[k]?.length);
  const pdf = q.examinerPdf && <DocumentLink className="inline-flex items-center gap-1 text-accent hover:underline" href={q.examinerPdf}>
    Full examiners’ report <ExternalLink aria-hidden="true" className="size-3" /></DocumentLink>;
  return <aside id={id} aria-label="Examiners’ comments" className="space-y-3 rounded-2xl border border-diploma/40 bg-plum p-4 text-sm leading-relaxed">
    {!source ? <p>{pdf ? "The examiners’ comments for this series are in their full report." : "The examiners did not publish comments on each question for this series."}</p>
      : loaded.failed ? <p>The examiners’ comments could not be loaded.</p>
      : !loaded.comments ? <p className="text-secondary">Loading the examiners’ comments…</p>
      : !found.length ? <p>The examiners’ report has no comment on this question. Reports often leave out questions that were answered well.</p>
      : found.map(key => <section key={key} className="space-y-2">
        <h4 className="font-semibold text-diploma">The examiners on {label(key)}</h4>
        {loaded.comments![key].map((para, i) => NOTES.test(para)
          ? <p key={i} className="pt-1 text-xs font-semibold uppercase tracking-wide text-brain">{para}</p>
          : <p key={i}><Rich text={para} /></p>)}
      </section>)}
    {pdf && <p className="text-xs">{pdf}</p>}
  </aside>;
}
