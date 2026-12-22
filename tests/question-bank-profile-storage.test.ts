import assert from "node:assert/strict";
import test from "node:test";
import { fingerprint, isSyncedKey } from "../src/lib/accountSync";
import { bankScoreStorageKey, parseBankScores, type BankQuestionScore } from "../src/lib/questionBankMarks";
import { bankStorageKey, bankStorageKeys, readBankScoreStore, writeBankScores, readBankBookmarkStore, writeBankBookmarks,
  legacyBookmarks, legacySessionScores, retainLegacyBankProvenance, type BankStorage } from "../src/lib/questionBankStorage";

class Store implements BankStorage {
  private values = new Map<string, string>();
  fail: string | undefined;
  get length() { return this.values.size; }
  key(i: number) { return [...this.values.keys()][i] ?? null; }
  getItem(k: string) { return this.values.get(k) ?? null; }
  setItem(k: string, v: string) { if (k === this.fail) throw Error("quota"); this.values.set(k, v); }
  removeItem(k: string) { if (k === this.fail) throw Error("quota"); this.values.delete(k); }
}

const mark = (n: number): BankQuestionScore => ({ awarded: n % 3, max: 2, method: "self", at: n + 1 });
test("scores and bookmarks scale beyond the previous caps with no silent truncation", () => {
  const store = new Store();
  const many = Object.fromEntries(Array.from({length: 2000}, (_, i) => ["q" + i, mark(i)]));
  assert.equal(Object.keys(parseBankScores(JSON.stringify(many))).length, 2000);
  assert.ok(writeBankScores(store, "user_a", "scores", many));
  assert.ok(writeBankScores(store, "user_a", "session-scores", many));
  assert.deepEqual(readBankScoreStore(store, "user_a", "scores"), many);
  assert.deepEqual(readBankScoreStore(store, "user_a", "session-scores"), many);
  assert.ok(writeBankBookmarks(store, "user_a", Object.keys(many), true));
  assert.equal(readBankBookmarkStore(store, "user_a").length, 2000);
  assert.ok(writeBankBookmarks(store, "user_a", ["q1"], false));
  assert.equal(readBankBookmarkStore(store, "user_a").length, 1999);
  assert.ok(writeBankScores(store, "user_a", "scores", {q1: undefined}));
  assert.equal(readBankScoreStore(store, "user_a", "scores").q1, undefined);
  assert.equal(readBankScoreStore(store, "user_a", "session-scores").q1.awarded, 1);
});

test("shared browser profiles, including guest, never read or overwrite each other's data", () => {
  const store = new Store();
  store.setItem(bankScoreStorageKey, JSON.stringify({ unknown: mark(0) }));
  assert.ok(writeBankScores(store, "user_a", "scores", { q1: mark(1) }));
  assert.ok(writeBankScores(store, "user_b", "scores", { q1: mark(2) }));
  assert.ok(writeBankBookmarks(store, "user_a", ["q1", "q2"], true));
  assert.ok(writeBankBookmarks(store, "visitor", ["q3"], true));
  assert.deepEqual(readBankScoreStore(store, "user_a", "scores"), {q1: mark(1)});
  assert.deepEqual(readBankScoreStore(store, "user_b", "scores"), {q1: mark(2)});
  assert.deepEqual(readBankScoreStore(store, "visitor", "scores"), {});
  assert.deepEqual(readBankBookmarkStore(store, "user_b"), []);
  assert.deepEqual(readBankBookmarkStore(store, "visitor"), ["q3"]);
  assert.ok(store.getItem(bankScoreStorageKey));
  assert.ok(bankStorageKeys(store, "user_a").every(key => !isSyncedKey(key, "user_a")));
});

test("only an exact previously synced value with a named owner is migrated, once", () => {
  const store = new Store();
  const raw = JSON.stringify({ q1: mark(1), q2: mark(2) });
  const bookmarks = '["q1","q2"]';
  store.setItem(bankScoreStorageKey, raw);
  store.setItem(legacyBookmarks, bookmarks);
  store.setItem(legacySessionScores, JSON.stringify({ q3: mark(3) }));
  store.setItem("elevateu-account-sync", JSON.stringify({ account: "user_a", synced: {
    [bankScoreStorageKey]: { h: fingerprint(raw), t: 1 }, [legacyBookmarks]: { h: fingerprint(bookmarks), t: 2 },
    [legacySessionScores]: { h: fingerprint("{}"), t: 3 },
  }}));
  assert.deepEqual(readBankScoreStore(store, "user_b", "scores"), {});
  assert.deepEqual(readBankScoreStore(store, "user_a", "scores"), {q1: mark(1), q2: mark(2)});
  assert.deepEqual(readBankBookmarkStore(store, "user_a").sort(), ["q1","q2"]);
  assert.deepEqual(readBankScoreStore(store, "user_a", "session-scores"), {});
  assert.ok(writeBankScores(store, "user_a", "scores", {q1: undefined}));
  assert.ok(writeBankBookmarks(store, "user_a", ["q1"], false));
  assert.equal(readBankScoreStore(store, "user_a", "scores").q1, undefined);
  assert.deepEqual(readBankBookmarkStore(store, "user_a"), ["q2"]);
  assert.equal(store.getItem(bankScoreStorageKey), raw);
});

test("quota failure does not clear existing records; multi-bucket writes roll back", () => {
  const store = new Store();
  assert.ok(writeBankScores(store, "user_a", "scores", { q1: mark(1), q2: mark(2) }));
  const initial = readBankScoreStore(store, "user_a", "scores");
  const keys = bankStorageKeys(store, "user_a", "scores");
  assert.equal(keys.length, 2);
  store.fail = keys[1];
  assert.equal(writeBankScores(store, "user_a", "scores", { q1: mark(3), q2: mark(4) }), false);
  assert.deepEqual(readBankScoreStore(store, "user_a", "scores"), initial);
  assert.ok(bankStorageKey("user_a", "history").startsWith("elevateu:qbank-local:v3:user_a:"));
});

test("discarding obsolete sync metadata retains ownership evidence for the exact old value", () => {
  const store = new Store();
  const raw = JSON.stringify({q1: mark(1)});
  store.setItem(bankScoreStorageKey, raw);
  retainLegacyBankProvenance(store, "user_a", {[bankScoreStorageKey]: {h:fingerprint(raw),t:123}});
  store.setItem("elevateu-account-sync", JSON.stringify({ account:"user_b",synced:{} }));
  assert.deepEqual(readBankScoreStore(store, "user_b", "scores"), {});
  assert.deepEqual(readBankScoreStore(store, "user_a", "scores"), {q1:mark(1)});
  assert.equal(store.getItem(bankScoreStorageKey), raw);
});
