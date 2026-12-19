"use client";

import {
  EditorContent, Extension, Mark, Node, NodeViewWrapper, ReactNodeViewRenderer,
  useEditor, useEditorState, type Editor, type JSONContent, type NodeViewProps,
} from "@tiptap/react";
import { StarterKit } from "@tiptap/starter-kit";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import { Link } from "@tiptap/extension-link";
import { TableKit } from "@tiptap/extension-table";
import {
  Bold, Code2, Highlighter, Italic, Link2, List, ListChecks, ListOrdered, MoreHorizontal,
  Plus, Quote, Redo2, Strikethrough, Table2, Underline, Undo2, X,
} from "lucide-react";
import {
  useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode,
} from "react";
import { MathText } from "@/components/shared/MathText";
import {
  notebookCalloutTones, notebookFormula, notebookHighlights, notebookHref, notebookNoteHref, notebookNoteId,
  notebookSuggestion, type NotebookSuggestion,
} from "./notebookEditing";
import styles from "./NotebookEditor.module.css";

const emptyDocument = { type: "doc", content: [{ type: "paragraph" }] };
type NoteChoice = { id: string; title: string };
export type NotebookEditorProps = {
  noteId: string;
  content: JSONContent;
  /** Change only for a deliberate restore or replacement, not on autosave. */
  contentVersion?: string | number;
  onChange: (content: JSONContent) => void;
  knownNotes?: readonly NoteChoice[];
  onWikiLink?: (noteId: string) => void;
  editable?: boolean;
};

const scriptMark = (name: string, tag: string, excludes: string) => Mark.create({
  name, excludes, parseHTML: () => [{ tag }], renderHTML: () => [tag, 0],
});
const colours = Object.values(notebookHighlights) as string[];
const ink = [["Blue", "#4a9eff"], ["Pink", "#ea8ca8"], ["Gold", "#dccdb2"], ["Green", "#85cea1"]] as const;
const alignments = ["left", "center", "right", "justify"];
const safeInk = (value: unknown) => typeof value === "string" && /^(?:#[\da-f]{3,8}|black|white|transparent|red|blue|green|yellow|orange|purple|pink|gray|grey|teal)$/i.test(value) ? value : null;
const inkMark = Mark.create({
  name: "textStyle",
  addAttributes() {
    return { color: {
      default: null,
      parseHTML: element => safeInk(element.getAttribute("data-notebook-color") ?? element.style.color),
      renderHTML: attributes => {
        const color = safeInk(attributes.color);
        return color ? { "data-notebook-color": color, style: "color: " + color } : {};
      },
    } };
  },
  parseHTML: () => [{ tag: "span[data-notebook-color]" }, { tag: "span[style*='color']" }],
  renderHTML: ({ HTMLAttributes }) => ["span", HTMLAttributes, 0],
});
const alignment = Extension.create({
  name: "notebookAlignment",
  addGlobalAttributes() {
    return [{ types: ["heading", "paragraph"], attributes: { textAlign: {
      default: null,
      parseHTML: element => alignments.includes(element.style.textAlign) ? element.style.textAlign : null,
      renderHTML: ({ textAlign }) => alignments.includes(textAlign) ? { style: "text-align: " + textAlign } : {},
    } } }];
  },
});
const highlight = Mark.create({
  name: "highlight",
  addAttributes() {
    return { color: {
      default: notebookHighlights.yellow,
      parseHTML: element => {
        const value = element.getAttribute("data-color");
        return value && colours.includes(value) ? value : notebookHighlights.yellow;
      },
      renderHTML: ({ color }) => ({ "data-color": colours.includes(color) ? color : notebookHighlights.yellow }),
    } };
  },
  parseHTML: () => [{ tag: "mark" }],
  renderHTML: ({ HTMLAttributes }) => ["mark", HTMLAttributes, 0],
});
const callout = Node.create({
  name: "notebookCallout", group: "block", content: "block+", defining: true,
  addAttributes() {
    const tone = (value: unknown) => notebookCalloutTones.find(option => option === value) ?? "info";
    return { tone: {
      default: "info",
      parseHTML: element => tone(element.getAttribute("data-notebook-callout")),
      renderHTML: attributes => ({ "data-notebook-callout": tone(attributes.tone) }),
    } };
  },
  parseHTML: () => [{ tag: "aside[data-notebook-callout]" }],
  renderHTML: ({ HTMLAttributes }) => ["aside", HTMLAttributes, 0],
});

function MathChip({ node, selected }: NodeViewProps) {
  const formula = notebookFormula(typeof node.attrs.formula === "string" ? node.attrs.formula : "") ?? "";
  return <NodeViewWrapper as="span" className={styles.mathChip} data-selected={selected ? "true" : undefined}
    contentEditable={false} title={formula || "Equation"}>
    {formula ? <MathText text={"\\(" + formula + "\\)"} /> : "Equation"}
  </NodeViewWrapper>;
}
const formulaNode = Node.create({
  name: "notebookMath", group: "inline", inline: true, atom: true, selectable: true,
  addAttributes() {
    return { formula: {
      default: "",
      parseHTML: element => notebookFormula(element.getAttribute("data-notebook-math") ?? ""),
      renderHTML: attributes => ({ "data-notebook-math": notebookFormula(String(attributes.formula ?? "")) ?? "" }),
    } };
  },
  parseHTML: () => [{ tag: "span[data-notebook-math]" }],
  renderHTML: ({ node, HTMLAttributes }) => ["span", HTMLAttributes, notebookFormula(String(node.attrs.formula ?? "")) ?? ""],
  addNodeView: () => ReactNodeViewRenderer(MathChip),
});

const extensions = [
  StarterKit.configure({
    heading: { levels: [1, 2, 3, 4, 5, 6] },
    link: false,
  }),
  Link.extend({
    addAttributes() {
      return {
        ...this.parent?.(),
        target: { default: null, parseHTML: () => null, rendered: false },
        rel: { default: null, parseHTML: () => null, rendered: false },
        class: { default: null, parseHTML: () => null, rendered: false },
      };
    },
  }).configure({
    openOnClick: false, autolink: false, linkOnPaste: true,
    isAllowedUri: (url, defaults) => !!notebookHref(url) && defaults.defaultValidate(url),
    HTMLAttributes: { target: null, rel: "noopener noreferrer", class: null },
  }),
  TaskList, TaskItem.configure({ nested: true }),
  TableKit.configure({ table: { resizable: false, renderWrapper: true } }),
  alignment, inkMark, highlight, scriptMark("superscript", "sup", "subscript"), scriptMark("subscript", "sub", "superscript"),
  callout, formulaNode,
];

type FormKind = "link" | "note" | "math";
type BlockAction = (editor: Editor) => void;
type PaletteOption = { key: string; label: string; description: string; run: () => void };

const blocks: { label: string; description: string; run: BlockAction }[] = [
  { label: "Text", description: "A plain paragraph", run: e => { e.chain().focus().setParagraph().run(); } },
  { label: "Heading 1", description: "Start a new section", run: e => { e.chain().focus().setHeading({ level: 1 }).run(); } },
  { label: "Heading 2", description: "A subheading", run: e => { e.chain().focus().setHeading({ level: 2 }).run(); } },
  { label: "Heading 3", description: "A smaller heading", run: e => { e.chain().focus().setHeading({ level: 3 }).run(); } },
  { label: "Bulleted list", description: "An unordered list", run: e => { e.chain().focus().toggleBulletList().run(); } },
  { label: "Numbered list", description: "A sequence of steps", run: e => { e.chain().focus().toggleOrderedList().run(); } },
  { label: "Checklist", description: "Tick items as you go", run: e => { e.chain().focus().toggleTaskList().run(); } },
  { label: "Quote", description: "Set a passage apart", run: e => { e.chain().focus().toggleBlockquote().run(); } },
  { label: "Code block", description: "Plain text and code", run: e => { e.chain().focus().toggleCodeBlock().run(); } },
  { label: "Table", description: "A three-column grid with a header", run: e => {
    e.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
  } },
  { label: "Callout", description: "Highlight a key idea or reminder", run: e => {
    e.chain().focus().toggleWrap("notebookCallout", { tone: "info" }).run();
  } },
  { label: "Divider", description: "Separate two parts of a note", run: e => { e.chain().focus().setHorizontalRule().run(); } },
];

function Tool({ label, shortcut, pressed, disabled, children, onClick }: {
  label: string; shortcut?: string; pressed?: boolean; disabled?: boolean; children: ReactNode; onClick: () => void;
}) {
  return <button className={styles.tool} type="button" title={shortcut ? label + " (" + shortcut + ")" : label}
    aria-label={label} aria-keyshortcuts={shortcut} aria-pressed={pressed} disabled={disabled}
    onMouseDown={e => e.preventDefault()} onClick={onClick}>{children}</button>;
}

function noteMatches(choices: readonly NoteChoice[], noteId: string, value: string) {
  const words = value.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
  return choices.filter(note => note.id !== noteId && words.every(word => note.title.toLocaleLowerCase().includes(word))).slice(0, 8);
}

function describeEditor(instance: Editor | null, editable: boolean) {
  if (!instance) return null;
  const { selection } = instance.state;
  const { $from } = selection;
  const active = editable && selection.empty && $from.parent.isTextblock && !instance.isActive("codeBlock");
  const prefix = active ? $from.parent.textBetween(0, $from.parentOffset, "\n", "\uFFFC") : "";
  return {
    empty: instance.isEmpty,
    wordCount: instance.getText().trim().split(/\s+/).filter(Boolean).length,
    suggestion: active ? notebookSuggestion(prefix, selection.from) : null,
    heading: Number(instance.getAttributes("heading").level || 0),
    highlight: String(instance.getAttributes("highlight").color ?? ""),
    ink: String(instance.getAttributes("textStyle").color ?? ""),
    alignment: String(instance.getAttributes("heading").textAlign ?? instance.getAttributes("paragraph").textAlign ?? ""),
    bold: instance.isActive("bold"), italic: instance.isActive("italic"), underline: instance.isActive("underline"),
    strike: instance.isActive("strike"), code: instance.isActive("code"), link: instance.isActive("link"),
    bullet: instance.isActive("bulletList"), numbered: instance.isActive("orderedList"), tasks: instance.isActive("taskList"),
    quote: instance.isActive("blockquote"), table: instance.isActive("table"),
    superscript: instance.isActive("superscript"), subscript: instance.isActive("subscript"),
    callout: instance.isActive("notebookCallout") ? String(instance.getAttributes("notebookCallout").tone ?? "info") : "",
    undo: instance.can().undo(), redo: instance.can().redo(),
  };
}

export function NotebookEditor(props: NotebookEditorProps) {
  return <NotebookEditorSession key={JSON.stringify([props.noteId, props.contentVersion])} {...props} />;
}

function NotebookEditorSession({ noteId, content, onChange, knownNotes = [], onWikiLink, editable = true }: NotebookEditorProps) {
  const hintId = useId();
  const paletteId = useId();
  const wrapper = useRef<HTMLDivElement>(null);
  const moreFormatting = useRef<HTMLDetailsElement>(null);
  const suggestionElement = useRef<HTMLDivElement>(null);
  const formField = useRef<HTMLInputElement>(null);
  const [selectionIndex, setSelectionIndex] = useState({ queryKey: "", index: 0 });
  const [dismissed, setDismissed] = useState<string>();
  const [insertOpen, setInsertOpen] = useState(false);
  const [form, setForm] = useState<{ kind: FormKind; value: string; error?: string }>();
  const editor = useEditor({
    extensions, content: content?.type === "doc" ? content : emptyDocument, editable, immediatelyRender: false,
    editorProps: { attributes: {
      class: styles.prose, role: "textbox", "aria-label": "Note body",
      "aria-multiline": "true", "aria-describedby": hintId, spellcheck: "true",
    } },
    onUpdate: ({ editor: instance }) => {
      const { $from, from } = instance.state.selection;
      if (!$from.parent.isTextblock || !notebookSuggestion($from.parent.textBetween(0, $from.parentOffset, "\n", "\uFFFC"), from))
        setDismissed(undefined);
      onChange(instance.getJSON());
    },
  });

  useEffect(() => { editor?.setEditable(editable, false); }, [editor, editable]);
  useEffect(() => { if (form?.kind) formField.current?.focus(); }, [form?.kind]);

  const subscribedState = useEditorState({
    editor,
    selector: ({ editor: instance }) => describeEditor(instance, editable),
  });
  // The editor can first be mounted after hydration before its first transaction.
  const state = subscribedState ?? describeEditor(editor, editable);
  const suggestion = state?.suggestion;
  const queryKey = suggestion ? [suggestion.kind, suggestion.from, suggestion.to, suggestion.query].join(":") : "";
  const showPalette = !!suggestion && queryKey !== dismissed && !form && !insertOpen;
  const paletteRef = showPalette ? suggestion : null;
  useLayoutEffect(() => {
    const origin = wrapper.current;
    const menu = suggestionElement.current;
    if (!editor || !paletteRef || !origin || !menu) return;
    const updatePosition = () => {
      if (editor.isDestroyed) return;
      try {
        const coords = editor.view.coordsAtPos(paletteRef.to);
        const rect = origin.getBoundingClientRect();
        const below = window.innerHeight - coords.bottom;
        const openAbove = below < menu.offsetHeight + 12 && coords.top > below;
        menu.style.left = Math.min(Math.max(coords.left - rect.left, 8), Math.max(8, rect.width - menu.offsetWidth - 8)) + "px";
        menu.style.top = (openAbove
          ? Math.max(0, coords.top - rect.top - menu.offsetHeight - 6) : coords.bottom - rect.top + 6) + "px";
      } catch { /* A replaced document invalidates the old caret position. */ }
    };
    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [editor, paletteRef]);

  function openForm(kind: FormKind, value?: string) {
    if (!editor || !editable) return;
    const stored = kind === "link" ? editor.getAttributes("link").href : kind === "math" ? editor.getAttributes("notebookMath").formula : "";
    setInsertOpen(false);
    setForm({ kind, value: value ?? (typeof stored === "string" ? stored : "") });
  }
  function finishForm() {
    setForm(undefined);
    editor?.commands.focus();
  }
  function insertWiki(id: string, title: string, range?: NotebookSuggestion) {
    if (!editor || !editable) return;
    const link = { type: "link", attrs: { href: notebookNoteHref(id) } };
    const node = { type: "text", text: title, marks: [link] };
    const chain = editor.chain().focus();
    if (range) chain.insertContentAt({ from: range.from, to: range.to }, [node, { type: "text", text: " " }]).run();
    else chain.insertContent([node, { type: "text", text: " " }]).run();
    setForm(undefined);
  }
  function submitFields(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor || !form || !editable) return;
    if (form.kind === "link") {
      const href = notebookHref(form.value);
      if (!href) return setForm({ ...form, error: "Enter a valid https://, http://, mailto: or ElevateU page link." });
      if (editor.state.selection.empty && !editor.isActive("link")) {
        editor.chain().focus().insertContent({ type: "text", text: href, marks: [{ type: "link", attrs: { href } }] }).run();
      } else {
        editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
      }
    }
    if (form.kind === "math") {
      const formula = notebookFormula(form.value);
      if (!formula) return setForm({ ...form, error: "Use a single line of maths, up to 300 characters." });
      editor.chain().focus().insertContent({ type: "notebookMath", attrs: { formula } }).run();
    }
    if (form.kind === "note") {
      const match = noteMatches(knownNotes, noteId, form.value)[0];
      if (match) insertWiki(match.id, match.title);
      return;
    }
    finishForm();
  }

  const entries: PaletteOption[] = !editor || !showPalette ? [] : suggestion.kind === "note"
    ? noteMatches(knownNotes, noteId, suggestion.query).map(note => ({
      key: note.id, label: note.title, description: "Link to note",
      run: () => insertWiki(note.id, note.title, suggestion),
    }))
    : [
      ...blocks.map(block => ({ ...block, openForm: undefined })),
      { label: "Link to note", description: "Connect a page in your notebook", openForm: "note" as const, run: undefined },
      { label: "Web link", description: "Add a URL or a link to ElevateU", openForm: "link" as const, run: undefined },
      { label: "Equation", description: "Add maths with fractions, roots and powers", openForm: "math" as const, run: undefined },
    ].filter(item => (item.label + " " + item.description).toLowerCase().includes(suggestion.query.toLowerCase()))
      .slice(0, 12).map(item => ({
        key: item.label, label: item.label, description: item.description, run: () => {
          editor.chain().focus().deleteRange({ from: suggestion.from, to: suggestion.to }).run();
          if (item.openForm) openForm(item.openForm);
          else item.run?.(editor);
        },
      }));
  const activeIndex = Math.min(selectionIndex.queryKey === queryKey ? selectionIndex.index : 0, Math.max(0, entries.length - 1));
  useEffect(() => {
    const menu = suggestionElement.current;
    const item = menu?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (menu && item) {
      if (item.offsetTop < menu.scrollTop) menu.scrollTop = item.offsetTop;
      else if (item.offsetTop + item.offsetHeight > menu.scrollTop + menu.clientHeight)
        menu.scrollTop = item.offsetTop + item.offsetHeight - menu.clientHeight;
    }
  }, [activeIndex, queryKey, showPalette]);
  useLayoutEffect(() => {
    if (!editor || editor.isDestroyed) return;
    const body = editor.view.dom;
    if (showPalette && entries.length) {
      body.setAttribute("aria-controls", paletteId);
      body.setAttribute("aria-activedescendant", paletteId + "-item-" + activeIndex);
    } else {
      body.removeAttribute("aria-controls");
      body.removeAttribute("aria-activedescendant");
    }
  }, [editor, showPalette, entries.length, activeIndex, paletteId]);

  function handleKeyboard(event: KeyboardEvent<HTMLDivElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Escape" && (form || showPalette || insertOpen || moreFormatting.current?.open)) {
      event.preventDefault();
      event.stopPropagation();
      if (form) finishForm();
      else if (insertOpen) setInsertOpen(false);
      else if (showPalette) setDismissed(queryKey);
      else if (moreFormatting.current) moreFormatting.current.open = false;
      return;
    }
    if (!(event.target instanceof Element) || !event.target.closest('[contenteditable="true"]')) return;
    if (editable && (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault(); event.stopPropagation(); openForm("link"); return;
    }
    if (editable && event.key === "]" && editor?.state.selection.empty) {
      const { $from, from } = editor.state.selection;
      if ($from.parent.isTextblock && !editor.isActive("codeBlock")) {
        const prefix = $from.parent.textBetween(0, $from.parentOffset, "\n", "\uFFFC");
        const match = /\[\[([^\[\]\r\n]{1,180})\]$/.exec(prefix);
        if (match) {
          const title = match[1].trim().toLocaleLowerCase();
          const exact = knownNotes.filter(note => note.id !== noteId && note.title.toLocaleLowerCase() === title);
          if (exact.length === 1) {
            event.preventDefault();
            event.stopPropagation();
            insertWiki(exact[0].id, exact[0].title, { kind: "note", from: from - match[0].length, to: from, query: title });
            return;
          }
        }
      }
    }
    if (!showPalette || !entries.length || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp" || event.key === "Enter") {
      event.preventDefault();
      event.stopPropagation();
      if (event.key === "Enter") entries[activeIndex].run();
      else setSelectionIndex({ queryKey, index: (activeIndex + (event.key === "ArrowDown" ? 1 : -1) + entries.length) % entries.length });
    }
  }

  if (!editor) return <div className={styles.loading} role="status">Opening editor…</div>;
  return <div className={styles.editor} ref={wrapper} onKeyDownCapture={handleKeyboard} onBlur={event => {
    if (queryKey && !event.currentTarget.contains(event.relatedTarget as globalThis.Node | null)) setDismissed(queryKey);
  }}>
    {editable && <div className={styles.toolbar} role="group" aria-label="Note formatting">
      <div className={styles.toolGroup}>
        <Tool label="Undo" disabled={!state?.undo} onClick={() => editor.chain().focus().undo().run()}><Undo2 aria-hidden size={17} /></Tool>
        <Tool label="Redo" disabled={!state?.redo} onClick={() => editor.chain().focus().redo().run()}><Redo2 aria-hidden size={17} /></Tool>
      </div>
      <select className={styles.select} aria-label="Text style" value={state?.heading ?? 0} onChange={event => {
        const level = Number(event.target.value);
        if (level === 1 || level === 2 || level === 3 || level === 4 || level === 5 || level === 6) editor.chain().focus().setHeading({ level }).run();
        else editor.chain().focus().setParagraph().run();
      }}>
        <option value={0}>Paragraph</option>
        <option value={1}>Heading 1</option>
        <option value={2}>Heading 2</option>
        {[3, 4, 5, 6].map(level => <option key={level} value={level}>Heading {level}</option>)}
      </select>
      <div className={styles.toolGroup}>
        <Tool label="Bold" pressed={state?.bold} onClick={() => editor.chain().focus().toggleBold().run()}><Bold aria-hidden size={17} /></Tool>
        <Tool label="Italic" pressed={state?.italic} onClick={() => editor.chain().focus().toggleItalic().run()}><Italic aria-hidden size={17} /></Tool>
        <Tool label="Underline" pressed={state?.underline} onClick={() => editor.chain().focus().toggleUnderline().run()}><Underline aria-hidden size={17} /></Tool>
        <Tool label="Highlight" pressed={!!state?.highlight} onClick={() => editor.chain().focus().toggleMark("highlight").run()}><Highlighter aria-hidden size={17} /></Tool>
        <Tool label="Add web link" shortcut="Control+k" pressed={state?.link} onClick={() => openForm("link")}><Link2 aria-hidden size={17} /></Tool>
      </div>
      <div className={styles.toolGroup}>
        <Tool label="Bulleted list" pressed={state?.bullet} onClick={() => editor.chain().focus().toggleBulletList().run()}><List aria-hidden size={17} /></Tool>
        <Tool label="Numbered list" pressed={state?.numbered} onClick={() => editor.chain().focus().toggleOrderedList().run()}><ListOrdered aria-hidden size={17} /></Tool>
        <Tool label="Checklist" pressed={state?.tasks} onClick={() => editor.chain().focus().toggleTaskList().run()}><ListChecks aria-hidden size={17} /></Tool>
      </div>
      <button className={styles.insertButton} type="button" aria-expanded={insertOpen} onClick={() => {
        setForm(undefined); setInsertOpen(current => !current);
      }}>
        <Plus aria-hidden size={17} /> Insert
      </button>
      <details className={styles.more} ref={moreFormatting}>
        <summary title="More formatting" aria-label="More formatting"><MoreHorizontal aria-hidden size={18} /></summary>
        <div className={styles.morePanel} role="group" aria-label="Additional formatting">
          <Tool label="Strikethrough" pressed={state?.strike} onClick={() => editor.chain().focus().toggleStrike().run()}><Strikethrough aria-hidden size={17} /></Tool>
          <Tool label="Inline code" pressed={state?.code} onClick={() => editor.chain().focus().toggleCode().run()}><Code2 aria-hidden size={17} /></Tool>
          <Tool label="Quote" pressed={state?.quote} onClick={() => editor.chain().focus().toggleBlockquote().run()}><Quote aria-hidden size={17} /></Tool>
          <Tool label="Superscript" pressed={state?.superscript} onClick={() => editor.chain().focus().toggleMark("superscript").run()}>x²</Tool>
          <Tool label="Subscript" pressed={state?.subscript} onClick={() => editor.chain().focus().toggleMark("subscript").run()}>x₂</Tool>
          <Tool label="Clear styling" onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}>Clear</Tool>
          <select className={styles.select} aria-label="Highlight colour" value={state?.highlight || ""} onChange={event => {
            const color = event.target.value;
            const chain = editor.chain().focus();
            if (colours.includes(color)) chain.setMark("highlight", { color }).run();
            else chain.unsetMark("highlight").run();
          }}>
            <option value="">No highlight</option>
            {Object.entries(notebookHighlights).map(([name, color]) => <option key={name} value={color}>{name[0].toUpperCase() + name.slice(1)}</option>)}
          </select>
          <select className={styles.select} aria-label="Text colour" value={state?.ink || ""} onChange={event => {
            const color = event.target.value;
            const chain = editor.chain().focus();
            if (ink.some(([, value]) => value === color)) chain.setMark("textStyle", { color }).run();
            else chain.unsetMark("textStyle").run();
          }}>
            <option value="">Default text colour</option>
            {ink.map(([name, color]) => <option key={name} value={color}>{name}</option>)}
          </select>
          <select className={styles.select} aria-label="Alignment" value={state?.alignment || ""} onChange={event => {
            const value = event.target.value;
            editor.chain().focus().command(({ tr }) => {
              const textAlign = alignments.includes(value) ? value : null;
              tr.doc.nodesBetween(tr.selection.from, tr.selection.to, (node, pos) => {
                if (node.type.name === "paragraph" || node.type.name === "heading")
                  tr.setNodeMarkup(pos, undefined, { ...node.attrs, textAlign });
              });
              return true;
            }).run();
          }}>
            <option value="">Default alignment</option>
            {alignments.map(value => <option key={value} value={value}>{value[0].toUpperCase() + value.slice(1)}</option>)}
          </select>
        </div>
      </details>
    </div>}
    <p id={hintId} className={styles.hint}>{editable ? <>Type <kbd>/</kbd> at the start of a line to insert a block, or <kbd>[[</kbd> to link another note.</> : "Read-only note body."}</p>
    {editable && insertOpen && <div className={styles.insertPanel} role="group" aria-label="Insert in note">
      {[
        ...blocks.filter(item => item.label !== "Text").map(item => ({ label: item.label, run: () => { setInsertOpen(false); item.run(editor); } })),
        { label: "Link to note", run: () => openForm("note") },
        { label: "Web link", run: () => openForm("link") },
        { label: "Equation", run: () => openForm("math") },
      ].map(item => <button key={item.label} className={styles.small} type="button" onMouseDown={event => event.preventDefault()} onClick={item.run}>{item.label}</button>)}
    </div>}
    {editable && form && <form className={styles.inlineForm} onSubmit={submitFields}
      aria-label={form.kind === "note" ? "Link to another note" : form.kind === "math" ? "Edit equation" : "Edit web link"}>
      <label>
        <span>{form.kind === "note" ? "Find a note to link" : form.kind === "math" ? "Equation" : "Link address"}</span>
        <input ref={formField} maxLength={form.kind === "math" ? 300 : form.kind === "note" ? 180 : 1500}
          value={form.value} onChange={event => setForm({ ...form, value: event.target.value, error: undefined })}
          placeholder={form.kind === "note" ? "Search note titles" : form.kind === "math" ? "\\frac{1}{2} + x^2" : "https://…"} />
      </label>
      {form.kind !== "note" && <button type="submit" className={styles.small}>{form.kind === "math" ? "Apply equation" : "Apply link"}</button>}
      {form.kind === "link" && state?.link && <button type="button" className={styles.small} onClick={() => {
        editor.chain().focus().extendMarkRange("link").unsetLink().run(); finishForm();
      }}>Remove link</button>}
      {form.kind === "link" && form.value && notebookHref(form.value) && <a className={styles.small}
        href={notebookHref(form.value)!}
        onClick={event => {
          const id = notebookNoteId(form.value);
          if (id && onWikiLink) { event.preventDefault(); onWikiLink(id); finishForm(); }
        }}>Open link</a>}
      <button className={styles.tool} type="button" aria-label="Close insert form" onClick={finishForm}><X aria-hidden size={17} /></button>
      {form.error && <p className={styles.error} role="alert">{form.error}</p>}
      {form.kind === "math" && notebookFormula(form.value) && <div className={styles.mathPreview} aria-label="Equation preview">
        <span>Preview</span><MathText text={"\\(" + notebookFormula(form.value) + "\\)"} />
      </div>}
      {form.kind === "note" && <ul className={styles.noteChoices}>
        {noteMatches(knownNotes, noteId, form.value).map(note => <li key={note.id}><button type="button" onClick={() => insertWiki(note.id, note.title)}>{note.title}</button></li>)}
        {!noteMatches(knownNotes, noteId, form.value).length && <li className={styles.hint}>No other notes match. Create another note to link to it.</li>}
      </ul>}
    </form>}
    {editable && state?.table && <div className={styles.contextbar} role="group" aria-label="Table editing">
      <span><Table2 aria-hidden size={16} /> Table</span>
      {[
        ["Add row", () => editor.chain().focus().addRowAfter().run()],
        ["Add column", () => editor.chain().focus().addColumnAfter().run()],
        ["Header row", () => editor.chain().focus().toggleHeaderRow().run()],
        ["Delete row", () => editor.chain().focus().deleteRow().run()],
        ["Delete column", () => editor.chain().focus().deleteColumn().run()],
        ["Delete table", () => editor.chain().focus().deleteTable().run()],
      ].map(([label, action]) => <button key={String(label)} className={styles.small} type="button"
        onMouseDown={event => event.preventDefault()} onClick={() => { if (typeof action === "function") action(); }}>{String(label)}</button>)}
    </div>}
    {editable && state?.callout && <div className={styles.contextbar}>
      <label>Callout type <select className={styles.select} value={state.callout} onChange={event => {
        editor.chain().focus().updateAttributes("notebookCallout", { tone: event.target.value }).run();
      }}>
        <option value="info">Key point</option><option value="tip">Remember</option><option value="question">Question</option>
      </select></label>
    </div>}
    <div className={styles.canvas} data-empty={state?.empty && editable ? "true" : undefined} onClick={event => {
      if (!(event.target instanceof Element)) return;
      const link = event.target.closest("a[href]");
      const href = link ? notebookHref(link.getAttribute("href") ?? "") : null;
      if (!link) return;
      if (!href) { event.preventDefault(); return; }
      const id = notebookNoteId(href);
      if (id) {
        if (onWikiLink) { event.preventDefault(); onWikiLink(id); }
        return;
      }
      if (editable && !event.metaKey && !event.ctrlKey) { event.preventDefault(); openForm("link", href); }
    }}>
      {state?.empty && editable && <div className={styles.placeholder} aria-hidden="true">Start writing…</div>}
      <EditorContent editor={editor} />
    </div>
    {showPalette && <div className={styles.palette} ref={suggestionElement}>
      <div className={styles.paletteTitle}>{suggestion.kind === "note" ? "Link a note" : "Insert block"}</div>
      {entries.length ? <div role="listbox" id={paletteId} aria-label={suggestion.kind === "note" ? "Matching notes" : "Matching blocks"}>
        {entries.map((entry, index) => <button key={entry.key} id={paletteId + "-item-" + index} type="button" role="option" tabIndex={-1}
          aria-selected={index === activeIndex}
          onMouseDown={event => event.preventDefault()}
          onMouseEnter={() => setSelectionIndex({ queryKey, index })}
          onClick={entry.run}><strong>{entry.label}</strong><small>{entry.description}</small></button>)}
      </div> : <div className={styles.hint}>No matches. Keep typing or press Escape.</div>}
    </div>}
    <p className={styles.count}>{state?.wordCount ?? 0} {(state?.wordCount ?? 0) === 1 ? "word" : "words"}</p>
  </div>;
}
