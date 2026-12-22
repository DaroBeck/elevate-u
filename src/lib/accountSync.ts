// Rules shared by the account-sync endpoint (src/app/api/account-sync) and the
// browser side (src/components/sync/AccountSync.tsx). The Student Hub, question
// bank and past papers keep their data in localStorage under "elevateu:" keys;
// for a signed-in student those keys are mirrored to the database so they
// follow the student to any device.

export const SYNC_PREFIX = "elevateu:";
/** Not mirrored here: staff tools, the focus timer's running clock, and what
 *  Study Sync (src/components/study/StudySync.tsx) owns: the study workspace
 *  (subjects, mistakes) and past-paper completions, plain and account-scoped.
 *  Two systems writing the same keys would undo each other's merges.
 *  Notebook content and in-progress written paper work stay on this browser. */
const LOCAL_ONLY = ["elevateu:qbank-local:v3:", "elevateu:qbank-answers:", "elevateu:question-scores:", "elevateu:question-session-scores:", "elevateu:saved-question-refs:", "elevateu:staff", "elevateu:calendar-feed", "elevateu:external-calendars:", "elevateu:focus", "elevateu:study-account:", "elevateu:study-workspace:", "elevateu:paper-checklist:", "elevateu:my-notebook:", "elevateu:my-notebook-", "elevateu:notebook-", "elevateu:paper-working:", "elevateu:fresh-paper:", "elevateu:paper-private-answers:", "elevateu:paper-attempt:", "elevateu:planned-paper:"];
export const MAX_VALUE_LENGTH = 200_000;
export const MAX_KEYS = 300;
export const MAX_BATCH = 40;

const keyPattern = /^elevateu:[A-Za-z0-9:_.\-/]{1,180}$/;

/** Whether a storage key is mirrored to the account of `userId`. Keys that name
 *  another account (a different "user_…" id), or a guest, stay on the device. */
export function isSyncedKey(key: string, userId?: string) {
  if (!keyPattern.test(key) || LOCAL_ONLY.some(prefix => key.startsWith(prefix))) return false;
  if (/:visitor(?=:|$)/.test(key)) return false;          // a guest's copy; adopted under the account's own key
  const named = key.match(/user_[A-Za-z0-9]+/g);
  return !named || named.every(id => id === userId);
}

/** The key a guest's data ("…:visitor…") has once it belongs to `userId`. */
export function adoptedKey(key: string, userId: string) {
  if(LOCAL_ONLY.some(prefix=>key.startsWith(prefix)))return key;
  return key.replace(/:visitor(?=:|$)/, `:${userId}`);
}

/** A short fingerprint of a stored value, to tell whether it changed since the last sync. */
export function fingerprint(value: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < value.length; i++) h = Math.imul(h ^ value.charCodeAt(i), 0x01000193);
  return `${value.length.toString(36)}.${(h >>> 0).toString(36)}`;
}

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
const isObject = (v: unknown): v is Record<string, Json> => Boolean(v) && typeof v === "object" && !Array.isArray(v);
const identity = (v: Json) => isObject(v) && (typeof v.id === "string" || typeof v.path === "string")
  ? String(v.id ?? v.path) : JSON.stringify(v);

function mergeArrays(local: Json[], server: Json[]) {
  const seen = new Set(local.map(identity));
  return [...local, ...server.filter(v => !seen.has(identity(v)))];
}
function mergeField(local: Json, server: Json): Json {
  if (Array.isArray(local) && Array.isArray(server)) return mergeArrays(local, server);
  if (isObject(local) && isObject(server)) return { ...server, ...local };
  return local;
}

/** Both the device and the account changed a key since they last agreed: keep
 *  both sides' entries where the value is a list or a record (the device wins a
 *  clash), else the device's value. */
export function mergeStored(local: string, server: string): string {
  let a: Json, b: Json;
  try { a = JSON.parse(local); b = JSON.parse(server); } catch { return local; }
  if (Array.isArray(a) && Array.isArray(b)) return JSON.stringify(mergeArrays(a, b));
  if (isObject(a) && isObject(b)) {
    const out: Record<string, Json> = { ...b };
    for (const [k, v] of Object.entries(a)) out[k] = k in b ? mergeField(v, b[k]) : v;
    return JSON.stringify(out);
  }
  return local;
}

export type SyncItem = { key: string; value: string | null; base: number };
/** `conflict`: the account changed since `base`, and holds this value (null: deleted). `full`: the account is at MAX_KEYS. */
export type SyncResult = { key: string; t: number; conflict?: { value: string | null }; full?: true };

/** A push from the browser, checked: at most MAX_BATCH well-formed items. */
export function parsePush(body: unknown, userId: string): SyncItem[] | undefined {
  if (!isObject(body) || !Array.isArray(body.items) || body.items.length > MAX_BATCH) return;
  const items: SyncItem[] = [];
  for (const item of body.items) {
    if (!isObject(item)) return;
    const { key, value, base } = item;
    if (typeof key !== "string" || !isSyncedKey(key, userId)) return;
    if (value !== null && (typeof value !== "string" || value.length > MAX_VALUE_LENGTH)) return;
    if (typeof base !== "number" || !Number.isFinite(base) || base < 0) return;
    items.push({ key, value, base });
  }
  return items;
}
