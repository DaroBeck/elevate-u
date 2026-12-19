export const notebookHighlights = {
  yellow: "#fde68a", green: "#bbf7d0", blue: "#bae6fd", pink: "#fbcfe8",
} as const;
export const notebookCalloutTones = ["info", "tip", "question"] as const;

export type NotebookSuggestion = {
  kind: "block" | "note";
  from: number;
  to: number;
  query: string;
};

/** Only a slash at the start of a block opens the palette; prose like "12/3" does not. */
export function notebookSuggestion(prefix: string, position: number): NotebookSuggestion | null {
  const wiki = /\[\[([^\[\]\r\n]{0,180})$/.exec(prefix);
  const slash = /^\s*(\/([\p{L}\p{N} -]{0,40}))$/u.exec(prefix);
  if (wiki) return { kind: "note", from: position - wiki[0].length, to: position, query: wiki[1].trim() };
  if (slash) return { kind: "block", from: position - slash[1].length, to: position, query: slash[2].trim() };
  return null;
}

export function notebookHref(input: string, origin=typeof location!=="undefined"?location.origin:undefined): string | null {
  const value = input.trim();
  if (!value || value.length > 1500 || /[\x00-\x20\x7f\\]/.test(value) || /%(?:0[0-9a-f]|1[0-9a-f]|7f)/i.test(value) || /^\/\//.test(value)) return null;
  if (/^\/(?!\/)/.test(value)) return value;
  try {
    const url = new URL(value);
    if (url.protocol === "http:" || url.protocol === "https:") {
      if (url.username || url.password) return null;
      if (origin&&url.origin===origin&&url.pathname==="/hub"&&url.searchParams.get("view")==="notebook"&&/^[a-zA-Z0-9_-]{1,100}$/.test(url.searchParams.get("noteId")??"")) return url.pathname+url.search;
      return url.href;
    }
    if (url.protocol === "mailto:" && /^[^@?/#]+@[^@?/#]+$/.test(url.pathname) && !url.search && !url.hash) return url.href;
  } catch {
    return null;
  }
  return null;
}

export function notebookNoteHref(id: string) {
  return "/hub?view=notebook&noteId=" + encodeURIComponent(id);
}

export function notebookNoteId(href: string): string | null {
  if (!href.startsWith("/hub?") || !notebookHref(href)) return null;
  const params = new URLSearchParams(href.slice(5));
  return params.get("view") === "notebook" ? params.get("noteId") : null;
}

export function notebookFormula(input: string): string | null {
  const value = input.trim().replace(/^\\\((.+)\\\)$/, "$1");
  return value && value.length <= 300 && !/[\n\r\x00-\x08]/.test(value) ? value : null;
}

export const notebookFontSizes = ["12px", "14px", "16px", "18px", "20px", "24px", "28px", "32px"] as const;
export const notebookFontFamilies = ["Sans serif", "Serif", "Monospace"] as const;
export function notebookFontSize(input: unknown) {
  return notebookFontSizes.find(value => value === input) ?? null;
}
export function notebookFontFamily(input: unknown) {
  return notebookFontFamilies.find(value => value === input) ?? null;
}
export function notebookToggleTitle(input: unknown) {
  return typeof input === "string" ? input.replace(/\s+/g, " ").trim().slice(0, 120) || "Details" : "Details";
}

/** Reopen any collapsed ancestors before an outside control jumps to a heading. */
export function revealNotebookToggleAncestors(target: Element) {
  for (let ancestor = target.parentElement; ancestor; ancestor = ancestor.parentElement) {
    if (!ancestor.hasAttribute("data-notebook-toggle")) continue;
    ancestor.querySelector<HTMLButtonElement>(':scope > [contenteditable="false"] > button[aria-expanded="false"]')?.click();
  }
}
