import { notebookSourceReference, sanitizeNotebookSources } from "./notebookSources";
import { notebookPdfNoteHref, readNotebookPdfNoteHref } from "./notebookPdfMarks";
import type { JSONContent } from "@tiptap/core";
import {
  NOTEBOOK_LIMITS, defaultGeneralNotebookSectionId, notebookBlankContent, notebookNewId, notebookWikiHref, notebookWikiId, safeNotebookHref,
  sanitizeNotebookContent, validateNotebookState, type NotebookNote, type NotebookState,
} from "./notebook";

const backupKind = "elevateu.notebook.backup";
const backupLimit = 5_000_000;
// UTF-8 may take three bytes per stored UTF-16 code unit (e.g. CJK text).
export const notebookJsonBackupFileLimit = 16_000_000;
const markdownLimit = 300_000;
export type NotebookBackupResult = {ok:true;state:NotebookState} | {ok:false;error:string};
export type NotebookMarkdownImport = {ok:true;title:string;content:JSONContent} | {ok:false;error:string};
export const exportNotebookBackup = (state: NotebookState, now = Date.now(), pretty = true): string =>
  JSON.stringify({ kind: backupKind, exportedAt: now, state }, null, pretty ? 2 : 0);

export function parseNotebookBackup(text: string): NotebookBackupResult {
  if (!text.trim()) return { ok: false, error: "Choose a non-empty Notebook backup." };
  if (text.length > backupLimit * 2) return { ok: false, error: "This file is too large to import as one backup." };
  try {
    const data = JSON.parse(text);
    if (data?.kind !== backupKind && data?.version !== 1) return { ok: false, error: "Choose an ElevateU Notebook backup (.json)." };
    const state = validateNotebookState(data?.kind === backupKind ? data.state : data);
    return state ? { ok: true, state } : { ok: false, error: "This backup has invalid or unsupported notes. Nothing was imported." };
  } catch { return { ok: false, error: "That file isn’t readable JSON. Nothing was imported." }; }
}

function remapContent(content: JSONContent, ids: Map<string, string>): JSONContent {
  const mapped = { ...content };
  if (content.content) mapped.content = content.content.map(child => remapContent(child, ids));
  if (content.marks) mapped.marks = content.marks.flatMap(mark => {
    if (mark.type !== "link") return [mark];
    const old = notebookWikiId(mark.attrs?.href);
    if (!old) return [mark];
    const id = ids.get(old);
    if (!id) return [];
    const rawHref=String(mark.attrs?.href??"");
    const target=readNotebookPdfNoteHref(new URLSearchParams(rawHref.slice(rawHref.indexOf("?")+1)),old);
    const href=target?notebookPdfNoteHref(id,target.attachmentId,target.page):null;
    return [{ ...mark, attrs: { ...mark.attrs, href: href??notebookWikiHref(id) } }];
  });
  return mapped;
}
export function mergeNotebookBackup(state: NotebookState, incoming: NotebookState) {
  const imported = { notebooks: 0, sections: 0, notes: 0 };
  const fits = (["notebooks", "sections", "notes"] as const).every(group => state[group].length + incoming[group].length <= NOTEBOOK_LIMITS[group]);
  if (!fits) return { state, imported, noteIds: new Map<string,string>(), bookIds: new Map<string,string>(), error: "This would exceed Notebook’s limits. No pages were added." };
  const ids = new Map(incoming.notes.map(note => [note.id, notebookNewId()]));
  const sections = new Map(incoming.sections.map(section => [section.id, notebookNewId()]));
  const notebooks = new Map(incoming.notebooks.map(notebook => [notebook.id, notebookNewId()]));
  const copiedNotebooks = incoming.notebooks.map(notebook => ({ ...notebook, id: notebooks.get(notebook.id)! }));
  const boundCourses = new Set(state.sections.map(section => section.coursePath).filter(Boolean));
  let hasGeneral = state.sections.some(section => section.purpose === "general" || section.id === defaultGeneralNotebookSectionId);
  const copiedSections = incoming.sections.map(section => {
    const copy = { ...section, id: sections.get(section.id)!, notebookId: notebooks.get(section.notebookId)! };
    if (copy.coursePath) {
      if (boundCourses.has(copy.coursePath)) {
        copy.restoredCoursePath = copy.coursePath;
        delete copy.coursePath;
      }
      else boundCourses.add(copy.coursePath);
    }
    if (copy.purpose === "general" || section.id === defaultGeneralNotebookSectionId) {
      if (hasGeneral) delete copy.purpose;
      else { copy.purpose = "general"; hasGeneral = true; }
    }
    return copy;
  });
  const copiedNotes = incoming.notes.map(note => ({
    ...note, id: ids.get(note.id)!, sectionId: sections.get(note.sectionId)!,
    ...(note.parentId ? { parentId: ids.get(note.parentId) } : {}),
    ...(note.archivedWith ? { archivedWith: ids.get(note.archivedWith) } : {}),
    links: note.links.map(id => ids.get(id)).filter((id): id is string => Boolean(id)),
    content: remapContent(note.content, ids),
    ...(note.versions ? { versions: note.versions.map(v => ({ ...v, id: notebookNewId(), content: remapContent(v.content, ids) })) } : {}),
  }));
  return {
    state: { ...state, notebooks: [...state.notebooks, ...copiedNotebooks], sections: [...state.sections, ...copiedSections], notes: [...state.notes, ...copiedNotes] },
    imported: { notebooks: copiedNotebooks.length, sections: copiedSections.length, notes: copiedNotes.length },
    noteIds: ids,
    bookIds: notebooks,
  };
}

function escapeInline(value: string) {
  return value.replace(/[\\`*_{}[\]<>]/g, "\\$&");
}
const safeCode = (value: string) => {
  const longest = (value.match(/`+/g) ?? []).reduce((max, run) => Math.max(max, run.length), 0);
  return "`".repeat(longest + 1);
};
function asInline(node: JSONContent, titleById: Map<string, string>): string {
  if (node.type === "hardBreak") return "  \n";
  if (node.type === "notebookMath" || node.type === "inlineMath") return "$" + String(node.attrs?.formula ?? node.attrs?.latex ?? "").replace(/[\r\n]/g, " ") + "$";
  if (node.type !== "text") return (node.content ?? []).map(child => asInline(child, titleById)).join("");
  const raw = node.text ?? "";
  let content = escapeInline(raw);
  if (node.marks?.some(mark => mark.type === "code")) {
    const fence = safeCode(raw);
    content = fence + " " + raw + " " + fence;
  }
  for (const mark of node.marks ?? []) {
    if (mark.type === "bold") content = "**" + content + "**";
    if (mark.type === "italic") content = "*" + content + "*";
    if (mark.type === "strike") content = "~~" + content + "~~";
    if (mark.type === "highlight") content = "==" + content + "==";
    if (mark.type === "link") {
      const href = safeNotebookHref(mark.attrs?.href);
      const id = notebookWikiId(href);
      const title = id ? titleById.get(id)?.replace(/[\[\]|]/g, "").trim() : undefined;
      if (title) content = "[[" + title + "]]";
      else if (href) content = "[" + content + "](" + href.replace(/\(/g, "%28").replace(/\)/g, "%29") + ")";
    }
  }
  return content;
}
function asBlock(node: JSONContent, titleById: Map<string, string>): string {
  const children = node.content ?? [];
  if (node.type === "heading") return "#".repeat(Math.min(6, Math.max(1, Number(node.attrs?.level) || 2))) + " " + asInline(node, titleById);
  if (node.type === "horizontalRule") return "---";
  if (node.type === "codeBlock") {
    const raw = children.map(child => child.text ?? "").join("");
    const fence = "`".repeat(Math.max(3, safeCode(raw).length));
    return fence + String(node.attrs?.language ?? "") + "\n" + raw + "\n" + fence;
  }
  if (node.type === "blockMath") return "$$\n" + String(node.attrs?.latex ?? "") + "\n$$";
  if (node.type === "blockquote" || node.type === "notebookCallout" || node.type === "notebookToggle") {
    const tone = node.type === "notebookCallout" ? "[!" + String(node.attrs?.tone ?? "info").toUpperCase() + "]\n"
      : node.type === "notebookToggle" ? "[!TOGGLE] " + String(node.attrs?.title ?? "Details").replace(/[\r\n]/g, " ") + "\n" : "";
    return (tone + children.map(child => asBlock(child, titleById)).join("\n\n")).split("\n").map(line => "> " + line).join("\n");
  }
  if (node.type === "orderedList" || node.type === "bulletList" || node.type === "taskList") {
    return children.map((item, index) => {
      const prefix = node.type === "orderedList" ? (Number(node.attrs?.start ?? 1) + index) + ". "
        : node.type === "taskList" ? "- [" + (item.attrs?.checked ? "x" : " ") + "] " : "- ";
      const content = (item.content ?? []).map(child => asBlock(child, titleById)).join("\n").split("\n");
      return prefix + (content.shift() ?? "") + content.map(line => "\n" + " ".repeat(prefix.length) + line).join("");
    }).join("\n");
  }
  if (node.type === "table") {
    const rows = children.map(row => (row.content ?? []).map(cell => (cell.content ?? []).map(child => asInline(child, titleById)).join(" ").replace(/\|/g, "\\|").replace(/\n/g, " ")));
    const width = Math.max(0, ...rows.map(row => row.length));
    if (!width) return "";
    const line = (values: string[]) => "| " + Array.from({length:width}, (_, index) => values[index] ?? "").join(" | ") + " |";
    return [line(rows[0] ?? []), line(Array(width).fill("---")), ...rows.slice(1).map(line)].join("\n");
  }
  return asInline(node, titleById);
}
export function exportNotebookMarkdown(note: NotebookNote, state?: NotebookState) {
  const titles = new Map(state?.notes.map(item => [item.id, item.title]));
  const body = (note.content.content ?? []).map(node => asBlock(node, titles)).join("\n\n");
  const out = ["# " + escapeInline(note.title), "", body];
  if(note.paperWork){
    out.push("", "## Saved paper work", "", "Digital ink is kept in the full workspace and Notebook backup, not in Markdown.");
    for(const response of note.paperWork.responses){
      out.push("", "### "+escapeInline(response.label)+(response.page?" (paper page "+response.page+")":""));
      if(response.answer.trim())out.push("", ...response.answer.trim().split("\n").map(line=>"> "+escapeInline(line)));
      if(response.marks.length)out.push("", "Includes "+response.marks.length+(response.marks.length===1?" annotation.":" annotations."));
    }
  }
  if (note.tags.length) out.push("", note.tags.map(tag => "#" + tag.replace(/\s+/g, "-")).join(" "));
  if (note.resource) out.push("", "Source: [" + escapeInline(note.resource.title) + "](" + note.resource.href.replace(/\(/g, "%28").replace(/\)/g, "%29") + ")");
  const primary = note.resource ? notebookSourceReference(note.resource.href)?.href : undefined;
  const references = sanitizeNotebookSources(note.sources).filter(source=>source.href!==primary);
  if (references.length) out.push("", "## Sources", "", ...references.map(source=>"- [" + escapeInline(source.title) + "](" + source.href.replace(/\(/g, "%28").replace(/\)/g, "%29") + ")"));
  const links = note.links.map(id => titles.get(id)).filter((title): title is string => Boolean(title));
  if (links.length) out.push("", "## Linked pages", "", ...links.map(title => "- [[" + title.replace(/[\[\]|]/g, "") + "]]"));
  return out.join("\n").trim() + "\n";
}

type Mark = NonNullable<JSONContent["marks"]>[number];
function textNode(value: string, marks: Mark[] = []): JSONContent[] {
  return value ? [{ type: "text", text: value, ...(marks.length ? { marks } : {}) }] : [];
}
function inline(source: string, marks: Mark[] = [], depth = 0): JSONContent[] {
  if (depth >= 8) return textNode(source, marks);
  const tokens = /\\([\\`*_{}[\]<>])|(`{1,8})([^`\n]+)\2|\[([^\]\n]+)\]\(([^)\s]+)\)|\*\*([^*\n]+)\*\*|__([^_\n]+)__|\*([^*\n]+)\*|_([^_\n]+)_|~~([^~\n]+)~~|==([^=\n]+)==|\$([^$\n]{1,300})\$/g;
  const result: JSONContent[] = [];
  let previous = 0;
  for (const match of source.matchAll(tokens)) {
    const index = match.index;
    result.push(...textNode(source.slice(previous, index), marks));
    if (match[1]) result.push(...textNode(match[1], marks));
    else if (match[2]) result.push(...textNode(match[3].replace(/^ (.*) $/, "$1"), [{ type: "code" }]));
    else if (match[4]) {
      const href = safeNotebookHref(match[5]);
      result.push(...inline(match[4], href ? [...marks, { type: "link", attrs: { href } }] : marks, depth + 1));
    } else if (match[12] !== undefined) result.push({ type: "notebookMath", attrs: { formula: match[12] } });
    else {
      const type = match[6] || match[7] ? "bold" : match[8] || match[9] ? "italic" : match[10] ? "strike" : "highlight";
      result.push(...inline(match[6] ?? match[7] ?? match[8] ?? match[9] ?? match[10] ?? match[11] ?? "", [...marks, { type }], depth + 1));
    }
    previous = index + match[0].length;
  }
  return result.concat(textNode(source.slice(previous), marks));
}
function paragraph(value: string): JSONContent {
  return { type: "paragraph", content: inline(value) };
}
const listLine = /^( {0,3})([-*+]|\d{1,6}[.)])\s+(?:\[([xX ])\]\s+)?(.*)$/;
const headingLine = /^(#{1,6})\s+(\S.*)$/;
const quoteLine = /^\s{0,3}> ?(.*)$/;
const fenceLine = /^\s{0,3}(`{3,}|~{3,})([\w+-]*)\s*$/;
const divLine = /^( {0,3})(?:-{3,}|_{3,}|\*{3,})\s*$/;
const cells = (line: string) => line.trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map(item => item.trim().replace(/\\\|/g, "|"));
function isTableStart(line: string, next: string) {
  return line.includes("|") && next.includes("|") && cells(next).every(x => /^:?-{3,}:?$/.test(x));
}
function blocks(lines: string[], depth = 0): JSONContent[] {
  if (depth >= 12) return [paragraph(lines.join("\n"))];
  const result: JSONContent[] = [];
  for (let i = 0; i < lines.length;) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    const fence = fenceLine.exec(line);
    if (fence) {
      const inside: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith(fence[1])) inside.push(lines[i++]);
      if (i < lines.length) i++;
      result.push({ type: "codeBlock", ...(fence[2] ? { attrs: { language: fence[2] } } : {}), content: textNode(inside.join("\n")) });
      continue;
    }
    const heading = headingLine.exec(line);
    if (heading) {
      result.push({ type: "heading", attrs: { level: Math.min(6, heading[1].length) }, content: inline(heading[2]) });
      i++;
      continue;
    }
    if (divLine.test(line)) { result.push({ type: "horizontalRule" }); i++; continue; }
    if (isTableStart(line, lines[i + 1] ?? "")) {
      const header = cells(line);
      const rows: JSONContent[] = [];
      const append = (columns: string[], kind: "tableCell" | "tableHeader") => rows.push({
        type: "tableRow", content: header.map((_, index) => ({ type: kind, content: [paragraph(columns[index] ?? "")] })),
      });
      append(header, "tableHeader"); i += 2;
      while (i < lines.length && lines[i].includes("|") && lines[i].trim()) append(cells(lines[i++]), "tableCell");
      result.push({ type: "table", content: rows });
      continue;
    }
    const quote = quoteLine.exec(line);
    if (quote) {
      const quoted: string[] = [];
      while (i < lines.length) {
        const match = quoteLine.exec(lines[i]);
        if (!match) break;
        quoted.push(match[1]); i++;
      }
      const callout = /^\[!(INFO|TIP|QUESTION)\]$/i.exec(quoted[0]);
      const toggle = /^\[!TOGGLE\](?: (.*))?$/i.exec(quoted[0]);
      if (callout || toggle) quoted.shift();
      const children = blocks(quoted, depth + 1);
      result.push({
        type: toggle ? "notebookToggle" : callout ? "notebookCallout" : "blockquote",
        ...(toggle ? { attrs: { title: toggle[1] || "Details" } } : callout ? { attrs: { tone: callout[1].toLowerCase() } } : {}),
        content: children.length ? children : [paragraph("")],
      });
      continue;
    }
    const list = listLine.exec(line);
    if (list) {
      const kind = list[3] !== undefined ? "taskList" : /^\d/.test(list[2]) ? "orderedList" : "bulletList";
      const children: JSONContent[] = [];
      while (i < lines.length) {
        const match = listLine.exec(lines[i]);
        if (!match || match[1].length !== list[1].length || (match[3] !== undefined ? "taskList" : /^\d/.test(match[2]) ? "orderedList" : "bulletList") !== kind) break;
        i++;
        const nestedLines: string[] = [];
        const indentation = match[1].length + 2;
        while (i < lines.length && lines[i].startsWith(" ".repeat(indentation))) nestedLines.push(lines[i++].slice(indentation));
        children.push({
          type: kind === "taskList" ? "taskItem" : "listItem",
          ...(kind === "taskList" ? { attrs: { checked: match[3].toLowerCase() === "x" } } : {}),
          content: [paragraph(match[4]), ...blocks(nestedLines, depth + 1)],
        });
      }
      result.push({type:kind, ...(kind === "orderedList" ? {attrs:{start:parseInt(list[2],10) || 1}} : {}), content:children});
      continue;
    }
    const prose = [line]; i++;
    while (i < lines.length && lines[i].trim() && !fenceLine.test(lines[i]) && !headingLine.test(lines[i]) &&
      !divLine.test(lines[i]) && !quoteLine.test(lines[i]) && !listLine.test(lines[i]) && !isTableStart(lines[i], lines[i + 1] ?? "")) prose.push(lines[i++]);
    result.push({ type: "paragraph", content: prose.flatMap((line, index) => [
      ...(index > 0 && prose[index - 1].endsWith("  ") ? [{ type: "hardBreak" }] : index > 0 ? textNode(" ") : []),
      ...inline(line.trim()),
    ]) });
  }
  return result;
}

export function importNotebookMarkdown(text: string): NotebookMarkdownImport {
  if (!text.trim()) return { ok: false, error: "That Markdown file is empty." };
  if (text.length > markdownLimit) return { ok: false, error: "That Markdown file is too large for a single Notebook page." };
  const lines = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").trimStart().split("\n");
  const titleLine = /^#\s+(\S.*)$/.exec(lines[0]);
  const title = titleLine?.[1].replace(/\\([\\`*_{}[\]<>])/g, "$1").trim().slice(0, NOTEBOOK_LIMITS.title) || "Imported notes";
  if (titleLine) lines.shift();
  let content: JSONContent;
  try { content = { type:"doc", content: blocks(lines) }; }
  catch { return { ok: false, error: "That Markdown file couldn’t be converted safely." }; }
  const safe = sanitizeNotebookContent(content);
  return safe ? { ok: true, content: safe.content?.length ? safe : notebookBlankContent(), title }
    : { ok: false, error: "That Markdown file is too complex for a single Notebook page." };
}
export function notebookFilename(value: string, extension: "json" | "md") {
  return (value.normalize("NFKC").replace(/[^\p{L}\p{N} _-]+/gu, "").trim().slice(0, 100) || "ElevateU Notebook") + "." + extension;
}
