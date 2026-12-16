"use client";

import { CheckCircle } from "lucide-react";
import { useActionState } from "react";
import { submitTuitionRequest, type TuitionRequestResult } from "@/lib/actions/tuition";

const input = "mt-1.5 block min-h-11 w-full rounded-xl border border-[var(--surface-border)] bg-primary-light px-3 text-sm text-foreground";

export function TuitionRequestForm({ course = "", help = "" }: { course?: string; help?: string }) {
  const [state, action, pending] = useActionState(
    async (_prev: TuitionRequestResult | null, data: FormData) => submitTuitionRequest(data), null);
  if (state?.ok) return <div className="flex flex-col items-center rounded-3xl border border-[var(--surface-border)] bg-[var(--surface)] px-6 py-12 text-center">
    <CheckCircle className="size-10 text-accent" aria-hidden="true" />
    <p className="mt-4 font-semibold">Thanks, your request has been sent.</p>
    <p className="mt-1 text-sm text-secondary">We’ll email you with tutor options and prices.</p>
  </div>;
  return <form action={action} className="grid gap-4 rounded-3xl border border-[var(--surface-border)] bg-[var(--surface)] p-6 sm:p-8">
    <fieldset className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
      <legend className="mb-2 text-sm font-semibold">I’m a…</legend>
      <label className="flex min-h-11 items-center gap-2"><input type="radio" name="who" value="student" defaultChecked /> Student</label>
      <label className="flex min-h-11 items-center gap-2"><input type="radio" name="who" value="parent" /> Parent or carer</label>
    </fieldset>
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="text-sm font-semibold">Your name<input name="name" required maxLength={80} autoComplete="name" className={input} /></label>
      <label className="text-sm font-semibold">Email<input name="email" type="email" required maxLength={120} autoComplete="email" className={input} /></label>
    </div>
    <label className="text-sm font-semibold">Subject, level and exam board<input name="course" required maxLength={120} defaultValue={course} placeholder="e.g. GCSE Biology, AQA" className={input} /></label>
    <label className="text-sm font-semibold">What would you like help with?<textarea name="help" required maxLength={1500} rows={4} defaultValue={help} placeholder="Topics, upcoming exams, target grade…" className={input + " py-2"} /></label>
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="text-sm font-semibold">Format<select name="format" className={input}><option>No preference</option><option>1-to-1</option><option>Small group</option></select></label>
      <label className="text-sm font-semibold">When suits you? <span className="font-normal text-secondary">(optional)</span><input name="times" maxLength={300} placeholder="e.g. weekday evenings" className={input} /></label>
    </div>
    <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
    {state && !state.ok && <p role="alert" className="text-sm font-semibold text-red-400">{state.error}</p>}
    <button type="submit" disabled={pending} className="inline-flex min-h-11 items-center justify-center rounded-xl bg-accent px-5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60">{pending ? "Sending…" : "Send tuition request"}</button>
    <p className="text-xs text-secondary">If you’re under 16, please ask a parent or carer before booking. We only use these details to reply about tuition.</p>
  </form>;
}
