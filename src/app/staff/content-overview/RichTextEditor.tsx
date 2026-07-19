"use client";

import { TextStyleKit } from "@tiptap/extension-text-style";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import { StarterKit } from "@tiptap/starter-kit";
import {
  Bold,
  Italic,
  List,
  ListOrdered,
  Underline as UnderlineIcon,
} from "lucide-react";

const FONTS = [
  { label: "Font", value: "" },
  { label: "Sans", value: "Arial, Helvetica, sans-serif" },
  { label: "Serif", value: "Georgia, 'Times New Roman', serif" },
  { label: "Mono", value: "'Courier New', monospace" },
];

const SIZES = [
  { label: "Size", value: "" },
  { label: "Small", value: "14px" },
  { label: "Normal", value: "16px" },
  { label: "Large", value: "20px" },
  { label: "X-Large", value: "28px" },
];

const selectClass =
  "rounded border border-white/15 bg-primary px-1.5 py-1 text-xs text-foreground";

// Content styling shared by the editable surface and the public renderer.
const proseClass =
  "text-sm leading-relaxed text-foreground focus:outline-none [&_a]:text-accent [&_a]:underline [&_h1]:mt-2 [&_h1]:text-xl [&_h1]:font-bold [&_h2]:mt-2 [&_h2]:text-lg [&_h2]:font-bold [&_h3]:mt-2 [&_h3]:font-semibold [&_li]:my-0.5 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-2 [&_strong]:font-semibold [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5";

// Dedicated rich-text editor (TipTap / ProseMirror). Bold, italic, underline,
// lists, font family, font size and colour today — and easy to extend with
// tables, alignment, images, etc. later. Stores HTML.
export function RichTextEditor({
  html,
  onChange,
}: {
  html: string;
  onChange: (value: string) => void;
}) {
  const editor = useEditor({
    extensions: [StarterKit, TextStyleKit],
    content: html,
    // Required under Next SSR to avoid a hydration mismatch.
    immediatelyRender: false,
    editorProps: {
      attributes: { class: `min-h-[6rem] px-3 py-2 ${proseClass}` },
    },
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
  });

  const active = useEditorState({
    editor,
    selector: ({ editor }) => ({
      bold: editor?.isActive("bold") ?? false,
      italic: editor?.isActive("italic") ?? false,
      underline: editor?.isActive("underline") ?? false,
      bulletList: editor?.isActive("bulletList") ?? false,
      orderedList: editor?.isActive("orderedList") ?? false,
    }),
  });

  if (!editor) {
    return (
      <div className="min-h-[8.5rem] rounded-lg border border-white/15 bg-primary" />
    );
  }

  return (
    <div className="rounded-lg border border-white/15 bg-primary">
      <div className="flex flex-wrap items-center gap-1 border-b border-white/10 px-2 py-1.5">
        <ToolBtn
          label="Bold"
          activeState={active?.bold}
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          <Bold className="size-4" aria-hidden="true" />
        </ToolBtn>
        <ToolBtn
          label="Italic"
          activeState={active?.italic}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        >
          <Italic className="size-4" aria-hidden="true" />
        </ToolBtn>
        <ToolBtn
          label="Underline"
          activeState={active?.underline}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
        >
          <UnderlineIcon className="size-4" aria-hidden="true" />
        </ToolBtn>
        <ToolBtn
          label="Bullet list"
          activeState={active?.bulletList}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          <List className="size-4" aria-hidden="true" />
        </ToolBtn>
        <ToolBtn
          label="Numbered list"
          activeState={active?.orderedList}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered className="size-4" aria-hidden="true" />
        </ToolBtn>

        <select
          aria-label="Font"
          className={selectClass}
          value=""
          onChange={(e) => {
            if (e.target.value) {
              editor.chain().focus().setFontFamily(e.target.value).run();
            } else {
              editor.chain().focus().unsetFontFamily().run();
            }
            e.currentTarget.selectedIndex = 0;
          }}
        >
          {FONTS.map((f) => (
            <option key={f.label} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Font size"
          className={selectClass}
          value=""
          onChange={(e) => {
            if (e.target.value) {
              editor.chain().focus().setFontSize(e.target.value).run();
            } else {
              editor.chain().focus().unsetFontSize().run();
            }
            e.currentTarget.selectedIndex = 0;
          }}
        >
          {SIZES.map((s) => (
            <option key={s.label} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>

        <label
          className="flex cursor-pointer items-center gap-1 rounded border border-white/15 px-1.5 py-1 text-xs text-secondary"
          title="Text colour"
        >
          <span className="size-3.5 rounded-full border border-white/20 bg-gradient-to-br from-red-400 via-green-400 to-blue-400" />
          Colour
          <input
            type="color"
            aria-label="Text colour"
            onChange={(e) =>
              editor.chain().focus().setColor(e.target.value).run()
            }
            className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
          />
        </label>
        <button
          type="button"
          onClick={() => editor.chain().focus().unsetColor().run()}
          className="rounded px-1.5 py-1 text-xs text-secondary/70 hover:text-foreground transition-colors"
        >
          Clear colour
        </button>
      </div>

      <EditorContent editor={editor} />
    </div>
  );
}

function ToolBtn({
  label,
  activeState,
  onClick,
  children,
}: {
  label: string;
  activeState?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={activeState}
      title={label}
      onClick={onClick}
      className={`rounded p-1.5 transition-colors ${
        activeState
          ? "bg-accent/20 text-accent"
          : "text-secondary hover:bg-white/10 hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );
}
