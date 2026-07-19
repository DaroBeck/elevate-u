"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import { adjustUserXp, type ActionResult } from "../actions";

const field =
  "w-full rounded-lg border border-white/15 bg-primary px-3 py-2 text-sm text-foreground placeholder:text-secondary/70 focus:border-accent focus:outline-none";

export function AdjustXpForm() {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(
    async (_prev: ActionResult | null, formData: FormData) =>
      adjustUserXp(formData),
    null,
  );
  useEffect(() => {
    if (state?.ok) router.refresh();
  }, [state, router]);

  return (
    <form action={formAction} className="rounded-2xl border border-white/10 bg-white/5 p-5">
      <h2 className="font-bold text-foreground">Grant or deduct XP</h2>
      <p className="mt-1 text-sm text-secondary">
        Enter a positive number to grant XP or a negative number to deduct it.
        Leave the subject blank to affect only the global leaderboard.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="text-sm">
          <span className="mb-1 block text-secondary">Student email</span>
          <input name="email" type="email" required placeholder="student@example.com" className={field} />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-secondary">XP amount (+/-)</span>
          <input name="amount" type="number" required placeholder="e.g. 50 or -20" className={field} />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-secondary">Reason (optional)</span>
          <input name="reason" placeholder="e.g. competition prize" className={field} />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-secondary">Subject slug (optional)</span>
          <input name="subject" placeholder="e.g. biology" className={field} />
        </label>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-primary hover:bg-accent/90 disabled:opacity-60 transition-colors"
        >
          {pending ? "Applying…" : "Apply XP"}
        </button>
        {state && (
          <span className={`text-sm ${state.ok ? "text-accent" : "text-gold"}`} role="status">
            {state.message}
          </span>
        )}
      </div>
    </form>
  );
}
