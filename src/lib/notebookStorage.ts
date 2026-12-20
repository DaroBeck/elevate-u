import { initialNotebookState, validateNotebookState, type NotebookState } from "./notebook";

export const NOTEBOOK_STORAGE_PREFIX = "elevateu:my-notebook:v1:";
export const NOTEBOOK_BACKUP_FILE_LIMIT = 5_000_000;
type WebStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;
export type NotebookLoadResult = { ok: true; state: NotebookState; revision: number; recovered: boolean } | { ok: false; error: string };
export type NotebookSaveResult = { ok: true; revision: number } | { ok: false; error: string; reason: "storage" | "quota" | "conflict" | "corrupt" };
interface Envelope { kind: "elevateu.notebook.local"; revision: number; state: NotebookState }

export function notebookStorageKeys(scope?: string) {
  const key = NOTEBOOK_STORAGE_PREFIX + (scope ? "account:" + encodeURIComponent(scope) : "guest");
  return { key, recovery: key + ":recovery" };
}
function browserStorage(override?: WebStorage): WebStorage {
  if (override) return override;
  if (typeof window === "undefined") throw new Error("No browser storage");
  return window.localStorage;
}
function readEnvelope(raw: string | null): Envelope | null {
  if (!raw || raw.length > NOTEBOOK_BACKUP_FILE_LIMIT) return null;
  try {
    const parsed = JSON.parse(raw);
    if (parsed?.kind === "elevateu.notebook.local") {
      if (!Number.isSafeInteger(parsed.revision) || parsed.revision < 1) return null;
      const state = validateNotebookState(parsed.state);
      return state ? { kind: parsed.kind, revision: parsed.revision, state } : null;
    }
    const state = validateNotebookState(parsed);
    return state ? { kind: "elevateu.notebook.local", revision: 0, state } : null;
  } catch { return null }
}

export function loadNotebook(scope?: string, override?: WebStorage): NotebookLoadResult {
  try {
    const storage = browserStorage(override);
    const { key, recovery } = notebookStorageKeys(scope);
    const raw = storage.getItem(key);
    const primary = readEnvelope(raw);
    if (primary) return { ok: true, state: primary.state, revision: primary.revision, recovered: false };
    const backupRaw = storage.getItem(recovery);
    const backup = readEnvelope(backupRaw);
    if (backup) return { ok: true, state: backup.state, revision: backup.revision, recovered: true };
    if (raw !== null || backupRaw !== null) return { ok: false, error: "The saved notebook couldn’t be read. Your browser data hasn’t been replaced." };
    return { ok: true, state: initialNotebookState(), revision: 0, recovered: false };
  } catch {
    return { ok: false, error: "This browser won’t let ElevateU read its saved notes." };
  }
}

export function saveNotebook(state: NotebookState, scope?: string, expectedRevision?: number, override?: WebStorage, options?:{forgetPrevious?:boolean}): NotebookSaveResult {
  try {
    const storage = browserStorage(override);
    const { key, recovery } = notebookStorageKeys(scope);
    const raw = storage.getItem(key);
    const primary = readEnvelope(raw);
    const backupRaw = primary ? null : storage.getItem(recovery);
    const backup = primary ? null : readEnvelope(backupRaw);
    if (!primary && !backup && (raw !== null || backupRaw !== null)) {
      return { ok: false, reason: "corrupt", error: "Saved notes couldn’t be read safely. Changes haven’t overwritten them." };
    }
    const current = primary ?? backup;
    const revision = current?.revision ?? 0;
    if (expectedRevision !== undefined && revision !== expectedRevision) {
      return { ok: false, reason: "conflict", error: "This notebook changed in another tab. Export this tab’s notes before reloading if you need to keep both versions." };
    }
    const serialized = JSON.stringify({ kind: "elevateu.notebook.local", revision: revision + 1, state } satisfies Envelope);
    if (serialized.length > NOTEBOOK_BACKUP_FILE_LIMIT) return { ok: false, reason: "quota", error: "This notebook is too large for browser storage. Export a backup before removing anything." };
    try {
      storage.setItem(key, serialized);
    } catch (error) {
      if (!(typeof error === "object" && error && "name" in error && (error.name === "QuotaExceededError" || error.name === "NS_ERROR_DOM_QUOTA_REACHED")) || primary === null) throw error;
      // Prefer keeping the newest valid copy over a redundant older snapshot.
      // An atomic localStorage write leaves the primary unchanged on failure.
      storage.removeItem(recovery);
      storage.setItem(key, serialized);
    }
    if (options?.forgetPrevious) {
      // A deliberate permanent deletion must not retain the earlier private
      // contents as a valid recovery snapshot. The new primary is already saved.
      try { storage.setItem(recovery, serialized); }
      catch { storage.removeItem(recovery); }
    } else if (primary && raw !== null) {
      try { storage.setItem(recovery, raw); } catch { /* The current copy was saved successfully. */ }
    }
    return { ok: true, revision: revision + 1 };
  } catch (error) {
    if (typeof error === "object" && error && "name" in error && (error.name === "QuotaExceededError" || error.name === "NS_ERROR_DOM_QUOTA_REACHED")) {
      return { ok: false, reason: "quota", error: "This browser’s storage is full. Your previous notes are still saved; export this tab’s notes before closing it." };
    }
    return { ok: false, reason: "storage", error: "This browser won’t let ElevateU save these changes. Export a backup to keep them." };
  }
}

export {
  exportNotebookBackup, exportNotebookMarkdown, importNotebookMarkdown, mergeNotebookBackup, notebookFilename, parseNotebookBackup,
} from "./notebookBackup";
