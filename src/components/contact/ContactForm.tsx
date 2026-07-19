"use client";

import { CheckCircle } from "lucide-react";
import { useActionState, useEffect, useRef } from "react";
import { submitContactMessage, type SubmitContactResult } from "@/lib/actions/contact";

const initialState: SubmitContactResult | null = null;

export function ContactForm() {
  const [state, formAction, pending] = useActionState(
    async (_prev: SubmitContactResult | null, formData: FormData) =>
      submitContactMessage(formData),
    initialState,
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  if (state?.ok) {
    return (
      <div className="flex flex-col items-center rounded-3xl border border-white/10 bg-white/5 px-6 py-12 text-center">
        <CheckCircle className="size-10 text-accent" aria-hidden="true" />
        <p className="mt-4 text-sm font-semibold text-foreground">
          Thanks — your message is on its way to us.
        </p>
        <p className="mt-1 text-sm text-secondary">
          We&apos;ll get back to you as soon as we can.
        </p>
      </div>
    );
  }

  return (
    <form
      ref={formRef}
      action={formAction}
      className="flex flex-col gap-4 rounded-3xl border border-white/10 bg-white/5 p-6 sm:p-8"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className="text-sm font-semibold text-foreground">
            Name
          </label>
          <input
            id="contact-name"
            name="name"
            type="text"
            required
            className="mt-1.5 w-full rounded-lg border border-white/15 bg-primary px-3 py-2 text-sm text-foreground placeholder:text-secondary focus:border-accent focus:outline-none"
            placeholder="Your name"
          />
        </div>
        <div>
          <label htmlFor="contact-email" className="text-sm font-semibold text-foreground">
            Email
          </label>
          <input
            id="contact-email"
            name="email"
            type="email"
            required
            className="mt-1.5 w-full rounded-lg border border-white/15 bg-primary px-3 py-2 text-sm text-foreground placeholder:text-secondary focus:border-accent focus:outline-none"
            placeholder="you@example.com"
          />
        </div>
      </div>

      <div>
        <label htmlFor="contact-message" className="text-sm font-semibold text-foreground">
          Message
        </label>
        <textarea
          id="contact-message"
          name="message"
          required
          rows={5}
          className="mt-1.5 w-full rounded-lg border border-white/15 bg-primary px-3 py-2 text-sm text-foreground placeholder:text-secondary focus:border-accent focus:outline-none"
          placeholder="How can we help?"
        />
      </div>

      {state && !state.ok && <p className="text-sm text-red-400">{state.error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="mt-1 inline-flex min-h-11 items-center justify-center rounded-full bg-accent px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent/90 disabled:opacity-60"
      >
        {pending ? "Sending..." : "Send Message"}
      </button>
    </form>
  );
}
