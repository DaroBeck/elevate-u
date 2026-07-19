"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import { createGradeBoundary, type ActionResult } from "../actions";

const field =
  "w-full rounded-lg border border-white/15 bg-primary px-3 py-2 text-sm text-foreground placeholder:text-secondary/70 focus:border-accent focus:outline-none";

// Upload-only add form: no titles or per-paper fields — just a file or a link.
export function GradeBoundaryForm({
  level,
  subjectSlug,
  boardCode,
}: {
  level: string;
  subjectSlug: string;
  boardCode: string;
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(
    async (_prev: ActionResult | null, formData: FormData) =>
      createGradeBoundary(formData),
    null,
  );

  useEffect(() => {
    if (state?.ok) router.refresh();
  }, [state, router]);

  return (
    <form
      action={formAction}
      className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-5"
    >
      <h3 className="font-bold text-foreground">Add grade boundaries</h3>
      <p className="mt-1 text-sm text-secondary">
        Upload a grade boundaries file, or paste a link (e.g. Google Drive). No
        titles needed.
      </p>

      <input type="hidden" name="level" value={level} />
      <input type="hidden" name="subjectSlug" value={subjectSlug} />
      <input type="hidden" name="boardCode" value={boardCode} />

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="text-sm">
          <span className="mb-1 block text-secondary">Upload a file</span>
          <input
            name="file"
            type="file"
            className="w-full text-sm text-secondary file:mr-3 file:rounded-full file:border-0 file:bg-white/10 file:px-3 file:py-1.5 file:text-sm file:text-foreground"
          />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-secondary">or paste a link</span>
          <input
            name="url"
            placeholder="https://drive.google.com/…"
            className={field}
          />
        </label>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-primary hover:bg-accent/90 disabled:opacity-60 transition-colors"
        >
          {pending ? "Uploading…" : "Add grade boundaries"}
        </button>
        {state && !state.ok && (
          <span className="text-sm text-gold" role="status">
            {state.message}
          </span>
        )}
        {state?.ok && (
          <span className="text-sm text-accent" role="status">
            {state.message}
          </span>
        )}
      </div>
    </form>
  );
}
