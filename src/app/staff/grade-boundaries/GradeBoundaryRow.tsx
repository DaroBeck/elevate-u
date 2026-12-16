"use client";

import { DocumentLink } from "@/components/shared/DocumentLink";
import { ArrowUpRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteGradeBoundary } from "../actions";

// Deterministic YYYY-MM-DD (avoids server/client locale hydration mismatch).
function isoDay(date: Date) {
  return new Date(date).toISOString().slice(0, 10);
}

export function GradeBoundaryRow({
  doc,
  canDelete,
}: {
  doc: { id: string; url: string; createdAt: Date };
  canDelete: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3">
      <DocumentLink
        href={doc.url}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline"
      >
        Grade boundaries file
        <ArrowUpRight className="size-3.5" aria-hidden="true" />
      </DocumentLink>
      <div className="flex items-center gap-3">
        <span className="text-xs text-secondary/80">
          Added {isoDay(doc.createdAt)}
        </span>
        {message && <span className="text-xs text-secondary">{message}</span>}
        {canDelete && (
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const result = await deleteGradeBoundary(doc.id);
                setMessage(result.message);
                if (result.ok) router.refresh();
              })
            }
            className="rounded-full border border-white/15 px-3 py-1 text-xs font-semibold text-secondary hover:border-red-400 hover:text-red-400 disabled:opacity-60 transition-colors"
          >
            Delete
          </button>
        )}
      </div>
    </div>
  );
}
