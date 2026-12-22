// The browser half of account sync (src/components/sync/AccountSync.tsx runs it),
// written against small interfaces so tests can play two devices against a fake account.
import { retainLegacyBankProvenance } from "./questionBankStorage";
import { MAX_BATCH, SYNC_PREFIX, adoptedKey, fingerprint, isSyncedKey, mergeStored, type SyncResult } from "./accountSync";

export type SyncStorage = Pick<Storage, "getItem" | "setItem" | "removeItem" | "key" | "length">;
export type SyncDeps = {
  storage: SyncStorage;
  /** GET (no body) or POST to /api/account-sync. */
  request: (body?: string, keepalive?: boolean) => Promise<unknown>;
  /** A key changed under the page's widgets. */
  announce: (key: string) => void;
  status: (s: "saving" | "saved" | "unavailable" | "offline" | "signed-out") => void;
};

/** What this browser last agreed with the account on, per key: the value's
 *  fingerprint and the account's version time. Kept outside the synced keys. */
type Meta = { account?: string; synced: Record<string, { h: string; t: number }> };
export const META_KEY = "elevateu-account-sync";

export function createSync({ storage, request, announce, status }: SyncDeps) {
  let meta: Meta = load();
  function load(): Meta {
    try {
      const raw = JSON.parse(storage.getItem(META_KEY) ?? "{}");
      const account=typeof raw.account === "string" ? raw.account : undefined;
      retainLegacyBankProvenance(storage, account, raw.synced);
      // Older clients may still have metadata for keys no longer handled by sync.
      // Drop the bookkeeping, never the device’s private data.
      const synced=raw.synced && typeof raw.synced === "object"
        ? Object.fromEntries(Object.entries(raw.synced).filter(([key])=>isSyncedKey(key,account))) as Meta["synced"] : {};
      return { account, synced };
    } catch { return { synced: {} }; }
  }
  const save = () => { try { storage.setItem(META_KEY, JSON.stringify(meta)); } catch { /* full: sync again next visit */ } };
  const keys = () => {
    const out: string[] = [];
    for (let i = 0; i < storage.length; i++) { const k = storage.key(i); if (k?.startsWith(SYNC_PREFIX)) out.push(k); }
    return out;
  };
  function write(key: string, value: string | null) {
    try { if (value === null) storage.removeItem(key); else storage.setItem(key, value); announce(key); } catch { /* keep the device's copy */ }
  }
  const unsent = (userId: string) => keys().filter(k => isSyncedKey(k, userId) && meta.synced[k]?.h !== fingerprint(storage.getItem(k) ?? ""));

  /** Signed out: the account's copy stays in the account; take it off this
   *  browser, unless something here never reached the account. */
  function signedOut() {
    meta = load();
    if (meta.account && !unsent(meta.account).length) {
      for (const k of Object.keys(meta.synced)) write(k, null);
      meta = { synced: {} };
      save();
    }
    status("signed-out");
  }

  /** Signed in as `userId`: set the browser up for that account. */
  function begin(userId: string) {
    meta = load();
    if (meta.account && meta.account !== userId) {
      // Another account's data is on this browser (it is saved in that account).
      for (const k of Object.keys(meta.synced)) write(k, null);
      meta = { synced: {} };
    }
    if (!meta.account) {
      // A guest's data on this browser becomes the student's own.
      for (const k of keys()) {
        const to = adoptedKey(k, userId);
        if (to !== k && isSyncedKey(to,userId) && storage.getItem(to) === null) write(to, storage.getItem(k));
      }
    }
    meta.account = userId;
    save();
  }

  let busy = false;
  async function push(userId: string, keepalive = false) {
    if (busy) return;
    const removed = Object.keys(meta.synced).filter(k => storage.getItem(k) === null);
    const items = [...unsent(userId), ...removed].slice(0, MAX_BATCH)
      .map(key => ({ key, value: storage.getItem(key), base: meta.synced[key]?.t ?? 0 }));
    if (!items.length) return;
    busy = true;
    status("saving");
    try {
      const data = await request(JSON.stringify({ items }), keepalive) as { enabled?: boolean; results?: SyncResult[] };
      if (!data?.enabled || !data.results) { status("unavailable"); return; }
      const sent = new Map(items.map(i => [i.key, i.value]));
      for (const r of data.results) {
        if (r.full || !sent.has(r.key) || !isSyncedKey(r.key,userId)) continue;
        if (r.conflict) {
          // The account changed meanwhile: merge here; the next round sends the result.
          const local = storage.getItem(r.key);
          const theirs = r.conflict.value;
          const merged = theirs === null ? local : local === null ? theirs : mergeStored(local, theirs);
          if (theirs === null) delete meta.synced[r.key]; else meta.synced[r.key] = { h: fingerprint(theirs), t: r.t };
          if (merged !== local) write(r.key, merged);
          continue;
        }
        const value = sent.get(r.key);
        if (value === null || value === undefined) delete meta.synced[r.key];
        else meta.synced[r.key] = { h: fingerprint(value), t: r.t };
      }
      save();
      status("saved");
    } catch { status("offline"); } finally { busy = false; }
  }

  async function pull(userId: string) {
    status("saving");
    try {
      const data = await request() as { enabled?: boolean; items?: { key: string; value: string; t: number }[] };
      if (!data?.enabled || !data.items) { status("unavailable"); return false; }
      const onServer = new Set<string>();
      for (const { key, value, t } of data.items) {
        if (!isSyncedKey(key, userId)) continue;
        onServer.add(key);
        const local = storage.getItem(key);
        const known = meta.synced[key];
        const localChanged = local !== null && known?.h !== fingerprint(local);
        if (known?.t === t) continue;                       // the account has nothing new
        if (!localChanged) { if (local !== value) write(key, value); }      // only the account changed
        else { const merged = mergeStored(local, value); if (merged !== local) write(key, merged); }   // both: keep both
        meta.synced[key] = { h: fingerprint(value), t };
      }
      // Gone from the account (deleted on another device): delete here too, unless changed here since.
      for (const [key, known] of Object.entries(meta.synced)) {
        if (onServer.has(key)) continue;
        const local = storage.getItem(key);
        if (local !== null && known.h === fingerprint(local)) write(key, null);
        delete meta.synced[key];
      }
      save();
      await push(userId);
      status("saved");
      return true;
    } catch { status("offline"); return false; }
  }

  return { begin, pull, push, signedOut };
}
