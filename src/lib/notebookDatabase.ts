export const notebookDatabaseKinds = ["text", "status", "subject", "priority", "date", "number", "checkbox", "tags", "relation"] as const;
export type NotebookDatabaseKind = typeof notebookDatabaseKinds[number];
export const databaseKindLabel: Record<NotebookDatabaseKind, string> = {
  text: "Text", status: "Status", subject: "Subject", priority: "Priority", date: "Date", number: "Number", checkbox: "Checkbox", tags: "Tags", relation: "Notebook page",
};
export type DatabaseView = "table" | "board" | "dates";
export type DatabaseValue = string | number | boolean | string[];
export interface DatabaseColumn { id: string; title: string; kind: NotebookDatabaseKind; options?: string[] }
export interface DatabaseRow { id: string; title: string; values: Record<string, DatabaseValue> }
export interface DatabaseFilter { column: string; op: "equals" | "contains" | "blank" | "filled"; value?: string }
export interface DatabaseSort { column: string; descending: boolean }
export interface DatabaseViewPreferences {
  view: DatabaseView;
  boardColumn?: string;
  dateColumn?: string;
  filter?: DatabaseFilter;
  sort?: DatabaseSort;
}
export interface DatabaseSavedView extends DatabaseViewPreferences { id: string; title: string }
export type DatabaseNotebookPage = { id: string; title: string };
export interface NotebookDatabaseState extends DatabaseViewPreferences {
  version: 1;
  title: string;
  columns: DatabaseColumn[];
  rows: DatabaseRow[];
  savedViews?: DatabaseSavedView[];
  activeView?: string;
}

export const databaseLimits = { fields: 16, rows: 240, savedViews: 12, options: 16, tags: 12, characters: 360, importSize: 1_200_000 } as const;
const validId = (value: unknown): value is string => typeof value === "string" && /^(?!__proto__$|constructor$|prototype$)[\w-]{1,128}$/.test(value);
export const newDatabaseId = () => typeof crypto !== "undefined" && typeof crypto.randomUUID === "function" ? crypto.randomUUID() : Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
export const isDatabaseId = validId;
export const databaseText = (value: unknown, length: number = databaseLimits.characters) => typeof value === "string" ? value.replace(/[\u0000-\u001f\u007f]/gu, " ").trim().slice(0, length) : "";
export const normalized = (text: string) => text.normalize("NFKC").toLocaleLowerCase("en-GB").replace(/\s+/gu, " ").trim();
const collator = new Intl.Collator("en-GB", { numeric: true, sensitivity: "base" });
const plain = (value: unknown): value is Record<string, unknown> => Boolean(value && typeof value === "object" && !Array.isArray(value));

export function uniqueDatabaseLabels(items: unknown, maxItems: number, maxLength: number): string[] {
  if (!Array.isArray(items)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const value of items.slice(0, 256)) {
    const clean = databaseText(value, maxLength);
    const key = normalized(clean);
    if (!clean || seen.has(key)) continue;
    seen.add(key);
    result.push(clean);
    if (result.length >= maxItems) break;
  }
  return result;
}

export function databaseDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T12:00:00.000Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function normalizeDatabaseCell(column: DatabaseColumn, value: unknown): DatabaseValue | undefined {
  if (column.kind === "checkbox") return value === true ? true : undefined;
  if (column.kind === "number") {
    const parsed = typeof value === "number" ? value : typeof value === "string" && /^-?(?:\d+\.?\d*|\.\d+)$/.test(value.trim()) ? Number(value.trim()) : NaN;
    return Number.isFinite(parsed) && Math.abs(parsed) <= 1e12 ? parsed : undefined;
  }
  if (column.kind === "date") return databaseDate(value) ? value : undefined;
  if (column.kind === "relation") return validId(value) ? value : undefined;
  if (column.kind === "status" || column.kind === "priority") return typeof value === "string" ? column.options?.find(option => normalized(option) === normalized(value)) : undefined;
  if (column.kind === "tags") {
    const tags = uniqueDatabaseLabels(typeof value === "string" ? value.split(",") : value, databaseLimits.tags, 40);
    return tags.length ? tags : undefined;
  }
  return databaseText(value) || undefined;
}

export const defaultDatabaseOptions = (kind: NotebookDatabaseKind): string[] =>
  kind === "status" ? ["To do", "In progress", "Done"] : kind === "priority" ? ["Low", "Normal", "High"] : [];

export function defaultNotebookDatabase(): NotebookDatabaseState {
  return {
    version: 1, title: "Study tracker", rows: [], view: "table", boardColumn: "status", dateColumn: "due",
    columns: [
      { id: "status", title: "Status", kind: "status", options: defaultDatabaseOptions("status") },
      { id: "subject", title: "Subject", kind: "subject" },
      { id: "priority", title: "Priority", kind: "priority", options: defaultDatabaseOptions("priority") },
      { id: "due", title: "Due", kind: "date" },
    ],
  };
}

export function sanitizeDatabaseColumn(value: unknown): DatabaseColumn | undefined {
  if (!plain(value) || !validId(value.id) || value.id === "name" || !notebookDatabaseKinds.includes(value.kind as NotebookDatabaseKind)) return;
  const title = databaseText(value.title, 44); if (!title) return;
  const kind = value.kind as NotebookDatabaseKind;
  const options = kind === "status" || kind === "priority" ? uniqueDatabaseLabels(value.options, databaseLimits.options, 36) : undefined;
  return { id: value.id, title, kind, ...(options ? { options: options.length ? options : defaultDatabaseOptions(kind) } : {}) };
}

export function sanitizeDatabaseRow(value: unknown, columns: readonly DatabaseColumn[]): DatabaseRow | undefined {
  if (!plain(value) || !validId(value.id)) return;
  const title = databaseText(value.title, 140); if (!title) return;
  const input = plain(value.values) ? value.values : {};
  const pairs = columns.flatMap(column => {
    const cell = normalizeDatabaseCell(column, Object.hasOwn(input, column.id) ? input[column.id] : undefined);
    return cell === undefined ? [] : [[column.id, cell] as const];
  });
  return { id: value.id, title, values: Object.fromEntries(pairs) as Record<string, DatabaseValue> };
}

export function sanitizeNotebookDatabase(value: unknown): NotebookDatabaseState | undefined {
  if (!plain(value) || value.version !== 1 || !Array.isArray(value.columns) || !Array.isArray(value.rows) ||
    value.columns.length > databaseLimits.fields || value.rows.length > databaseLimits.rows) return;
  const title = databaseText(value.title, 100); if (!title) return;
  const fields = new Set<string>(), columns: DatabaseColumn[] = [];
  for (const input of value.columns) {
    const column = sanitizeDatabaseColumn(input);
    if (!column || fields.has(column.id) || columns.some(other => normalized(other.title) === normalized(column.title))) return;
    fields.add(column.id);
    columns.push(column);
  }
  const ids = new Set<string>(), rows: DatabaseRow[] = [];
  for (const input of value.rows) {
    const row = sanitizeDatabaseRow(input, columns);
    if (!row || ids.has(row.id)) return;
    ids.add(row.id);
    rows.push(row);
  }
  const seenViews = new Set<string>(), titles = new Set<string>();
  const savedViews: DatabaseSavedView[] = [];
  if (Array.isArray(value.savedViews)) for (const row of value.savedViews.slice(0,databaseLimits.savedViews)) {
    if (!plain(row) || !validId(row.id) || seenViews.has(row.id)) continue;
    const title = databaseText(row.title, 50), normalizedTitle = normalized(title);
    if (!title || titles.has(normalizedTitle)) continue;
    seenViews.add(row.id); titles.add(normalizedTitle);
    savedViews.push({ id:row.id,title,...sanitizeDatabaseView(row,columns) });
  }
  return { version: 1, title, columns, rows, ...sanitizeDatabaseView(value,columns),
    ...(savedViews.length ? { savedViews } : {}),
    ...(typeof value.activeView==="string"&&seenViews.has(value.activeView) ? { activeView:value.activeView } : {}),
  };
}

export function sanitizeDatabaseView(value: Record<string,unknown>, columns: readonly DatabaseColumn[]): DatabaseViewPreferences {
  const fields = new Set(columns.map(column=>column.id));
  const view: DatabaseView = value.view === "board" || value.view === "dates" ? value.view : "table";
  const board = columns.filter(column => column.kind === "status" || column.kind === "priority");
  const dates = columns.filter(column => column.kind === "date");
  const boardColumn = board.find(column => column.id === value.boardColumn)?.id ?? board[0]?.id;
  const dateColumn = dates.find(column => column.id === value.dateColumn)?.id ?? dates[0]?.id;
  const rawSort = plain(value.sort) ? value.sort : undefined;
  const sort = rawSort && typeof rawSort.column === "string" && (rawSort.column === "name" || fields.has(rawSort.column))
    ? { column: rawSort.column, descending: rawSort.descending === true } : undefined;
  const rawFilter = plain(value.filter) ? value.filter : undefined;
  const filter = rawFilter && typeof rawFilter.column === "string" && (rawFilter.column === "name" || fields.has(rawFilter.column)) &&
    (rawFilter.op === "equals" || rawFilter.op === "contains" || rawFilter.op === "blank" || rawFilter.op === "filled")
    ? { column: rawFilter.column, op: rawFilter.op, value: typeof rawFilter.value === "string" ? rawFilter.value.replace(/[\u0000-\u001f\u007f]/gu," ").slice(0,databaseLimits.characters) : "" } as DatabaseFilter : undefined;
  return { view, boardColumn, dateColumn, sort, filter };
}

export function readDatabaseView(state: NotebookDatabaseState): DatabaseViewPreferences {
  return { view:state.view, boardColumn:state.boardColumn,dateColumn:state.dateColumn,sort:state.sort,filter:state.filter };
}
export function databaseViewMatches(state: NotebookDatabaseState, saved: DatabaseViewPreferences) {
  const current=readDatabaseView(state);
  return (Object.keys(current) as (keyof DatabaseViewPreferences)[]).every(key=>JSON.stringify(current[key])===JSON.stringify(saved[key]));
}
export function openDatabaseView(state: NotebookDatabaseState, id?: string): NotebookDatabaseState {
  const found=state.savedViews?.find(item=>item.id===id);
  if(!found)return {...state,activeView:undefined};
  return {...state,...sanitizeDatabaseView(found as unknown as Record<string,unknown>,state.columns),activeView:found.id};
}

export function remapDatabaseNoteRelations(state: NotebookDatabaseState, noteIds: ReadonlyMap<string,string>, removeUnmapped = false): NotebookDatabaseState {
  const columns=state.columns.filter(column=>column.kind==="relation");
  if(!columns.length)return state;
  return {...state,rows:state.rows.map(row=>{
    const values={...row.values};
    for(const column of columns){
      const from=values[column.id];
      if(typeof from!=="string")continue;
      const mapped=noteIds.get(from);
      if(validId(mapped))values[column.id]=mapped;
      else if(removeUnmapped)delete values[column.id];
    }
    return {...row,values};
  })};
}

export function rowValue(row: DatabaseRow, column: string) {
  return column === "name" ? row.title : row.values[column];
}
export function displayDatabaseCell(value: DatabaseValue | undefined, column?: DatabaseColumn, titles?: ReadonlyMap<string,string>): string {
  if (column?.kind === "relation" && typeof value === "string") return titles?.get(value) ?? "Missing page";
  if (column?.kind === "checkbox") return value === true ? "Checked" : "Unchecked";
  if (Array.isArray(value)) return value.join(", ");
  return value === undefined ? "" : String(value);
}

export function visibleDatabaseRows(state: NotebookDatabaseState, query = "", relationTitles?: ReadonlyMap<string,string>) {
  const search = normalized(query);
  const filter = state.filter;
  const filterColumn = state.columns.find(column => column.id === filter?.column);
  const rows = state.rows.filter(row => {
    if (search && ![row.title, ...state.columns.map(column => displayDatabaseCell(row.values[column.id], column, relationTitles))].some(text => normalized(text).includes(search))) return false;
    if (!filter) return true;
    const cell = rowValue(row, filter.column);
    const empty = cell === undefined || cell === "" || Array.isArray(cell) && !cell.length;
    if (filter.op === "blank") return empty;
    if (filter.op === "filled") return !empty;
    const compare = normalized(filter.value ?? "");
    const values = Array.isArray(cell) ? cell.map(normalized) : [normalized(displayDatabaseCell(cell, filterColumn, relationTitles))];
    return !compare || values.some(value => filter.op === "equals" ? value === compare : value.includes(compare));
  });
  if (!state.sort) return rows;
  const { column, descending } = state.sort;
  const metadata = state.columns.find(field => field.id === column);
  return rows.map((row, index) => ({ row, index })).sort((a, b) => {
    const x = rowValue(a.row, column), y = rowValue(b.row, column);
    if (metadata?.kind !== "checkbox") {
      if (x === undefined && y === undefined) return a.index - b.index;
      if (x === undefined) return 1;
      if (y === undefined) return -1;
    }
    let comparison: number;
    if (metadata?.kind === "checkbox") comparison = Number(x === true) - Number(y === true);
    else if (typeof x === "number" && typeof y === "number") comparison = x - y;
    else if (metadata?.options && typeof x === "string" && typeof y === "string") comparison = metadata.options.indexOf(x) - metadata.options.indexOf(y);
    else comparison = collator.compare(displayDatabaseCell(x,metadata,relationTitles), displayDatabaseCell(y,metadata,relationTitles));
    return comparison ? (descending ? -comparison : comparison) : a.index - b.index;
  }).map(item => item.row);
}

export function databaseBoard(state: NotebookDatabaseState, rows: readonly DatabaseRow[]) {
  const column = state.columns.find(item => item.id === state.boardColumn);
  if (!column?.options) return [];
  const buckets = [{ option: "", rows: [] as DatabaseRow[] }, ...column.options.map(option => ({ option, rows: [] as DatabaseRow[] }))];
  for (const row of rows) {
    const lane = buckets.find(bucket => bucket.option === row.values[column.id]) ?? buckets[0];
    lane.rows.push(row);
  }
  return buckets;
}

export function databaseDateGroups(state: NotebookDatabaseState, rows: readonly DatabaseRow[]) {
  const column = state.columns.find(item => item.id === state.dateColumn);
  if (!column) return [];
  const byDate = new Map<string, DatabaseRow[]>();
  for (const row of rows) {
    const date = row.values[column.id], key = databaseDate(date) ? date : "";
    const list = byDate.get(key) ?? [];
    list.push(row); byDate.set(key, list);
  }
  return [...byDate.entries()].sort(([a], [b]) => a && b ? a.localeCompare(b) : a ? -1 : b ? 1 : 0);
}

/** Prevent text entered in a note from becoming a spreadsheet formula at export. */
export function databaseToCsv(state: NotebookDatabaseState, rows: readonly DatabaseRow[] = state.rows, relationTitles?: ReadonlyMap<string,string>) {
  const quote = (value: string) => "\"" + value.replaceAll("\"", "\"\"") + "\"";
  const safeText = (value: string) => /^[=+\-@\t\r\n]/u.test(value.trimStart()) ? "'" + value : value;
  const header = ["Name", ...state.columns.map(column => column.title)].map(value => quote(safeText(value)));
  const body = rows.map(row => [quote(safeText(row.title)), ...state.columns.map(column => {
    const raw = row.values[column.id];
    if (column.kind === "number" && typeof raw === "number") return String(raw);
    if (column.kind === "checkbox") return raw === true ? "TRUE" : "FALSE";
    return quote(safeText(column.kind==="relation"&&relationTitles===undefined ? String(raw??"") : displayDatabaseCell(raw,column,relationTitles)));
  })]);
  return [header, ...body].map(values => values.join(",")).join("\r\n") + "\r\n";
}

const backupKind = "elevateu.notebook-database";
export const databaseBackupLimit = 2_500_000;
export const exportDatabaseBackup = (state: NotebookDatabaseState) => JSON.stringify({ kind: backupKind, state }, null, 2);
export function importDatabaseBackup(text: string): NotebookDatabaseState | undefined {
  if (text.length > databaseBackupLimit) return;
  try {
    const value: unknown = JSON.parse(text);
    return plain(value) && value.kind === backupKind ? sanitizeNotebookDatabase(value.state) : undefined;
  } catch { return; }
}

export const databaseStorageKey = (scope: string, noteId: string) => "elevateu:notebook-db:v1:" + encodeURIComponent(scope) + ":" + encodeURIComponent(noteId);
export const notebookDatabaseChangeEvent = "elevateu:notebook-database-change";
export type DatabaseEnvelope = { revision: number; state: NotebookDatabaseState };
export function parseDatabaseSnapshot(raw: string | null): DatabaseEnvelope | undefined {
  if (raw === null) return { revision: 0, state: defaultNotebookDatabase() };
  if (raw.length > databaseLimits.importSize) return;
  try {
    const data: unknown = JSON.parse(raw);
    if (!plain(data) || typeof data.revision !== "number" || !Number.isSafeInteger(data.revision) || data.revision < 0) return;
    const state = sanitizeNotebookDatabase(data.state);
    return state ? { revision: data.revision, state } : undefined;
  } catch { return; }
}

/** Pure standalone payload for including a database in a future whole-Notebook bundle. */
export function serializeNotebookDatabase(state: NotebookDatabaseState): string | undefined {
  const normalized = sanitizeNotebookDatabase(state);
  if(!normalized)return;
  const raw = JSON.stringify(normalized);
  return raw.length <= databaseLimits.importSize ? raw : undefined;
}

export function parseNotebookDatabase(raw: string): NotebookDatabaseState | undefined {
  if (raw.length > databaseLimits.importSize) return;
  try { return sanitizeNotebookDatabase(JSON.parse(raw)); } catch { return; }
}

export function loadNotebookDatabase(scope: string, noteId: string): DatabaseEnvelope | undefined {
  try { return parseDatabaseSnapshot(localStorage.getItem(databaseStorageKey(scope,noteId))); } catch { return; }
}

export function saveNotebookDatabase(scope: string, noteId: string, state: NotebookDatabaseState, expectedRevision?: number): DatabaseEnvelope | undefined {
  const current=loadNotebookDatabase(scope,noteId), safe=serializeNotebookDatabase(state);
  if(!safe||!current||(expectedRevision!==undefined&&current.revision!==expectedRevision))return;
  const revision=current.revision+1;
  const raw='{"revision":'+revision+',"state":'+safe+'}';
  if(raw.length>databaseLimits.importSize)return;
  try {
    localStorage.setItem(databaseStorageKey(scope,noteId),raw);
    window.dispatchEvent(new Event(notebookDatabaseChangeEvent));
    return {revision,state:JSON.parse(safe) as NotebookDatabaseState};
  } catch { return; }
}

export function deleteNotebookDatabase(scope: string, noteId: string): boolean {
  try {
    localStorage.removeItem(databaseStorageKey(scope,noteId));
    window.dispatchEvent(new Event(notebookDatabaseChangeEvent));
    return true;
  } catch { return false; }
}
