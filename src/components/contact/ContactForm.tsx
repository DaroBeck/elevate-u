"use client";

import { CheckCircle } from "lucide-react";
import { useActionState, useState } from "react";
import { submitContactMessage, type SubmitContactResult } from "@/lib/actions/contact";

const input = "mt-1.5 min-h-11 w-full rounded-lg border border-[var(--surface-border-strong)] bg-primary px-3 py-2 text-base text-foreground focus-visible:outline-2 focus-visible:outline-accent";

export function ContactForm() {
  const [state, formAction, pending] = useActionState(
    (_previous: SubmitContactResult | null, formData: FormData) => submitContactMessage(formData), null,
  );
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  if (state?.ok) {
    return <div role="status" className="rounded-2xl border border-[var(--surface-border)] p-5">
      <CheckCircle className="mb-2 size-6 text-accent" aria-hidden="true" />
      <p className="font-semibold">Message sent.</p>
      <p className="mt-1 text-sm text-secondary">If we reply, it’ll go to the email you provided.</p>
    </div>;
  }
  return (
    <form action={formAction} className="grid gap-4 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-4 sm:p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-semibold">Name (optional)
          <input name="name" maxLength={80} autoComplete="name" className={input} value={name} onChange={event => setName(event.target.value)} />
        </label>
        <label className="text-sm font-semibold">Reply email
          <input name="email" type="email" required maxLength={254} autoComplete="email" className={input} value={email} onChange={event => setEmail(event.target.value)} />
        </label>
      </div>
      <label className="text-sm font-semibold">Message
        <textarea name="message" required minLength={8} maxLength={2500} rows={5} className={input} value={message} onChange={event => setMessage(event.target.value)} aria-describedby="contact-privacy" />
      </label>
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      <p id="contact-privacy" className="text-sm text-secondary">No account needed. Don’t include passwords, school IDs or payment details.</p>
      {state && !state.ok && <p role="alert" className="text-sm text-red-300">{state.error}</p>}
      <button type="submit" disabled={pending} className="hub-primary min-h-11 justify-self-start">
        {pending ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}
