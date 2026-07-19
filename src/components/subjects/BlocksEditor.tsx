"use client";

import {
  ArrowDown,
  ArrowUp,
  Heading,
  ImagePlus,
  Monitor,
  Text,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import {
  BLOCK_LABELS,
  HEADING_SIZE_LABELS,
  SIZE_LABELS,
  makeBlock,
  type Block,
  type BlockType,
} from "@/lib/contentOverview";
import { RichTextEditor } from "@/app/staff/content-overview/RichTextEditor";
import { uploadContentImage } from "@/app/staff/actions";

const field =
  "w-full rounded-lg border border-white/15 bg-primary px-3 py-2 text-sm text-foreground placeholder:text-secondary/70 focus:border-accent focus:outline-none";
const selectClass =
  "rounded-lg border border-white/15 bg-primary px-2 py-1.5 text-xs text-foreground";

const addButtons: { type: BlockType; icon: typeof Heading }[] = [
  { type: "heading", icon: Heading },
  { type: "text", icon: Text },
  { type: "image", icon: ImagePlus },
  { type: "embed", icon: Monitor },
];

// Controlled rich-content editor: a toolbar to add Title / Description / Image /
// Embed blocks and per-block fields. Reused by Content Overview and by each
// Subject Mastery page. Images upload to R2 via uploadContentImage.
export function BlocksEditor({
  blocks,
  onChange,
  level,
  subjectSlug,
  boardCode,
  emptyHint = "No content yet — add a title, description, image or embed above.",
}: {
  blocks: Block[];
  onChange: (blocks: Block[]) => void;
  level: string;
  subjectSlug: string;
  boardCode: string;
  emptyHint?: string;
}) {
  function patch(id: string, changes: Record<string, unknown>) {
    onChange(blocks.map((b) => (b.id === id ? ({ ...b, ...changes } as Block) : b)));
  }
  function remove(id: string) {
    onChange(blocks.filter((b) => b.id !== id));
  }
  function move(id: string, dir: -1 | 1) {
    const i = blocks.findIndex((b) => b.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= blocks.length) return;
    const next = [...blocks];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {addButtons.map(({ type, icon: Icon }) => (
          <button
            key={type}
            type="button"
            onClick={() => onChange([...blocks, makeBlock(type)])}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-xs font-semibold text-secondary hover:border-accent hover:text-accent transition-colors"
          >
            <Icon className="size-3.5" aria-hidden="true" /> Add {BLOCK_LABELS[type]}
          </button>
        ))}
      </div>

      <div className="mt-3 space-y-3">
        {blocks.length === 0 && (
          <p className="rounded-xl border border-white/10 bg-white/5 px-4 py-6 text-center text-sm text-secondary">
            {emptyHint}
          </p>
        )}
        {blocks.map((block, i) => (
          <div
            key={block.id}
            className="rounded-2xl border border-white/10 bg-white/5 p-4"
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-accent">
                {BLOCK_LABELS[block.type]}
              </span>
              <div className="flex items-center gap-1">
                <IconBtn label="Move up" disabled={i === 0} onClick={() => move(block.id, -1)}>
                  <ArrowUp className="size-4" aria-hidden="true" />
                </IconBtn>
                <IconBtn
                  label="Move down"
                  disabled={i === blocks.length - 1}
                  onClick={() => move(block.id, 1)}
                >
                  <ArrowDown className="size-4" aria-hidden="true" />
                </IconBtn>
                <IconBtn label="Remove" onClick={() => remove(block.id)} danger>
                  <Trash2 className="size-4" aria-hidden="true" />
                </IconBtn>
              </div>
            </div>
            <BlockFields
              block={block}
              onPatch={(c) => patch(block.id, c)}
              level={level}
              subjectSlug={subjectSlug}
              boardCode={boardCode}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export function BlockFields({
  block,
  onPatch,
  level,
  subjectSlug,
  boardCode,
}: {
  block: Block;
  onPatch: (changes: Record<string, unknown>) => void;
  level: string;
  subjectSlug: string;
  boardCode: string;
}) {
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState("");

  async function onPickImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    setUploadMsg("");
    const fd = new FormData();
    fd.set("file", file);
    fd.set("level", level);
    fd.set("subjectSlug", subjectSlug);
    fd.set("boardCode", boardCode);
    const res = await uploadContentImage(fd);
    setUploading(false);
    if (res.ok && res.url) {
      onPatch({ url: res.url });
      setUploadMsg("Uploaded.");
    } else {
      setUploadMsg(res.message);
    }
  }

  if (block.type === "heading") {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <input value={block.text} onChange={(e) => onPatch({ text: e.target.value })} placeholder="Title text" className={`${field} min-w-[12rem] flex-1`} />
        <label className="flex items-center gap-2 text-xs text-secondary">
          Size
          <select value={block.size} onChange={(e) => onPatch({ size: e.target.value })} className={selectClass}>
            {Object.entries(HEADING_SIZE_LABELS).map(([v, label]) => (
              <option key={v} value={v}>{label}</option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2 text-xs text-secondary">
          Colour
          <input type="color" value={block.color ?? "#e6e6f0"} onChange={(e) => onPatch({ color: e.target.value })} className="h-6 w-8 cursor-pointer rounded border border-white/15 bg-transparent p-0.5" />
          {block.color && (
            <button type="button" onClick={() => onPatch({ color: undefined })} className="text-secondary/70 hover:text-foreground">reset</button>
          )}
        </label>
      </div>
    );
  }

  if (block.type === "text") {
    return <RichTextEditor html={block.html} onChange={(v) => onPatch({ html: v })} />;
  }

  if (block.type === "image") {
    return (
      <div className="space-y-2">
        <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
          <input value={block.url} onChange={(e) => onPatch({ url: e.target.value })} placeholder="Image URL (or upload →)" className={field} />
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold text-secondary hover:border-accent hover:text-accent transition-colors">
            <ImagePlus className="size-3.5" aria-hidden="true" />
            {uploading ? "Uploading…" : "Upload"}
            <input type="file" accept="image/*" onChange={onPickImage} disabled={uploading} className="hidden" />
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input value={block.alt} onChange={(e) => onPatch({ alt: e.target.value })} placeholder="Alt text (accessibility)" className={`${field} sm:max-w-xs`} />
          <label className="flex items-center gap-2 text-xs text-secondary">
            Size
            <select value={block.size} onChange={(e) => onPatch({ size: e.target.value })} className={selectClass}>
              {Object.entries(SIZE_LABELS).map(([v, label]) => (
                <option key={v} value={v}>{label}</option>
              ))}
            </select>
          </label>
          {uploadMsg && <span className="text-xs text-secondary">{uploadMsg}</span>}
        </div>
      </div>
    );
  }

  // embed
  return (
    <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
      <input value={block.url} onChange={(e) => onPatch({ url: e.target.value })} placeholder="Embed URL (YouTube, Drive, etc.)" className={field} />
      <label className="flex items-center gap-2 text-xs text-secondary">
        Size
        <select value={block.size} onChange={(e) => onPatch({ size: e.target.value })} className={selectClass}>
          {Object.entries(SIZE_LABELS).map(([v, label]) => (
            <option key={v} value={v}>{label}</option>
          ))}
        </select>
      </label>
    </div>
  );
}

function IconBtn({
  label,
  onClick,
  disabled,
  danger,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={`rounded-full p-1.5 text-secondary transition-colors disabled:opacity-30 ${
        danger ? "hover:bg-red-400/10 hover:text-red-400" : "hover:bg-white/10 hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );
}
