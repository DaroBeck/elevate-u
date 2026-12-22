import { scopedStudyPrefix, studyDataKey } from "./accountStudyScope";
import { readPaperScoreHistory } from "./paperScoreHistory";
import { bankScoreStorageKey, mergeBankScores } from "./questionBankMarks";
import { bankStorageKeys, legacySessionScores, ownedLegacyBankValue, readBankScoreStore } from "./questionBankStorage";
import { parseStudy } from "./studyWorkspace";

export type BrowserProgressStore = Pick<Storage, "length" | "key" | "getItem" | "setItem" | "removeItem">;
export type BrowserProgressCategory = "subjects" | "ratings" | "scores" | "bankScores";
export type PortableProgressCategory = BrowserProgressCategory | "accountSubjects";

const ratingsKey = "elevateu:subject-checklist:v1:";
const scoresKey = "elevateu:pastpapers:";
const historyKey = "elevateu:pastpaper-score-history:v1:";
const labelsKey = "elevateu:paper-score-labels:v1:";

function slots(storage: BrowserProgressStore) {
  return Array.from({length: storage.length}, (_, i) => storage.key(i)).filter((key): key is string => Boolean(key));
}
function object(raw: string | null): Record<string, unknown> | undefined {
  try {
    const parsed: unknown = JSON.parse(raw ?? "null");
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed as Record<string, unknown> : undefined;
  } catch { return undefined; }
}
function ratingSlots(key: string, scope: string | null) {
  if (key.startsWith(ratingsKey)) return { source: "browser", course: key.slice(ratingsKey.length) };
  const prefix = scope && scopedStudyPrefix(scope) + ratingsKey;
  if (prefix && key.startsWith(prefix)) return { source: "signed-in browser", course: key.slice(prefix.length) };
}

export function exportPortableProgress(storage: BrowserProgressStore, selected: ReadonlySet<PortableProgressCategory>, scope: string | null, now: Date, bankOwner: string | null = null) {
  const keys = slots(storage);
  const archives = new Set(keys.flatMap(key =>
    [scoresKey, historyKey].flatMap(prefix => key.startsWith(prefix) ? [key.slice(prefix.length)] : [])));
  return {
    format: "ElevateU portable progress",
    version: 1,
    exportedAt: now.toISOString(),
    ...(selected.has("subjects") && { browserSubjects: parseStudy(storage.getItem(studyDataKey)).subjects }),
    ...(scope && selected.has("accountSubjects") && {
      syncedSubjectsCachedInThisBrowser: parseStudy(storage.getItem(scopedStudyPrefix(scope) + studyDataKey)).subjects,
    }),
    ...(selected.has("ratings") && { checklistRatings: keys.flatMap(key => {
      const item = ratingSlots(key, scope);
      if (!item) return [];
      const value = object(storage.getItem(key));
      const ratings = Object.entries(value ?? {}).flatMap(([topicId, rating]) =>
        rating === "practice" || rating === "confident" ? [{topicId, rating}] : []);
      return ratings.length ? [{...item, ratings}] : [];
    }) }),
    ...(selected.has("bankScores") && { questionBankMarks: bankOwner ? mergeBankScores(readBankScoreStore(storage, bankOwner, "scores"), readBankScoreStore(storage, bankOwner, "session-scores")) : {} }),
    ...(selected.has("scores") && { paperScores: [...archives].sort().flatMap(archive => {
      const labels = object(storage.getItem(labelsKey + archive));
      return Object.entries(readPaperScoreHistory(storage, archive)).map(([paper, attempts]) => {
        const label = labels && Object.hasOwn(labels, paper) ? labels[paper] : undefined;
        const meta = label && typeof label === "object" ? label as Record<string, unknown> : undefined;
        return {
          archive, paper,
          ...(typeof meta?.label === "string" && {label: meta.label}),
          ...(typeof meta?.max === "number" && {maxMarks: meta.max}),
          attempts: attempts.map(({ value, mode, at }) => ({ value, mode, recordedAt: at ? new Date(at).toJSON() : null })),
        };
      });
    }) }),
  };
}

/** Never clear account-backed subjects, sync settings/baselines, answers or paper checkmarks. */
export function clearPortableProgress(storage: BrowserProgressStore, selected: ReadonlySet<BrowserProgressCategory>, scope: string | null, bankOwner: string | null = null) {
  const changes = new Map<string, { previous: string; next: string | null }>();
  if (selected.has("subjects")) {
    const previous = storage.getItem(studyDataKey);
    const workspace = object(previous);
    const {subjects,subjectRemovals} = parseStudy(previous);
    if (previous && workspace && subjects.length) {
      const at = Date.now();
      const removed = new Set(subjects.map(s=>s.path));
      changes.set(studyDataKey, {previous,next:JSON.stringify({...workspace,subjects:[],subjectRemovals:[
        ...subjects.map(s=>({path:s.path,at})), ...(subjectRemovals ?? []).filter(row=>!removed.has(row.path)),
      ].slice(0,48)})});
    }
  }
  // Finish any verifiable legacy migration before clearing its local copy; the
  // migration marker prevents an old retained record from reappearing.
  if (selected.has("bankScores") && bankOwner) {
    readBankScoreStore(storage, bankOwner, "scores");
    readBankScoreStore(storage, bankOwner, "session-scores");
    if (ownedLegacyBankValue(storage, bankOwner, bankScoreStorageKey) !== null || ownedLegacyBankValue(storage, bankOwner, legacySessionScores) !== null)
      throw Error("Complete legacy recovery before clearing question scores.");
  }
  const bankScoreKeys = bankOwner ? new Set([
    ...bankStorageKeys(storage, bankOwner, "scores"),
    ...bankStorageKeys(storage, bankOwner, "session-scores"),
  ]) : new Set<string>();
  for (const key of slots(storage)) {
    if (!(selected.has("bankScores") && bankScoreKeys.has(key)) &&
        !(selected.has("ratings") && ratingSlots(key, scope)) &&
        !(selected.has("scores") && [scoresKey, historyKey, labelsKey].some(prefix => key.startsWith(prefix)))) continue;
    const previous = storage.getItem(key);
    if (previous !== null) changes.set(key, { previous, next: null });
  }
  const applied: string[] = [];
  try {
    for (const [key, {next}] of changes) {
      if (next === null) storage.removeItem(key);
      else storage.setItem(key, next);
      applied.push(key);
    }
  } catch (error) {
    // Each localStorage operation is atomic; roll back any earlier successful operations on failure.
    for (const key of applied.reverse()) {
      try { storage.setItem(key, changes.get(key)!.previous); } catch { /* Browser might now deny all writes. */ }
    }
    throw error;
  }
  return changes.size;
}
