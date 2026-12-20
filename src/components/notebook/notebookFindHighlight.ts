import { Extension, type Editor } from "@tiptap/react";
import { Plugin, PluginKey, TextSelection } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import type { NotebookTextMatch } from "./notebookFindEngine";

export const notebookRevealEvent = "elevateu:notebook-reveal";

type FindState = { matches: readonly NotebookTextMatch[]; active?: NotebookTextMatch };
const highlightKey = new PluginKey<DecorationSet>("notebookFindHighlight");

export const notebookFindHighlight = Extension.create({
  name: "notebookFindHighlight",
  addProseMirrorPlugins() {
    return [new Plugin({
      key: highlightKey,
      state: {
        init: () => DecorationSet.empty,
        apply(tr, decorations) {
          const next = tr.getMeta(highlightKey) as FindState | undefined;
          if (!next) return decorations.map(tr.mapping, tr.doc);
          return DecorationSet.create(tr.doc, next.matches.filter(range => range.from >= 0 && range.to <= tr.doc.content.size)
            .map(range => Decoration.inline(range.from, range.to, {
              "data-notebook-match": range.from === next.active?.from && range.to === next.active.to ? "active" : "match",
            })));
        },
      },
      props: { decorations: state => highlightKey.getState(state) ?? null },
    })];
  },
});

export function highlightNotebookFind(editor: Editor, matches: readonly NotebookTextMatch[], active?: NotebookTextMatch) {
  if (!editor.isDestroyed) editor.view.dispatch(editor.state.tr.setMeta(highlightKey, { matches, active }));
}

export function revealNotebookFind(editor: Editor, range: NotebookTextMatch) {
  if (editor.isDestroyed || range.to > editor.state.doc.content.size) return;
  const { view, state } = editor;
  view.dom.dispatchEvent(new CustomEvent<number>(notebookRevealEvent, { detail: range.from }));
  view.dispatch(state.tr.setSelection(TextSelection.create(state.doc, range.from, range.to)));
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (editor.isDestroyed || range.from > editor.state.doc.content.size) return;
    const position = editor.view.domAtPos(range.from).node;
    (position instanceof Element ? position : position.parentElement)?.scrollIntoView({ block: "center", inline: "nearest" });
  }));
}
