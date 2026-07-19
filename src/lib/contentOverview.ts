// Client-safe types + helpers for the structured "Content Overview" blocks.
// No server-only imports here so both the editor (client) and the public
// renderer can use them.

export type BlockSize = "sm" | "md" | "lg" | "full";
export type HeadingSize = "sm" | "md" | "lg";

export type Block =
  | { id: string; type: "heading"; text: string; size: HeadingSize; color?: string }
  // `html` holds rich text (bold/underline/font/size/colour) from the editor.
  | { id: string; type: "text"; html: string }
  | { id: string; type: "image"; url: string; alt: string; size: BlockSize }
  | { id: string; type: "embed"; url: string; size: BlockSize };

export type BlockType = Block["type"];

export const BLOCK_LABELS: Record<BlockType, string> = {
  heading: "Title",
  text: "Description",
  image: "Image",
  embed: "Embed",
};

export const SIZE_LABELS: Record<BlockSize, string> = {
  sm: "Small",
  md: "Medium",
  lg: "Large",
  full: "Full width",
};

export const HEADING_SIZE_LABELS: Record<HeadingSize, string> = {
  sm: "Small",
  md: "Medium",
  lg: "Large",
};

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\n/g, "<br />");
}

let idCounter = 0;
function nextId() {
  idCounter += 1;
  return `b${Date.now().toString(36)}${idCounter}`;
}

// A fresh, empty block of the given type.
export function makeBlock(type: BlockType): Block {
  const id = nextId();
  switch (type) {
    case "heading":
      return { id, type: "heading", text: "", size: "md" };
    case "text":
      return { id, type: "text", html: "" };
    case "image":
      return { id, type: "image", url: "", alt: "", size: "md" };
    case "embed":
      return { id, type: "embed", url: "", size: "md" };
  }
}

// Safely coerce stored JSON into a Block[] (drops anything malformed).
export function parseBlocks(value: unknown): Block[] {
  if (!Array.isArray(value)) return [];
  const out: Block[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== "object") continue;
    const b = raw as Record<string, unknown>;
    const id = typeof b.id === "string" ? b.id : nextId();
    if (b.type === "heading") {
      out.push({
        id,
        type: "heading",
        text: String(b.text ?? ""),
        size: (["sm", "md", "lg"].includes(b.size as string)
          ? b.size
          : "md") as HeadingSize,
        ...(typeof b.color === "string" && b.color ? { color: b.color } : {}),
      });
    } else if (b.type === "text") {
      // Prefer rich `html`; fall back to escaping any legacy plain `text`.
      const html =
        typeof b.html === "string"
          ? b.html
          : typeof b.text === "string"
            ? escapeHtml(b.text)
            : "";
      out.push({ id, type: "text", html });
    } else if (b.type === "image") {
      out.push({
        id,
        type: "image",
        url: String(b.url ?? ""),
        alt: String(b.alt ?? ""),
        size: (["sm", "md", "lg", "full"].includes(b.size as string)
          ? b.size
          : "md") as BlockSize,
      });
    } else if (b.type === "embed") {
      out.push({
        id,
        type: "embed",
        url: String(b.url ?? ""),
        size: (["sm", "md", "lg", "full"].includes(b.size as string)
          ? b.size
          : "md") as BlockSize,
      });
    }
  }
  return out;
}
