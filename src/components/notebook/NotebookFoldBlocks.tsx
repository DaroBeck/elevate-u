"use client";

import { Node, NodeViewContent, NodeViewWrapper, ReactNodeViewRenderer, type NodeViewProps } from "@tiptap/react";
import { NodeSelection } from "@tiptap/pm/state";
import { ChevronRight, CircleHelp, Info, Lightbulb, Pencil, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { notebookCalloutTones, notebookToggleTitle } from "./notebookEditing";
import { notebookRevealEvent } from "./notebookFindHighlight";
import styles from "./NotebookEditor.module.css";

const toneLabels = { info: "Key point", tip: "Remember", question: "Question" } as const;
const toneIcons = { info: Info, tip: Lightbulb, question: CircleHelp };
const safeTone = (value: unknown) => notebookCalloutTones.find(option => option === value) ?? "info";

function CalloutNodeView({ node }: NodeViewProps) {
  const tone = safeTone(node.attrs.tone);
  const Icon = toneIcons[tone];
  return <NodeViewWrapper as="aside" data-notebook-callout={tone} className={styles.callout}>
    <div className={styles.calloutTitle} contentEditable={false}><Icon aria-hidden size={16} />{toneLabels[tone]}</div>
    <NodeViewContent className={styles.calloutBody} />
  </NodeViewWrapper>;
}

export const notebookCallout = Node.create({
  name: "notebookCallout", group: "block", content: "block+", defining: true,
  addAttributes() {
    return { tone: {
      default: "info",
      parseHTML: element => safeTone(element.getAttribute("data-notebook-callout")),
      renderHTML: ({ tone }) => ({ "data-notebook-callout": safeTone(tone) }),
    } };
  },
  parseHTML: () => [{ tag: "aside[data-notebook-callout]" }],
  renderHTML: ({ HTMLAttributes }) => ["aside", HTMLAttributes, 0],
  addNodeView: () => ReactNodeViewRenderer(CalloutNodeView),
});

function ToggleNodeView({ node, editor, getPos, updateAttributes, selected }: NodeViewProps) {
  const bodyId = useId();
  const input = useRef<HTMLInputElement>(null);
  const labelButton = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(true);
  const [draft, setDraft] = useState<string>();
  const title = notebookToggleTitle(node.attrs.title);

  const renaming = draft !== undefined;
  useEffect(() => {
    if (renaming) input.current?.focus();
  }, [renaming]);

  useEffect(() => {
    function reveal(event: Event) {
      const pos = getPos();
      const target = (event as CustomEvent<number>).detail;
      if (typeof pos === "number" && target > pos && target < pos + node.nodeSize) setOpen(true);
    }
    const view = editor.view.dom;
    view.addEventListener(notebookRevealEvent, reveal);
    return () => view.removeEventListener(notebookRevealEvent, reveal);
  }, [editor, getPos, node.nodeSize]);

  function closeRename() {
    setDraft(undefined);
    labelButton.current?.focus();
  }
  function toggleOpen() {
    if (open) {
      const pos = getPos();
      const { state, view } = editor;
      const { from, to } = state.selection;
      if (typeof pos === "number" && from > pos && to < pos + node.nodeSize) {
        view.dispatch(state.tr.setSelection(NodeSelection.create(state.doc, pos)));
      }
    }
    setOpen(value => !value);
  }
  return <NodeViewWrapper className={styles.toggle} data-notebook-toggle={title} data-selected={selected ? "true" : undefined}>
    <div contentEditable={false} className={styles.toggleHeader}>
      <button ref={labelButton} className={styles.toggleLabel} type="button" aria-expanded={open} aria-controls={bodyId}
        onClick={toggleOpen}>
        <ChevronRight size={18} aria-hidden data-open={open ? "true" : "false"} /><span>{title}</span>
      </button>
      {editor.isEditable && draft === undefined && <button className={styles.tool} type="button" aria-label={"Rename toggle: " + title}
        onClick={() => setDraft(title)}><Pencil size={15} aria-hidden /></button>}
      {editor.isEditable && draft !== undefined && <form className={styles.toggleRename} onSubmit={event => {
        event.preventDefault(); updateAttributes({ title: notebookToggleTitle(draft) }); closeRename();
      }} onKeyDown={event => { if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); closeRename(); } }}>
        <label><span>Toggle title</span><input ref={input} maxLength={120} value={draft} onChange={event => setDraft(event.target.value)} /></label>
        <button className={styles.small} type="submit">Save title</button>
        <button className={styles.tool} type="button" aria-label="Cancel renaming toggle" onClick={closeRename}><X aria-hidden size={15} /></button>
      </form>}
    </div>
    <div id={bodyId} className={styles.toggleBody} hidden={!open}>
      <NodeViewContent data-notebook-toggle-content="" />
    </div>
  </NodeViewWrapper>;
}

export const notebookToggle = Node.create({
  name: "notebookToggle", group: "block", content: "block+", defining: true, isolating: true, selectable: true,
  addAttributes() {
    return { title: {
      default: "Details",
      parseHTML: element => notebookToggleTitle(element.getAttribute("data-notebook-toggle")),
      renderHTML: attributes => ({ "data-notebook-toggle": notebookToggleTitle(attributes.title) }),
    } };
  },
  parseHTML: () => [{ tag: "details[data-notebook-toggle]", contentElement: "[data-notebook-toggle-content]" }],
  renderHTML: ({ node, HTMLAttributes }) => [
    "details", { ...HTMLAttributes, open: "" }, ["summary", notebookToggleTitle(node.attrs.title)],
    ["div", { "data-notebook-toggle-content": "" }, 0],
  ],
  addNodeView: () => ReactNodeViewRenderer(ToggleNodeView),
});
