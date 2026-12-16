"use client";

import { DocumentLink } from "@/components/shared/DocumentLink";
import { ArrowUpRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deletePastPaper, setPaperPublished } from "../actions";
import { PaperForm, type EditablePaper } from "./PaperForm";

export function PaperRow({
  paper,
  level,
  subjectSlug,
  boardCode,
  canEdit,
  canDelete,
  canPublish,
}: {
  paper: EditablePaper & { isPublished: boolean };
  level: string;
  subjectSlug: string;
  boardCode: string;
  canEdit: boolean;
  canDelete: boolean;
  canPublish: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const [editing, setEditing] = useState(false);

  // Live page for this paper (the subject's past-papers tab).
  const liveHref = `/${level}/${subjectSlug}/${boardCode}/past-papers`;

  function run(action: () => Promise<{ message: string }>) {
    startTransition(async () => {
      const result = await action();
      setMessage(result.message);
    });
  }

  return (
    <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm">
          <span className="font-medium text-foreground">
            {paper.year} · {paper.group}
          </span>
          <span className="text-secondary"> — {paper.title}</span>
          {paper.code && <span className="text-secondary"> ({paper.code})</span>}
          <span
            className={`ml-2 rounded-full px-2 py-0.5 text-xs font-semibold ${
              paper.isPublished
                ? "bg-accent/15 text-accent"
                : "bg-gold/15 text-gold"
            }`}
          >
            {paper.isPublished ? "Published" : "Draft"}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {message && <span className="text-xs text-secondary">{message}</span>}
          {paper.isPublished && (
            <DocumentLink
              href={liveHref}
              className="inline-flex items-center gap-1 rounded-full border border-white/15 px-3 py-1 text-xs font-semibold text-secondary hover:border-accent hover:text-accent transition-colors"
            >
              View
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </DocumentLink>
          )}
          {canEdit && (
            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              aria-expanded={editing}
              className="rounded-full border border-white/15 px-3 py-1 text-xs font-semibold text-secondary hover:border-accent hover:text-accent transition-colors"
            >
              {editing ? "Close" : "Edit"}
            </button>
          )}
          {canPublish && (
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                run(() => setPaperPublished(paper.id, !paper.isPublished))
              }
              className="rounded-full border border-white/15 px-3 py-1 text-xs font-semibold text-secondary hover:border-accent hover:text-accent disabled:opacity-60 transition-colors"
            >
              {paper.isPublished ? "Unpublish" : "Publish"}
            </button>
          )}
          {canDelete && (
            <button
              type="button"
              disabled={pending}
              onClick={() => run(() => deletePastPaper(paper.id))}
              className="rounded-full border border-white/15 px-3 py-1 text-xs font-semibold text-secondary hover:border-red-400 hover:text-red-400 disabled:opacity-60 transition-colors"
            >
              Delete
            </button>
          )}
        </div>
      </div>

      {editing && (
        <PaperForm
          level={level}
          subjectSlug={subjectSlug}
          boardCode={boardCode}
          canPublish={canPublish}
          paper={paper}
          onDone={() => {
            setEditing(false);
            // The server action revalidates, but force the client to re-pull
            // the freshly-saved row so the change is visible immediately.
            router.refresh();
          }}
        />
      )}
    </div>
  );
}
