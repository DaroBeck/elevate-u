import assert from "node:assert/strict";
import test from "node:test";
import { scopedStudyPrefix, studyDataKey, paperRecordPrefix } from "../src/lib/accountStudyScope";
import { buildSyncBatch, progressData, accountBaseline } from "../src/components/study/accountProgressDevice";
import { bankStorageKey, bankBucket } from "../src/lib/questionBankStorage";
import { clearPortableProgress, exportPortableProgress, type BrowserProgressStore } from "../src/lib/portableProgress";

const first = scopedStudyPrefix("fictional-test-user-1"), second = scopedStudyPrefix("fictional-test-user-2");
const archive = "gcse/biology/aqa";
const ratings = "elevateu:subject-checklist:v1:/" + archive;
const scores = "elevateu:pastpapers:" + archive;
const history = "elevateu:pastpaper-score-history:v1:" + archive;
const labels = "elevateu:paper-score-labels:v1:" + archive;
const subject = { path: "/" + archive, name: "Biology", level: "GCSE", board: "AQA" };
const subjectData = { subjects: [subject], recent: [{ subject, href: subject.path, label: "Recently opened", at: 2 }], mistakes: [{ id: "case", createdAt: 2, dueAt: 3, title: "Fixture", notes: "Do not export these notes" }] };

function fixture() {
  const data = new Map(Object.entries({
    [studyDataKey]: JSON.stringify(subjectData),
    [first + studyDataKey]: JSON.stringify(subjectData),
    [second + studyDataKey]: JSON.stringify(subjectData),
    [first + "baseline"]: JSON.stringify([{ kind:"subject",itemKey:subject.path,value:subject,revision:1 }]),
    [first + "enabled"]: "yes",
    [first + paperRecordPrefix + archive]: "{}",
    [ratings]: JSON.stringify({ "fixture-topic": "practice", unsupported: "not-a-rating" }),
    [first + ratings]: JSON.stringify({ "fixture-topic": "confident" }),
    [second + ratings]: JSON.stringify({ "different-account-example": "confident" }),
    [scores]: JSON.stringify({ "fixture-paper": "62", "old-paper": "30" }),
    [history]: JSON.stringify({ "fixture-paper": [{id: "internal-attempt-id", value: "62", mode: "timed", at: 2000}] }),
    [labels]: JSON.stringify({ "fixture-paper": {label:"Paper 1",max:100} }),
    ["elevateu:paper-attempt:" + archive + ":fixture-paper"]: JSON.stringify({answers: "Do not export answers"}),
    ["elevateu:recent-exam-progress"]: "untouched",
  }));
  const store: BrowserProgressStore = {
    get length() {return data.size;},
    key: index => [...data.keys()][index] ?? null,
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => {data.set(key, value);},
    removeItem: key => {data.delete(key);},
  };
  return {data,store};
}

test("export the selected categories with useful labels but no account ID, answers or notes", () => {
  const {store} = fixture();
  const date = new Date("2026-12-16T12:00Z");
  const exported = exportPortableProgress(store, new Set(["subjects", "accountSubjects", "ratings", "scores"]), first.slice("elevateu:study-account:v1:".length,-1), date);
  assert.deepEqual(exported.browserSubjects, [subject]);
  assert.deepEqual(exported.syncedSubjectsCachedInThisBrowser, [subject]);
  assert.deepEqual(exported.checklistRatings?.map(item => item.ratings), [
    [{ topicId: "fixture-topic", rating: "practice" }],
    [{ topicId: "fixture-topic", rating: "confident" }],
  ]);
  assert.deepEqual(exported.paperScores?.find(p => p.paper === "fixture-paper")?.attempts, [{ value: "62", mode: "timed", recordedAt: "1970-01-01T00:00:02.000Z" }]);
  assert.equal(exported.paperScores?.find(p => p.paper === "old-paper")?.attempts[0].value, "30");
  assert.doesNotMatch(JSON.stringify(exported), /fictional-test-user|Do not export|different-account-example|internal-attempt-id/);
  assert.deepEqual(Object.keys(exportPortableProgress(store, new Set(["ratings","accountSubjects"]), null, date)), ["format", "version", "exportedAt", "checklistRatings"]);
});

test("clear selection without touching account scope, sync preference, checkmarks or answers", () => {
  const {store,data} = fixture();
  const before = new Map(data);
  assert.equal(clearPortableProgress(store, new Set(["scores"]), null), 3);
  for (const key of [scores, history, labels]) assert.equal(store.getItem(key), null);
  for (const [key, value] of before) if (![scores, history, labels].includes(key)) assert.equal(store.getItem(key), value);
  assert.equal(clearPortableProgress(store, new Set(["subjects","ratings"]), "fictional-test-user-1"), 3);
  const {subjectRemovals,...clearedDesk} = JSON.parse(store.getItem(studyDataKey)!);
  assert.deepEqual(clearedDesk, {...subjectData, subjects: []});
  assert.equal(subjectRemovals[0].path,subject.path);
  assert.ok(subjectRemovals[0].at > 0);
  assert.equal(store.getItem(ratings), null);
  assert.equal(store.getItem(first + ratings), null);
  assert.equal(store.getItem(second + ratings), before.get(second + ratings));
  for (const [key,value] of before) if (key.startsWith(first) && key !== first + ratings) assert.equal(store.getItem(key), value);
  assert.equal(clearPortableProgress(store, new Set(["subjects","ratings","scores"]), "fictional-test-user-1"), 0);
});

test("local wipe visible to the real sync engine never becomes a remote mutation", () => {
  const {store} = fixture();
  const user = "fictional-test-user-1";
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: store });
  try {
    const baseline = accountBaseline(user);
    const expected = buildSyncBatch(progressData(scopedStudyPrefix(user)), baseline, baseline);
    clearPortableProgress(store, new Set(["subjects", "ratings", "scores"]), user);
    const batch = buildSyncBatch(progressData(scopedStudyPrefix(user)), baseline, baseline);
    assert.deepEqual(batch, expected);
    assert.ok(batch.edits.every(row => row.kind !== "subject"));
  } finally { Reflect.deleteProperty(globalThis, "localStorage"); }
});

test("unavailable storage reports failure instead of pretending deletion succeeded", () => {
  const {store,data} = fixture();
  const before = new Map(data);
  const remove = store.removeItem;
  store.removeItem = key => { if (key === history) throw Error("no writes"); remove(key); };
  assert.throws(() => clearPortableProgress(store, new Set(["scores"]), null), /no writes/);
  assert.deepEqual(data, before);
});

test("Question Bank marks export independently and clear without removing saved papers", () => {
  const { store } = fixture();
  const key = bankStorageKey("user_a", "scores", bankBucket("q1"));
  const other = bankStorageKey("user_b", "scores", bankBucket("q1"));
  store.setItem(key, JSON.stringify({ q1: { awarded: 1, max: 2, method: "self", at: 600, answer: "not exported" } }));
  store.setItem(other, JSON.stringify({ q1: { awarded: 2, max: 2, method: "self" } }));
  store.setItem("elevateu:question-scores:v1", JSON.stringify({ q2: { awarded: 2, max: 2, method: "self" } }));
  const data = exportPortableProgress(store, new Set(["bankScores"]), null, new Date(1000), "user_a");
  assert.deepEqual(data.questionBankMarks, { q1: { awarded: 1, max: 2, method: "self", at: 600 } });
  assert.equal(clearPortableProgress(store, new Set(["bankScores"]), null, "user_a"), 1);
  assert.ok(store.getItem(other));
  assert.ok(store.getItem("elevateu:question-scores:v1"));
  assert.equal(store.getItem(key), null);
  assert.ok(store.getItem(scores));
});
