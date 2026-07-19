"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { type Block } from "@/lib/contentOverview";
import { BlocksEditor } from "@/components/subjects/BlocksEditor";
import { ContentBlocks } from "@/components/subjects/ContentBlocks";
import { saveContentOverview, type ActionResult } from "../actions";

export function ContentOverviewEditor({
  level,
  subjectSlug,
  boardCode,
  initialBlocks,
}: {
  level: string;
  subjectSlug: string;
  boardCode: string;
  initialBlocks: Block[];
}) {
  const router = useRouter();
  const [blocks, setBlocks] = useState<Block[]>(initialBlocks);

  const [state, formAction, pending] = useActionState(
    async (_prev: ActionResult | null, formData: FormData) =>
      saveContentOverview(formData),
    null,
  );
  useEffect(() => {
    if (state?.ok) router.refresh();
  }, [state, router]);

  return (
    <form action={formAction} className="mt-4">
      <input type="hidden" name="level" value={level} />
      <input type="hidden" name="subjectSlug" value={subjectSlug} />
      <input type="hidden" name="boardCode" value={boardCode} />
      <input type="hidden" name="blocks" value={JSON.stringify(blocks)} />

      <BlocksEditor
        blocks={blocks}
        onChange={setBlocks}
        level={level}
        subjectSlug={subjectSlug}
        boardCode={boardCode}
      />

      <p className="mt-6 text-sm font-medium text-foreground">Preview</p>
      <div className="mt-2 rounded-2xl border border-white/10 bg-white/5 p-6">
        {blocks.length > 0 ? (
          <ContentBlocks blocks={blocks} />
        ) : (
          <p className="text-sm text-secondary">
            Nothing yet — add some blocks above.
          </p>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-primary hover:bg-accent/90 disabled:opacity-60 transition-colors"
        >
          {pending ? "Saving…" : "Save content overview"}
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
