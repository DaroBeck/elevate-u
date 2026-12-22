// Question Bank data is intentionally browser-local until private account sync is
// explicitly enabled with a compatible storage format. Every key names its owner.
import { fingerprint } from "./accountSync";
import { bankScoreStorageKey, mergeBankScores, parseBankScores, type BankQuestionScore } from "./questionBankMarks";

export type BankStorage = Pick<Storage, "getItem" | "setItem" | "removeItem" | "length" | "key">;
export const bankLocalPrefix = "elevateu:qbank-local:v3:";
export const legacySessionScores = "elevateu:question-session-scores:v1";
export const legacyBookmarks = "elevateu:saved-question-refs:v1";
export const legacyAnswers = "elevateu:qbank-answers:v1";
export const legacyAnswerPrefix = "elevateu:qbank-answers:v2:";

export const bankOwnerPrefix = (owner: string) => bankLocalPrefix + encodeURIComponent(owner) + ":";
export const bankStorageKey = (owner: string, kind: string, suffix?: string) =>
  bankOwnerPrefix(owner) + kind + (suffix === undefined ? "" : ":" + suffix);

export function storageKeys(storage: BankStorage) {
  return Array.from({ length: storage.length }, (_, i) => storage.key(i)).filter((key): key is string => key !== null);
}
export function bankStorageKeys(storage: BankStorage, owner: string, kind?: string) {
  const prefix = kind === undefined ? bankOwnerPrefix(owner) : bankStorageKey(owner, kind);
  return storageKeys(storage).filter(key => kind === undefined ? key.startsWith(prefix) : key === prefix || key.startsWith(prefix + ":"));
}

export function questionIdIsValid(id: string) {
  return /^[a-z0-9][a-z0-9_.:-]{0,249}$/i.test(id) && !["constructor", "__proto__", "prototype"].includes(id);
}

// 256 deterministic buckets: a small edit rewrites only its bucket, not a
// growing global record. There is no question-count cap or eviction.
export function bankBucket(id: string) {
  let hash = 2166136261;
  for (let i = 0; i < id.length; i++) hash = Math.imul(hash ^ id.charCodeAt(i), 16777619);
  return (hash & 255).toString(16).padStart(2, "0");
}

function isLegacyBankKey(key: string) {
  return key === bankScoreStorageKey || key === legacySessionScores || key === legacyBookmarks ||
    key === legacyAnswers || key.startsWith(legacyAnswerPrefix) ||
    key.startsWith("eu-qbank-practice:") || key.startsWith("eu-qbank-history:");
}

const marker = (owner: string, key: string) => bankStorageKey(owner, "legacy-imported", encodeURIComponent(key));
const provenanceKey = (owner: string, key: string) => bankStorageKey(owner, "legacy-provenance", encodeURIComponent(key));
function verifiedFingerprint(raw: string, evidence: { h?: string; t?: number } | null | undefined) {
  return evidence?.h === fingerprint(raw) && typeof evidence.t === "number" && Number.isFinite(evidence.t) && evidence.t > 0;
}
/** If the optional sync engine discards obsolete metadata later, keep only
 * exact, verified local ownership evidence. This never imports or syncs data. */
export function retainLegacyBankProvenance(storage: BankStorage, owner: string | undefined, synced: Record<string, unknown> | undefined) {
  if (!owner || owner === "visitor" || !synced) return;
  for (const [key, value] of Object.entries(synced)) {
    if (!isLegacyBankKey(key) || !value || typeof value !== "object") continue;
    try {
      const raw = storage.getItem(key);
      const evidence = value as { h?: string; t?: number };
      if (raw !== null && verifiedFingerprint(raw, evidence)) storage.setItem(provenanceKey(owner, key), JSON.stringify(evidence));
    } catch { /* existing ownership metadata remains if no separate proof fits */ }
  }
}
export function markLegacyImported(storage: BankStorage, owner: string, key: string) {
  storage.setItem(marker(owner, key), "1");
}

/** A previous account-sync record is evidence only for the named owner and
 * exact unchanged value. Unsynced/unlabelled data is never assigned to a new
 * account (including the visitor); it remains in its original keys. */
export function ownedLegacyBankValue(storage: BankStorage, owner: string, key: string): string | null {
  if (owner === "visitor" || !isLegacyBankKey(key) || storage.getItem(marker(owner, key))) return null;
  const raw = storage.getItem(key);
  if (raw === null) return null;
  try {
    const meta = JSON.parse(storage.getItem("elevateu-account-sync") ?? "{}");
    const retained = JSON.parse(storage.getItem(provenanceKey(owner, key)) ?? "null");
    return (meta.account === owner && verifiedFingerprint(raw, meta.synced?.[key])) || verifiedFingerprint(raw, retained) ? raw : null;
  } catch { return null; }
}
export function hasRetainedLegacyBankData(storage: BankStorage, owner: string) {
  return storageKeys(storage).some(key => isLegacyBankKey(key) && !storage.getItem(marker(owner, key)));
}

export type ScoreKind = "scores" | "session-scores";
const previousKey = (kind: ScoreKind) => kind === "scores" ? bankScoreStorageKey : legacySessionScores;

export function readScoreBuckets(storage: BankStorage, owner: string, kind: ScoreKind) {
  const out: Record<string, BankQuestionScore> = {};
  for (const key of bankStorageKeys(storage, owner, kind)) Object.assign(out, parseBankScores(storage.getItem(key)));
  return out;
}

export function scoreBucketChanges(storage: BankStorage, owner: string, kind: ScoreKind,
  changes: Readonly<Record<string, BankQuestionScore | undefined>>) {
  const buckets = new Map<string, Record<string, BankQuestionScore>>();
  for (const [id, value] of Object.entries(changes)) {
    if (!questionIdIsValid(id)) throw Error("Invalid question");
    const key = bankStorageKey(owner, kind, bankBucket(id));
    const group = buckets.get(key) ?? parseBankScores(storage.getItem(key));
    if (value === undefined) delete group[id]; else group[id] = value;
    buckets.set(key, group);
  }
  return new Map([...buckets].map(([key, group]) => [key, Object.keys(group).length ? JSON.stringify(group) : null]));
}

/** Every localStorage operation is atomic; roll back earlier writes if a later
 * bucket cannot be saved. Never evict an old score/bookmark to make room. */
export function saveBankChanges(storage: BankStorage, changes: ReadonlyMap<string, string | null>) {
  const applied: { key: string; previous: string | null }[] = [];
  try {
    for (const [key, next] of changes) {
      const previous = storage.getItem(key);
      if (previous === next) continue;
      if (next === null) storage.removeItem(key); else storage.setItem(key, next);
      applied.push({ key, previous });
    }
    return true;
  } catch {
    for (const { key, previous } of applied.reverse()) {
      try { if (previous === null) storage.removeItem(key); else storage.setItem(key, previous); } catch { /* device denied all writes; existing untouched buckets remain safe */ }
    }
    return false;
  }
}

export function readBankScoreStore(storage: BankStorage, owner: string, kind: ScoreKind) {
  const current = readScoreBuckets(storage, owner, kind);
  const oldKey = previousKey(kind);
  const raw = ownedLegacyBankValue(storage, owner, oldKey);
  if (raw === null) return current;
  const old = parseBankScores(raw);
  const merged = mergeBankScores(current, old);
  if (saveBankChanges(storage, scoreBucketChanges(storage, owner, kind, merged))) {
    try { markLegacyImported(storage, owner, oldKey); } catch { /* retry later; timestamp merge is idempotent */ }
  }
  return merged;
}

export function writeBankScores(storage: BankStorage, owner: string, kind: ScoreKind,
  changes: Readonly<Record<string, BankQuestionScore | undefined>>) {
  // Complete any verifiable migration before changing or removing an answer;
  // otherwise a still-pending legacy copy could later resurrect it.
  if (ownedLegacyBankValue(storage, owner, previousKey(kind)) !== null) readBankScoreStore(storage, owner, kind);
  if (ownedLegacyBankValue(storage, owner, previousKey(kind)) !== null) return false;
  return saveBankChanges(storage, scoreBucketChanges(storage, owner, kind, changes));
}

export function parseBankBookmarks(raw: string | null): string[] {
  try {
    const value: unknown = JSON.parse(raw ?? "[]");
    return Array.isArray(value) ? [...new Set(value.filter((id): id is string => typeof id === "string" && questionIdIsValid(id)))] : [];
  } catch { return []; }
}

function readBookmarkBuckets(storage: BankStorage, owner: string) {
  return [...new Set(bankStorageKeys(storage, owner, "bookmarks").flatMap(key => parseBankBookmarks(storage.getItem(key))))];
}
function bookmarkChanges(storage: BankStorage, owner: string, ids: readonly string[], save: boolean) {
  const buckets = new Map<string, Set<string>>();
  for (const id of ids) {
    if (!questionIdIsValid(id)) throw Error("Invalid question");
    const key = bankStorageKey(owner, "bookmarks", bankBucket(id));
    const group = buckets.get(key) ?? new Set(parseBankBookmarks(storage.getItem(key)));
    if (save) group.add(id); else group.delete(id);
    buckets.set(key, group);
  }
  return new Map([...buckets].map(([key, group]) => [key, group.size ? JSON.stringify([...group]) : null]));
}
export function readBankBookmarkStore(storage: BankStorage, owner: string) {
  const current = readBookmarkBuckets(storage, owner);
  const raw = ownedLegacyBankValue(storage, owner, legacyBookmarks);
  if (raw === null) return current;
  const old = parseBankBookmarks(raw);
  if (saveBankChanges(storage, bookmarkChanges(storage, owner, old, true))) {
    try { markLegacyImported(storage, owner, legacyBookmarks); } catch { /* retain source */ }
  }
  return [...new Set([...current, ...old])];
}
export function writeBankBookmarks(storage: BankStorage, owner: string, ids: readonly string[], save: boolean) {
  if (ownedLegacyBankValue(storage, owner, legacyBookmarks) !== null) readBankBookmarkStore(storage, owner);
  if (ownedLegacyBankValue(storage, owner, legacyBookmarks) !== null) return false;
  return saveBankChanges(storage, bookmarkChanges(storage, owner, ids, save));
}

/** The session is the authority on submission. Protect its persisted answers
 * even when another tab's stale practice UI has not yet received an update. */
export function bankPracticeSubmitted(storage: BankStorage, owner: string, questionId: string) {
  const attempt = /^(try-[a-z0-9-]+):/i.exec(questionId)?.[1];
  if (!attempt) return false;
  for (const key of bankStorageKeys(storage, owner, "practice-session")) {
    if (!key.endsWith(":" + attempt)) continue;
    const raw = storage.getItem(key);
    if (raw === null) continue;
    const value = JSON.parse(raw);
    if (typeof value?.submittedAt === "number" && Number.isFinite(value.submittedAt) && value.submittedAt > 0) return true;
  }
  return false;
}
