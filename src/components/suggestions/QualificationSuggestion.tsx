"use client";

import { useActionState, useState } from "react";
import { isExcludedQualification } from "@/lib/qualificationSuggestion";
import { suggestQualification, type SubmitSuggestionResult } from "@/lib/actions/suggestions";

export function QualificationSuggestion({ acceptingSubmissions }: { acceptingSubmissions: boolean }) {
  const [qualification,setQualification] = useState("");
  const [rationale,setRationale] = useState("");
  const [copyStatus,setCopyStatus] = useState("");
  const [state, action, pending] = useActionState(
    async (_: SubmitSuggestionResult | null, data: FormData) => {
      const result = await suggestQualification(data);
      if (result.ok) { setQualification(""); setRationale(""); setCopyStatus(""); }
      return result;
    }, null,
  );
  async function copyDraft() {
    try {
      await navigator.clipboard.writeText(`Qualification: ${qualification.trim()}\nReason: ${rationale.trim()}`);
      setCopyStatus("Draft copied. It hasn’t been sent.");
    } catch {
      setCopyStatus("Clipboard unavailable. You can copy the text directly from the fields.");
    }
  }
  const excluded = isExcludedQualification(qualification);
  const field = "mt-1 block w-full rounded-lg border border-[var(--surface-border)] bg-primary p-2.5 text-foreground";
  return <section id="suggest-qualification" className="mt-10 w-full scroll-mt-36 rounded-2xl border border-[var(--surface-border)] p-5 text-left">
    <h2 className="text-lg font-bold">Suggest a qualification</h2>
    <p className="mt-1 text-sm text-secondary">Tell us the qualification and exam board, if you know it, and why it would help. Staff review requests together to decide what to prioritise. Nothing is added automatically. BTECs are out of scope. Please leave out contact details.</p>
    {!acceptingSubmissions && <p className="mt-3 text-sm text-secondary">Submissions aren’t open here yet. You can still write and copy a draft.</p>}
    <form action={action} className="mt-4 space-y-3 text-sm">
      <label className="block">Qualification or course<input name="qualification" className={field} maxLength={120} minLength={2} placeholder="e.g. Higher Mathematics · SQA" required value={qualification} onChange={e=>{setQualification(e.target.value);setCopyStatus("");}} /></label>
      <label className="block">Why would it help?<textarea name="rationale" className={field} rows={3} maxLength={500} minLength={3} required value={rationale} onChange={e=>{setRationale(e.target.value);setCopyStatus("");}} /></label>
      {excluded && <p role="status" className="text-secondary">BTECs aren’t included in the qualifications we’re collecting requests for.</p>}
      <button className="min-h-11 rounded-lg border border-accent/50 px-3 font-semibold text-accent" disabled={pending||!acceptingSubmissions||excluded}>{pending ? "Saving…" : "Suggest qualification"}</button>
      <button type="button" className="ml-2 min-h-11 rounded-lg px-2 font-semibold text-accent underline underline-offset-4 disabled:opacity-50" disabled={pending||!qualification.trim()||!rationale.trim()} onClick={copyDraft}>Copy draft</button>
      {copyStatus && <p role="status">{copyStatus}</p>}
      {state && <p role="status">{state.ok ? "Your qualification suggestion was saved." : state.error}</p>}
    </form>
  </section>;
}
