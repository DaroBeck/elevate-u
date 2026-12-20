import { validateNotebookState, type NotebookState } from "./notebook";

// The account-sync allowlist excludes the entire elevateu:notebook- namespace.
export const NOTEBOOK_SYNC_KEY = "elevateu:notebook-server:v1";
export const NOTEBOOK_SYNC_BYTES = 1_000_000;
const HISTORY_LENGTH = 3;
type Snapshot = { revision: number; notebook: NotebookState; savedAt: string };
type Envelope = { enabled: boolean; revision: number; notebook: NotebookState | null; versions: Snapshot[]; savedAt?: string };
export type NotebookSyncCommand = { body: unknown; remove: boolean };
const empty = (): Envelope => ({ enabled: false, revision: 0, notebook: null, versions: [] });

export function decodeNotebookSync(value?: string): Envelope {
  if (value === undefined) return empty();
  const data = JSON.parse(value) as Envelope;
  if (!data || typeof data.enabled !== "boolean" || !Number.isSafeInteger(data.revision) || data.revision < 1 || !Array.isArray(data.versions)) throw new Error("Stored Notebook sync is invalid");
  return data;
}

export function nextNotebookSync(current: Envelope, {body, remove}: NotebookSyncCommand, now = new Date()):
  Envelope | { error: string; status: number } {
  if (!body || typeof body !== "object" || !("revision" in body) || !Number.isSafeInteger(body.revision) || Number(body.revision) < 0)
    return { error: "Invalid Notebook sync request.", status: 400 };
  if (body.revision !== current.revision) return { error: "Notebook changed on another device.", status: 409 };
  if (remove) return !current.enabled ? current : { ...empty(), revision: current.revision + 1 };
  if (!current.enabled && (!("enable" in body) || body.enable !== true))
    return { error: "Enable Notebook sync before uploading.", status: 403 };
  const notebook = "notebook" in body ? validateNotebookState(body.notebook) : null;
  if (!notebook) return { error: "Invalid Notebook content.", status: 400 };
  if (new TextEncoder().encode(JSON.stringify(notebook)).byteLength > NOTEBOOK_SYNC_BYTES)
    return { error: "Notebook is too large to sync.", status: 413 };
  if (current.enabled && JSON.stringify(current.notebook) === JSON.stringify(notebook)) return current;
  const versions = current.enabled && current.notebook && current.savedAt
    ? [{ revision: current.revision, notebook: current.notebook, savedAt: current.savedAt }, ...current.versions].slice(0, HISTORY_LENGTH) : [];
  return { enabled: true, revision: current.revision + 1, notebook, versions, savedAt: now.toISOString() };
}
