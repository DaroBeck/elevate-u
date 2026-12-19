import { closeHistory } from "@tiptap/pm/history";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import type { EditorState } from "@tiptap/pm/state";

export type NotebookTextMatch = { from: number; to: number };
export type NotebookMatchResult = { matches: NotebookTextMatch[]; truncated: boolean };
export const notebookFindLimit = 1500;
export const notebookReplaceLimit = 100_000;

function literalRegex(value: string, matchCase: boolean) {
  return new RegExp(value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), matchCase ? "gu" : "giu");
}

/** Search within contiguous text, including across marks but not across paragraphs or inline atoms. */
export function findNotebookText(
  doc: ProseMirrorNode,
  value: string,
  matchCase = false,
  limit = notebookFindLimit,
): NotebookMatchResult {
  const matches: NotebookTextMatch[] = [];
  if (!value || value.length > 180 || /[\r\n]/.test(value) || limit < 1) return { matches, truncated: false };
  const needle = literalRegex(value, matchCase);
  let truncated = false;
  doc.descendants((block, blockPosition) => {
    if (truncated) return false;
    if (!block.isTextblock) return;
    let run = "";
    let runStart = 0;
    function searchRun() {
      if (!run || truncated) return;
      needle.lastIndex = 0;
      for (const match of run.matchAll(needle)) {
        if (matches.length >= limit) { truncated = true; break; }
        const from = blockPosition + 1 + runStart + match.index;
        matches.push({ from, to: from + match[0].length });
      }
      run = "";
    }
    block.forEach((child, offset) => {
      if (child.isText && child.text) {
        if (!run) runStart = offset;
        run += child.text;
      } else searchRun();
    });
    searchRun();
    return false;
  });
  return { matches, truncated };
}

/** Apply literal text in reverse document order. Bound the document size before changing it. */
export function replaceNotebookMatches(state: EditorState, matches: readonly NotebookTextMatch[], replacement: string) {
  if (!matches.length || replacement.length > 500 || /[\r\n\0]/.test(replacement)) return null;
  let size = state.doc.textContent.length;
  let previousEnd = 0;
  for (const { from, to } of matches) {
    if (from < 1 || to <= from || from < previousEnd || to > state.doc.content.size) return null;
    const start = state.doc.resolve(from);
    const end = state.doc.resolve(to);
    if (!start.sameParent(end) || !start.parent.isTextblock) return null;
    let onlyText = true;
    state.doc.nodesBetween(from, to, node => {
      if (node.isInline && !node.isText) onlyText = false;
    });
    if (!onlyText) return null;
    size += replacement.length - (to - from);
    previousEnd = to;
  }
  if (size > notebookReplaceLimit) return null;
  const tr = closeHistory(state.tr);
  for (const { from, to } of [...matches].reverse()) {
    if (replacement) {
      // Deliberately preserve the formatting of the match's first character rather than injecting markup.
      const marks = state.doc.resolve(from).nodeAfter?.marks ?? [];
      tr.replaceWith(from, to, state.schema.text(replacement, marks));
    } else tr.delete(from, to);
  }
  return tr.docChanged ? tr : null;
}
