"use client";

import { CheckCircle, X } from "lucide-react";
import { useActionState, useEffect, useRef, useState } from "react";
import { submitSuggestion, type SubmitSuggestionResult } from "@/lib/actions/suggestions";

const initialState: SubmitSuggestionResult | null = null;

export function SuggestionModal() {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(
    async (_prev: SubmitSuggestionResult | null, formData: FormData) =>
      submitSuggestion(formData),
    initialState,
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  function close() {
    setOpen(false);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-11 items-center justify-center rounded-full bg-accent px-8 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent/90"
      >
        Leave a Suggestion
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="suggestion-modal-title"
          onClick={close}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-white/10 bg-primary-light p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 id="suggestion-modal-title" className="text-lg font-bold text-foreground">
                Leave a Suggestion
              </h2>
              <button
                type="button"
                onClick={close}
                aria-label="Close"
                className="flex size-8 items-center justify-center rounded-full text-secondary hover:bg-white/10 hover:text-foreground"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            {state?.ok ? (
              <div className="mt-6 flex flex-col items-center py-6 text-center">
                <CheckCircle className="size-10 text-accent" aria-hidden="true" />
                <p className="mt-4 text-sm font-semibold text-foreground">
                  Thanks — your suggestion has been sent!
                </p>
                <button
                  type="button"
                  onClick={close}
                  className="mt-6 rounded-full border border-white/30 px-5 py-2 text-sm font-semibold text-foreground hover:bg-white/10 transition-colors"
                >
                  Close
                </button>
              </div>
            ) : (
              <form ref={formRef} action={formAction} className="mt-5 flex flex-col gap-4">
                <div>
                  <label htmlFor="name" className="text-sm font-semibold text-foreground">
                    Name (optional)
                  </label>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-primary px-3 py-2 text-sm text-foreground placeholder:text-secondary focus:border-accent focus:outline-none"
                    placeholder="Your name"
                  />
                </div>
                <div>
                  <label htmlFor="email" className="text-sm font-semibold text-foreground">
                    Email (optional)
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-primary px-3 py-2 text-sm text-foreground placeholder:text-secondary focus:border-accent focus:outline-none"
                    placeholder="you@example.com"
                  />
                </div>
                <div>
                  <label htmlFor="message" className="text-sm font-semibold text-foreground">
                    Your suggestion
                  </label>
                  <textarea
                    id="message"
                    name="message"
                    required
                    rows={4}
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-primary px-3 py-2 text-sm text-foreground placeholder:text-secondary focus:border-accent focus:outline-none"
                    placeholder="What would you like to see on ElevateU?"
                  />
                </div>

                {state && !state.ok && (
                  <p className="text-sm text-red-400">{state.error}</p>
                )}

                <button
                  type="submit"
                  disabled={pending}
                  className="mt-1 inline-flex min-h-11 items-center justify-center rounded-full bg-accent px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent/90 disabled:opacity-60"
                >
                  {pending ? "Sending..." : "Submit Suggestion"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
