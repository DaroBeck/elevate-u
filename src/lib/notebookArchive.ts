import type { JSONContent } from "@tiptap/core";
import {
  createNotebook, createNotebookNote, createNotebookSection, createNotebookSubpage, emptyNotebookState, notebookWikiHref,
  NOTEBOOK_LIMITS, updateNotebookNote, validateNotebookState, type NotebookState,
} from "./notebook";
import { exportNotebookBackup, exportNotebookMarkdown, importNotebookMarkdown, parseNotebookBackup, type NotebookBackupResult } from "./notebookBackup";

const limits = { archive: 16_000_000, extracted: 12_000_000, manifest: 10_000_000, markdown: 1_200_000, entries: 2_000 } as const;
const manifestName = "elevateu-notebook.json";
const encode = new TextEncoder();
const decode = new TextDecoder("utf-8", { fatal: true });
const localMagic = 0x04034b50, directoryMagic = 0x02014b50, endMagic = 0x06054b50;
const utf8 = 0x0800;
const crcTable = Uint32Array.from({ length: 256 }, (_, value) => {
  for (let bit = 0; bit < 8; bit++) value = (value >>> 1) ^ (value & 1 ? 0xedb88320 : 0);
  return value >>> 0;
});
function crc32(input: Uint8Array) {
  let value = 0xffffffff;
  for (const byte of input) value = (value >>> 8) ^ crcTable[(value ^ byte) & 255];
  return (value ^ 0xffffffff) >>> 0;
}
function joinBytes(chunks: Uint8Array[], length?: number): Uint8Array<ArrayBuffer> {
  const result = new Uint8Array(length ?? chunks.reduce((sum, chunk) => sum + chunk.length, 0));
  let at = 0;
  for (const chunk of chunks) { result.set(chunk, at); at += chunk.length; }
  return result;
}
function makeHeader(size: number, entries: Array<[number, number, 16 | 32]>): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(size);
  const view = new DataView(bytes.buffer);
  for (const [at, value, bits] of entries) {
    if (bits === 16) view.setUint16(at, value, true);
    else view.setUint32(at, value, true);
  }
  return bytes;
}
function storedZip(entries: Array<{ name: string; text: string }>) {
  const fileChunks: Uint8Array[] = [], directoryChunks: Uint8Array[] = [];
  let offset = 0, directoryLength = 0;
  for (const entry of entries) {
    const name = encode.encode(entry.name);
    const content = encode.encode(entry.text);
    const crc = crc32(content);
    const length = content.length;
    const local = makeHeader(30, [
      [0, localMagic, 32], [4, 20, 16], [6, utf8, 16], [12, 33, 16], [14, crc, 32],
      [18, length, 32], [22, length, 32], [26, name.length, 16],
    ]);
    const central = makeHeader(46, [
      [0, directoryMagic, 32], [4, 20, 16], [6, 20, 16], [8, utf8, 16], [14, 33, 16],
      [16, crc, 32], [20, length, 32], [24, length, 32], [28, name.length, 16], [42, offset, 32],
    ]);
    fileChunks.push(local, name, content);
    directoryChunks.push(central, name);
    offset += local.length + name.length + length;
    directoryLength += central.length + name.length;
    if (offset + directoryLength + 22 > limits.archive) throw new Error("This Notebook is too large for one ZIP file.");
  }
  const ending = makeHeader(22, [[0, endMagic, 32], [8, entries.length, 16], [10, entries.length, 16], [12, directoryLength, 32], [16, offset, 32]]);
  return joinBytes([...fileChunks, ...directoryChunks, ending], offset + directoryLength + ending.length);
}
function folderName(input: string) {
  const value = input.normalize("NFKC").replace(/[^\p{L}\p{N} _.'-]+/gu, "-")
    .replace(/^[. ]+|[. ]+$/g, "").slice(0, 48).replace(/[. ]+$/g, "") || "Untitled";
  return /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(value) ? "_" + value : value;
}
function allocateName(input: string, used: Set<string>) {
  const base = folderName(input);
  let name = base, i = 2;
  while (used.has(name.toLowerCase())) name = base + " (" + i++ + ")";
  used.add(name.toLowerCase());
  return name;
}

/** A browser-only ZIP: ordinary Markdown files, plus a lossless ElevateU JSON restore point. */
export function exportNotebookZip(state: NotebookState): Uint8Array<ArrayBuffer> {
  const snapshot = exportNotebookBackup(state, Date.now(), false);
  if (encode.encode(snapshot).length > limits.manifest) throw new Error("This Notebook is too large for a full ZIP. Export individual pages instead.");
  const entries = [
    { name: manifestName, text: snapshot },
    { name: "READ-ME.txt", text: "ElevateU Notebook export\n\nNotebooks contains Markdown for active pages arranged by notebook, section and subpage.\nImport this ZIP or the included JSON into ElevateU to restore the full notebook, including Trash, styles and drawings.\nThis ZIP may contain private notes. Store and share it carefully.\n" },
  ];
  const books = new Set<string>();
  const current = state.notes.filter(note => note.archivedAt === null);
  const byFolder = new Map<string, typeof current>();
  for (const note of current) {
    const key = note.parentId ? "note:" + note.parentId : "section:" + note.sectionId;
    const list = byFolder.get(key) ?? [];
    list.push(note); byFolder.set(key, list);
  }
  function addPages(groupId: string, path: string, depth: number) {
    if (depth > NOTEBOOK_LIMITS.pageDepth) return;
    const siblingNames = new Set<string>();
    for (const note of byFolder.get(groupId) ?? []) {
      const name = allocateName(note.title, siblingNames);
      entries.push({ name: path + name + ".md", text: exportNotebookMarkdown(note, state) });
      addPages("note:" + note.id, path + name + "/", depth + 1);
    }
  }
  for (const book of state.notebooks) {
    const bookName = allocateName(book.title, books);
    const sections = new Set<string>();
    for (const section of state.sections.filter(item => item.notebookId === book.id)) {
      addPages("section:" + section.id, "Notebooks/" + bookName + "/" + allocateName(section.title, sections) + "/", 0);
    }
  }
  return storedZip(entries);
}

type ZipRecord = { name: string; offset: number; compressed: number; size: number; method: number; crc: number; flags: number };
function hasRange(bytes: Uint8Array, offset: number, size: number) {
  return offset >= 0 && size >= 0 && offset + size <= bytes.byteLength;
}
function pathIsSafe(path: string) {
  if (!path || path.length > 1024 || /[\\\u0000-\u001f\u007f:]/.test(path)) return false;
  const parts = path.replace(/\/$/, "").split("/");
  return parts.every(part => part && part !== "." && part !== "..");
}
function readCentralDirectory(bytes: Uint8Array) {
  if (bytes.length < 22 || bytes.length > limits.archive) throw new Error("Choose a ZIP file smaller than 16 MB.");
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const u16 = (i: number) => view.getUint16(i, true);
  const u32 = (i: number) => view.getUint32(i, true);
  let end = bytes.length - 22;
  const minimumEnd = Math.max(0, bytes.length - 65_557);
  for (; end >= minimumEnd; end--) {
    if (u32(end) === endMagic && end + 22 + u16(end + 20) === bytes.length) break;
  }
  if (end < minimumEnd || u32(end) !== endMagic) throw new Error("This isn’t a readable ZIP archive.");
  const count = u16(end + 10), directoryLength = u32(end + 12), start = u32(end + 16);
  if (!count || count > limits.entries || u16(end + 4) || u16(end + 6) || u16(end + 8) !== count ||
      start >= end || start + directoryLength !== end) throw new Error("This ZIP format is not supported.");
  const records: ZipRecord[] = [], names = new Set<string>();
  let cursor = start;
  for (let i = 0; i < count; i++) {
    if (!hasRange(bytes, cursor, 46) || cursor + 46 > end || u32(cursor) !== directoryMagic) throw new Error("This ZIP index is damaged.");
    const flags = u16(cursor + 8), method = u16(cursor + 10), crc = u32(cursor + 16);
    const compressed = u32(cursor + 20), size = u32(cursor + 24), nameLength = u16(cursor + 28);
    const offset = u32(cursor + 42), next = cursor + 46 + nameLength + u16(cursor + 30) + u16(cursor + 32);
    if (!nameLength || next > end || u16(cursor + 34) !== 0) throw new Error("This ZIP index is invalid.");
    const name = decode.decode(bytes.subarray(cursor + 46, cursor + 46 + nameLength));
    const key = name.normalize("NFKC").toLowerCase();
    if (!pathIsSafe(name) || !pathIsSafe(key) || names.has(key)) throw new Error("This ZIP contains an unsafe or duplicate path.");
    names.add(key);
    records.push({ name, offset, compressed, size, method, crc, flags });
    cursor = next;
  }
  if (cursor !== end) throw new Error("This ZIP index has an unsupported layout.");
  return { records, start };
}
async function inflateLimited(data: Uint8Array, size: number): Promise<Uint8Array> {
  if (typeof DecompressionStream === "undefined") throw new Error("This browser can’t open compressed ZIPs. Unzip the notes first and import the Markdown files.");
  const stream = new Blob([new Uint8Array(data)]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  const reader = stream.getReader();
  const result = new Uint8Array(size);
  let length = 0;
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      if (chunk.value.byteLength + length > size) {
        await reader.cancel();
        throw new Error("A compressed entry exceeded its declared size.");
      }
      result.set(chunk.value, length);
      length += chunk.value.byteLength;
    }
  } finally { reader.releaseLock(); }
  if (length !== size) throw new Error("A ZIP entry ended unexpectedly.");
  return result;
}
async function readZipEntry(bytes: Uint8Array, entry: ZipRecord, boundary: number) {
  const {offset, compressed, size, method, name, flags} = entry;
  if (![0, 8].includes(method) || (flags & ~(utf8 | 0x000e)) !== 0 || offset + 30 > boundary || !hasRange(bytes, offset, 30)) {
    throw new Error("An encrypted or unsupported ZIP entry can’t be read.");
  }
  const header = new DataView(bytes.buffer, bytes.byteOffset + offset, 30);
  const nameSize = header.getUint16(26, true);
  const dataStart = offset + 30 + nameSize + header.getUint16(28, true);
  if (header.getUint32(0, true) !== localMagic || header.getUint16(8, true) !== method || header.getUint16(6, true) !== flags ||
      dataStart + compressed > boundary || decode.decode(bytes.subarray(offset + 30, offset + 30 + nameSize)) !== name ||
      (!(flags & 8) && (header.getUint32(14,true) !== entry.crc || header.getUint32(18,true) !== compressed || header.getUint32(22,true) !== size))) {
    throw new Error("An archive file does not match its index.");
  }
  const stored = bytes.subarray(dataStart, dataStart + compressed);
  const result = method === 8 ? await inflateLimited(stored, size) : stored;
  if (result.length !== size || crc32(result) !== entry.crc) throw new Error("An archive file didn’t pass its integrity check.");
  return decode.decode(result);
}

type MarkdownArchivePage = { book: string; section: string; path: string[]; archiveStem: string; text: string };
const normalize = (input: string) => input.normalize("NFKC").toLowerCase().trim();
function markdownPage(name: string, text: string): MarkdownArchivePage {
  const stem = name.replace(/\.(?:md|markdown)$/i, "");
  const parts = stem.split("/");
  if (normalize(parts[0]) === "notebooks" && parts.length > 3) parts.shift();
  const book = parts.length >= 3 ? parts.shift()! : "Imported notebook";
  const section = parts.length >= 2 ? parts.shift()! : "General";
  return { book, section, path: parts, archiveStem: stem, text };
}
function applyWikiLinks(content: JSONContent, names: Map<string, string | null>): JSONContent {
  if (!content.content || content.type === "codeBlock") return content;
  return { ...content, content: content.content.flatMap(child => {
    if (child.type !== "text" || child.marks?.some(mark => mark.type === "link" || mark.type === "code") || !child.text) return [applyWikiLinks(child, names)];
    const result: JSONContent[] = [];
    let last = 0;
    for (const match of child.text.matchAll(/(?<!!)\[\[([^|\]#\r\n]{1,240})(?:\|([^\]\r\n]{1,240}))?\]\]/g)) {
      const id = names.get(normalize(match[1].replace(/\.(?:md|markdown)$/i, "")));
      if (!id) continue;
      if (last < match.index) result.push({ ...child, text: child.text.slice(last, match.index) });
      result.push({ ...child, text: match[2] ?? match[1], marks: [...child.marks ?? [], { type: "link", attrs: { href: notebookWikiHref(id) } }] });
      last = match.index + match[0].length;
    }
    if (last < child.text.length) result.push({ ...child, text: child.text.slice(last) });
    return result;
  }) };
}
function markdownArchiveState(files: MarkdownArchivePage[]): NotebookState {
  let state = emptyNotebookState();
  const notebooks = new Map<string,string>(), sections = new Map<string,string>(), notes = new Map<string,string>();
  const names = new Map<string,string|null>();
  const importIds: string[] = [];
  function recordName(raw: string, id: string) {
    const key = normalize(raw);
    if (!names.has(key)) names.set(key, id);
    else if (names.get(key) !== id) names.set(key, null);
  }
  for (const page of files.sort((a,b) => a.path.length - b.path.length)) {
    const bookKey = normalize(page.book);
    let bookId = notebooks.get(bookKey);
    if (!bookId) {
      const book = createNotebook(state, page.book);
      if (!book.id) throw new Error("Too many notebook folders to import in one ZIP.");
      state = book.state; bookId = book.id; notebooks.set(bookKey, bookId);
    }
    const sectionKey = bookId + "/" + normalize(page.section);
    let sectionId = sections.get(sectionKey);
    if (!sectionId) {
      const section = createNotebookSection(state, bookId, page.section);
      if (!section.id) throw new Error("Too many section folders to import in one ZIP.");
      state = section.state; sectionId = section.id; sections.set(sectionKey, sectionId);
    }
    if (page.path.length > NOTEBOOK_LIMITS.pageDepth + 1) throw new Error("A Markdown folder is nested too deeply for Notebook.");
    let parentId: string | undefined;
    let pathKey = sectionId;
    for (const folder of page.path.slice(0, -1)) {
      pathKey += "/" + normalize(folder);
      let id = notes.get(pathKey);
      if (!id) {
        const created = parentId ? createNotebookSubpage(state,parentId,folder) : createNotebookNote(state,sectionId,folder);
        if (!created.id) throw new Error("Too many pages or subpages to import in one ZIP.");
        state = created.state; id = created.id; notes.set(pathKey, id);
      }
      parentId = id;
    }
    const name = page.path.at(-1) || "Imported notes";
    const parsed = page.text.trim() ? importNotebookMarkdown(page.text) : null;
    if (parsed && !parsed.ok) throw new Error("A Markdown file is invalid or too large. No pages were imported.");
    const title = parsed?.title === "Imported notes" ? name : parsed?.title ?? name;
    const created = parentId ? createNotebookSubpage(state,parentId,title) : createNotebookNote(state,sectionId,title);
    if (!created.id) throw new Error("Too many pages or subpages to import in one ZIP.");
    state = parsed ? updateNotebookNote(created.state, created.id, { content: parsed.content }) : created.state;
    notes.set(pathKey + "/" + normalize(name), created.id);
    recordName(title, created.id);
    recordName(name, created.id);
    recordName(page.archiveStem, created.id);
    recordName(page.path.join("/"), created.id);
    importIds.push(created.id);
  }
  const imported = new Set(importIds);
  state = { ...state, notes: state.notes.map(page => imported.has(page.id) ? { ...page, content: applyWikiLinks(page.content, names) } : page) };
  const safe = validateNotebookState(state);
  if (!safe) throw new Error("The imported page hierarchy could not be verified. No pages were imported.");
  return safe;
}

export async function importNotebookZip(input: Uint8Array | ArrayBuffer): Promise<NotebookBackupResult> {
  try {
    const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
    const { records, start } = readCentralDirectory(bytes);
    const manifest = records.find(record => record.name === manifestName);
    if (manifest) {
      if (manifest.size > limits.manifest) throw new Error("This Notebook backup is too large to import.");
      return parseNotebookBackup(await readZipEntry(bytes, manifest, start));
    }
    const markdown = records.filter(record => /\.(?:md|markdown)$/i.test(record.name) &&
      !record.name.split("/").some(part => part.startsWith(".") || part === "__MACOSX"));
    if (!markdown.length) throw new Error("This ZIP has no Markdown pages or ElevateU backup.");
    if (markdown.length > NOTEBOOK_LIMITS.notes || markdown.some(record => record.size > limits.markdown) ||
        markdown.reduce((total, record) => total + record.size, 0) > limits.extracted) {
      throw new Error("This ZIP contains too much Markdown to import at once.");
    }
    const files: MarkdownArchivePage[] = [];
    for (const entry of markdown) files.push(markdownPage(entry.name, await readZipEntry(bytes, entry, start)));
    return { ok: true, state: markdownArchiveState(files) };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "This ZIP could not be opened safely." };
  }
}

/** Prompt wording for exports that contain private pages, used by the Notebook UI. */
export const notebookArchiveDescription = "ZIP includes Markdown folders and a full JSON restore point, including private and trashed pages.";
