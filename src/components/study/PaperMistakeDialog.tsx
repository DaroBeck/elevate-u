"use client";
import { useEffect, useId, useRef } from "react";
import Link from "next/link";
import { MistakeForm, type MistakeSource } from "./MistakeBank";

export function PaperMistakeDialog({ source, close, onSaved }: { source: MistakeSource; close: () => void; onSaved?: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const heading = useId();
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} aria-labelledby={heading} onClose={close} className="m-auto max-h-[85dvh] w-[min(94vw,32rem)] overflow-y-auto rounded-2xl border border-[var(--surface-border)] bg-primary p-5 text-foreground backdrop:bg-black/60">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 id={heading} className="text-lg font-bold">Add to Mistake Bank</h2>
        <button type="button" className="min-h-11 px-2 text-sm text-secondary hover:text-foreground" onClick={() => ref.current?.close()}>Close</button>
      </div>
      <MistakeForm source={source} onSaved={() => { onSaved?.(); ref.current?.close(); }} />
      <Link href="/mistake-bank" className="text-sm text-accent hover:underline">Open Mistake Bank</Link>
    </dialog>
  );
}
