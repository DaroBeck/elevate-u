"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";
import { type Block } from "@/lib/contentOverview";
import { overviewDiff } from "@/lib/contentOverviewDiff";
import { BlocksEditor } from "@/components/subjects/BlocksEditor";
import { OverviewPublishPreview } from "./OverviewPublishPreview";
import { restoreOverviewVersion, saveContentOverview, type OverviewResult } from "./actions";
import type { OverviewHistoryItem } from "./history";

function changed(diff: ReturnType<typeof overviewDiff>) {
  return Boolean(diff.added.length || diff.edited.length || diff.removed.length || diff.reordered);
}

function Changes({ diff }: { diff: ReturnType<typeof overviewDiff> }) {
  return (
    <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-secondary">
      {(["added", "edited", "removed"] as const).map(change => diff[change].length > 0 && (
        <li key={change}><span className="capitalize">{change}</span>: {diff[change].join(", ")}</li>
      ))}
      {diff.reordered && <li>Existing blocks reordered</li>}
      {!diff.added.length && !diff.edited.length && !diff.removed.length && !diff.reordered && <li>No block changes</li>}
    </ul>
  );
}

const button = "rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-primary hover:bg-accent/90 disabled:opacity-60 transition-colors";

export function ContentOverviewEditor({
  level, subjectSlug, boardCode, initialBlocks, initialVersion, canPublish, showHistory, history, historyReadError,
}: {
  level: string; subjectSlug: string; boardCode: string; initialBlocks: Block[]; initialVersion: string;
  canPublish: boolean; showHistory: boolean; history?: OverviewHistoryItem[]; historyReadError: boolean;
}) {
  const router = useRouter();
  const [blocks, setBlocks] = useState(initialBlocks);
  const [published, setPublished] = useState(initialBlocks);
  const [version, setVersion] = useState(initialVersion);
  const [reviewed, setReviewed] = useState(false);
  const [restorePreview, setRestorePreview] = useState<string>();
  const [restoreReviewed, setRestoreReviewed] = useState(false);
  const [state, formAction, pending] = useActionState(
    async (_prev: OverviewResult | null, formData: FormData) => {
      const result = formData.has("revision") ? await restoreOverviewVersion(formData) : await saveContentOverview(formData);
      if (result.ok) {
        setPublished(result.blocks);
        setBlocks(result.blocks);
        setVersion(result.version);
        setReviewed(false);
        setRestorePreview(undefined);
        setRestoreReviewed(false);
        router.refresh();
      }
      return result;
    }, null,
  );

  const diff = overviewDiff(published, blocks);
  const hasChanges = changed(diff);
  const historyUnavailable = showHistory && (history === undefined || historyReadError);
  const mayPublish = canPublish && !historyUnavailable;
  const route = `/${level}/${subjectSlug}/${boardCode}?overview=1`;
  const hiddenTarget = <>
    <input type="hidden" name="level" value={level} />
    <input type="hidden" name="subjectSlug" value={subjectSlug} />
    <input type="hidden" name="boardCode" value={boardCode} />
    <input type="hidden" name="version" value={version} />
  </>;

  return (
    <div className="mt-4">
      <form action={formAction}>
        {hiddenTarget}
        {showHistory && <input type="hidden" name="adminReview" value="yes" />}
        <input type="hidden" name="blocks" value={JSON.stringify(blocks)} />
        <fieldset disabled={pending} inert={pending}>
          <BlocksEditor blocks={blocks} onChange={next => { setBlocks(next); setReviewed(false); setRestoreReviewed(false); }} level={level} subjectSlug={subjectSlug} boardCode={boardCode} />
        </fieldset>

        <h3 className="mt-6 text-sm font-semibold text-foreground">Changes to published content</h3>
        <Changes diff={diff} />
        <h3 className="mt-5 text-sm font-semibold text-foreground">{showHistory ? "Compare before publishing" : "Preview of additional content"}</h3>
        <p className="mt-1 text-sm text-secondary">This shows only the editable section. The <a href={route} className="text-accent underline">current Course Overview</a> has the exam-board summary and topics separately. Publishing replaces the additional section immediately.</p>
        <OverviewPublishPreview published={published} draft={blocks} adminView={showHistory} />
        {historyUnavailable && <p className="mt-3 text-sm text-gold" role="status">Publishing is paused in Admin View because version history is unavailable. No edits can publish without a rollback record.</p>}
        <label className="mt-5 flex items-start gap-2 text-sm text-foreground">
          <input type="checkbox" className="mt-1" name="reviewed" value="yes" required checked={reviewed}
            onChange={event => setReviewed(event.target.checked)} disabled={!mayPublish || !hasChanges || pending} />
          I’ve reviewed the changes and want to publish them for this course.
        </label>
        <button type="submit" disabled={!mayPublish || !hasChanges || !reviewed || pending} className={`mt-3 ${button}`}>
          Publish overview content
        </button>
      </form>

      {pending && <p role="status" className="mt-3 text-sm text-secondary">Saving…</p>}
      {state && !pending && <p role="status" className={`mt-3 text-sm ${state.ok ? "text-accent" : "text-gold"}`}>{state.message}</p>}

      {showHistory && (
        <section className="mt-8 border-t border-white/10 pt-5">
          <h3 className="font-semibold text-foreground">Version history</h3>
          <p className="mt-1 text-sm text-secondary">Admin View · Showing up to 15 entries. Restoring publishes the content from before the selected change and records a new version.</p>
          {historyReadError ? <p className="mt-2 text-sm text-secondary">History could not be read. No versions were shown.</p>
            : history === undefined ? <p className="mt-2 text-sm text-secondary">History is not installed on this database. Earlier edits are not retroactively recorded.</p>
            : !history.length ? <p className="mt-2 text-sm text-secondary">No changes have been recorded yet.</p>
            : history.map(entry => {
              const restoring = restorePreview === entry.id;
              const restoreDiff = overviewDiff(published, entry.restoreBlocks);
              const changesOnRestore = changed(restoreDiff);
              return <details key={entry.id} className="mt-3 rounded-xl border border-white/10 p-3">
                <summary className="cursor-pointer text-sm font-semibold text-foreground">
                  {entry.operation === "publish" ? "Published" : `Restored before version ${entry.restoredRevision}`} · #{entry.id} · <time dateTime={entry.createdAt}>{entry.createdAt.slice(0, 16).replace("T", " ")} UTC</time>
                </summary>
                <p className="mt-2 text-sm font-medium text-foreground">What changed in this version</p>
                <Changes diff={entry.changes} />
                {!changesOnRestore ? <p className="mt-3 text-sm text-secondary">This version’s previous content is already published.</p>
                  : <button type="button" className="mt-3 min-h-11 text-sm font-semibold text-accent underline" aria-expanded={restoring}
                      onClick={() => { setRestorePreview(restoring ? undefined : entry.id); setRestoreReviewed(false); }}>
                      {restoring ? "Hide rollback preview" : "Preview rollback"}
                    </button>}
                {restoring && changesOnRestore && <div className="mt-2">
                  <p className="text-sm font-medium">What restoring would change now</p>
                  <Changes diff={restoreDiff} />
                  <OverviewPublishPreview published={published} draft={entry.restoreBlocks} adminView isRollback />
                  <form action={formAction} className="mt-4">
                    {hiddenTarget}
                    <input type="hidden" name="revision" value={entry.id} />
                    <label className="flex items-start gap-2 text-sm text-foreground">
                      <input type="checkbox" className="mt-1" name="reviewed" value="yes" required
                        checked={restoreReviewed} onChange={event => setRestoreReviewed(event.target.checked)}
                        disabled={!mayPublish || pending || hasChanges} />
                      I’ve reviewed the rollback. Publish the content from before change #{entry.id}.
                    </label>
                    {hasChanges && <p className="mt-2 text-sm text-secondary">Publish or discard your draft before restoring history.</p>}
                    <button type="submit" disabled={!mayPublish || pending || hasChanges || !restoreReviewed} className={`mt-3 ${button}`}>Publish rollback</button>
                  </form>
                </div>}
              </details>;
            })}
        </section>
      )}
      {hasChanges && <button type="button" disabled={pending} onClick={() => { setBlocks(published); setReviewed(false); }} className="mt-4 text-sm text-secondary underline disabled:opacity-60">Discard local draft</button>}
    </div>
  );
}
