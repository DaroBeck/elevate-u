import assert from "node:assert/strict";
import test from "node:test";
import { adoptedKey, fingerprint, isSyncedKey, mergeStored, parsePush } from "../src/lib/accountSync";

test("only the student's own study keys are synced", () => {
  assert.equal(isSyncedKey("elevateu:question-scores:v1", "user_a"), false);
  assert.equal(isSyncedKey("elevateu:study-planner:v1:user_a", "user_a"), true);
  assert.equal(isSyncedKey("elevateu:study-planner:v1:user_b", "user_a"), false);
  assert.equal(isSyncedKey("elevateu:study-planner:v1:visitor", "user_a"), false);
  assert.equal(isSyncedKey("elevateu:staff:lastEdit", "user_a"), false);
  assert.equal(isSyncedKey("elevateu:focus:v2:user_a", "user_a"), false);
  assert.equal(isSyncedKey("eu-qbank-practice:/a-level/biology/ocr-a", "user_a"), false);
  assert.equal(isSyncedKey("elevateu:bad key", "user_a"), false);
  // Study Sync's data is left to Study Sync.
  assert.equal(isSyncedKey("elevateu:study-workspace:v1", "user_a"), false);
  assert.equal(isSyncedKey("elevateu:study-account:v1:user_a:elevateu:study-workspace:v1", "user_a"), false);
  assert.equal(isSyncedKey("elevateu:paper-checklist:v1:a-level/biology/ocr-a", "user_a"), false);
});

test("a guest's keys move to the account's own key", () => {
  assert.equal(adoptedKey("elevateu:study-planner:v1:visitor", "user_a"), "elevateu:study-planner:v1:user_a");
  assert.equal(adoptedKey("elevateu:interactive:v1:visitor:exam-1", "user_a"), "elevateu:interactive:v1:user_a:exam-1");
  assert.equal(adoptedKey("elevateu:question-scores:v1", "user_a"), "elevateu:question-scores:v1");
});

test("fingerprints tell values apart", () => {
  assert.equal(fingerprint("{}"), fingerprint("{}"));
  assert.notEqual(fingerprint('{"a":1}'), fingerprint('{"a":2}'));
});

test("changes made on two devices are both kept", () => {
  // Records: both sides' entries, the device winning a clash.
  assert.deepEqual(JSON.parse(mergeStored('{"q1":{"awarded":1},"q2":{"awarded":2}}', '{"q2":{"awarded":0},"q3":{"awarded":3}}')),
    { q1: { awarded: 1 }, q2: { awarded: 2 }, q3: { awarded: 3 } });
  // Lists of rows with ids (hub activity): a union.
  assert.deepEqual(JSON.parse(mergeStored('[{"id":"a"},{"id":"b"}]', '[{"id":"b"},{"id":"c"}]')).map((r: { id: string }) => r.id), ["a", "b", "c"]);
  // A record holding lists (the study workspace): each list merged.
  assert.deepEqual(JSON.parse(mergeStored('{"mistakes":[{"id":"m1"}],"subjects":[{"path":"/x"}]}', '{"mistakes":[{"id":"m2"}],"subjects":[{"path":"/x"},{"path":"/y"}]}')),
    { mistakes: [{ id: "m1" }, { id: "m2" }], subjects: [{ path: "/x" }, { path: "/y" }] });
  // Anything else: the device's value.
  assert.equal(mergeStored('"a"', '"b"'), '"a"');
  assert.equal(mergeStored("not json", "{}"), "not json");
});

test("pushes are checked", () => {
  const ok = { items: [{ key: "elevateu:example-progress:v1", value: "{}", base: 0 }, { key: "elevateu:hub-activity:v1", value: null, base: 5 }] };
  assert.equal(parsePush(ok, "user_a")?.length, 2);
  assert.equal(parsePush({ items: [{ key: "elevateu:x:user_b", value: "1", base: 0 }] }, "user_a"), undefined);
  assert.equal(parsePush({ items: [{ key: "elevateu:x", value: "x".repeat(200_001), base: 0 }] }, "user_a"), undefined);
  assert.equal(parsePush({ items: [{ key: "elevateu:x", value: "1", base: -1 }] }, "user_a"), undefined);
  assert.equal(parsePush({ items: Array.from({ length: 41 }, () => ok.items[0]) }, "user_a"), undefined);
  assert.equal(parsePush("nope", "user_a"), undefined);
});

test("private Notebook keys are not pushed, restored or adopted into account sync", () => {
  const owner="user_a";
  for(const key of [
    "elevateu:qbank-local:v3:user_a:scores:00",
    "elevateu:qbank-local:v3:user_a:practice:biology",
    "elevateu:question-scores:v1",
    "elevateu:question-session-scores:v1",
    "elevateu:saved-question-refs:v1",
    "elevateu:qbank-answers:v2:gcse-biology-aqa",
    "elevateu:my-notebook:v1:account:user_a",
    "elevateu:my-notebook:v1:account:user_a:recovery",
    "elevateu:my-notebook-collections:v1:account:user_a",
    "elevateu:notebook-canvas:v1:user_a:page",
    "elevateu:notebook-db:v1:user_a:page",
    "elevateu:notebook-reader:v1:user_a",
    "elevateu:notebook-recent:v1:user_a",
    "elevateu:notebook-study-capture:v1:user_a",
    "elevateu:paper-private-answers:v1:user_a:test",
    "elevateu:paper-working:v1:user_a:test",
    "elevateu:fresh-paper:v1:user_a:test",
    "elevateu:paper-attempt:gcse/biology/aqa:example",
    "elevateu:planned-paper:v1:user_a:id",
  ]){
    assert.equal(isSyncedKey(key,owner),false,key);
    assert.equal(parsePush({items:[{key,value:"private note",base:0}]},owner),undefined,key);
    assert.equal(isSyncedKey(adoptedKey(key.replace(owner,"visitor"),owner),owner),false,key);
  }
});
