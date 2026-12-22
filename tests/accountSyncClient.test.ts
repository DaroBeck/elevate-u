import assert from "node:assert/strict";
import test from "node:test";
import { fingerprint, parsePush, type SyncResult } from "../src/lib/accountSync";
import { META_KEY, createSync, type SyncStorage } from "../src/lib/accountSyncClient";

/** A browser's localStorage. */
class Store implements SyncStorage {
  map = new Map<string, string>();
  get length() { return this.map.size; }
  key(i: number) { return [...this.map.keys()][i] ?? null; }
  getItem(k: string) { return this.map.get(k) ?? null; }
  setItem(k: string, v: string) { this.map.set(k, v); }
  removeItem(k: string) { this.map.delete(k); }
}

/** The account store, with the same rules as src/app/api/account-sync/route.ts. */
function account(userId: string) {
  const rows = new Map<string, { value: string; t: number }>();
  let clock = 1000;
  const request = async (body?: string) => {
    if (body === undefined) return { enabled: true, items: [...rows].map(([key, r]) => ({ key, value: r.value, t: r.t })) };
    const items = parsePush(JSON.parse(body), userId);
    assert.ok(items, "push is well formed");
    const results: SyncResult[] = items.map(({ key, value, base }) => {
      const current = rows.get(key);
      if (current && current.t > base) return { key, t: current.t, conflict: { value: current.value } };
      if (value === null) { rows.delete(key); return { key, t: 0 }; }
      rows.set(key, { value, t: ++clock });
      return { key, t: clock };
    });
    return { enabled: true, results };
  };
  return { rows, request };
}

function device(server: ReturnType<typeof account>) {
  const storage = new Store();
  const announced: string[] = [];
  const sync = createSync({ storage, request: server.request, announce: k => announced.push(k), status: () => {} });
  return { storage, announced, sync };
}

const SCORES = "elevateu:example-progress:v1"; // generic synced record; Question Bank is private/local
const PLAN = (who: string) => `elevateu:study-planner:v1:${who}`;

test("a guest's work moves into the account and reaches a second device", async () => {
  const server = account("user_a");
  const laptop = device(server);
  laptop.storage.setItem(SCORES, '{"q1":{"awarded":1,"max":2,"method":"self"}}');
  laptop.storage.setItem(PLAN("visitor"), '[{"id":"p1"}]');
  laptop.storage.setItem("elevateu:staff:lastEdit", "x");
  laptop.sync.begin("user_a");
  await laptop.sync.pull("user_a");
  assert.deepEqual([...server.rows.keys()].sort(), [SCORES, PLAN("user_a")].sort());

  const phone = device(server);
  phone.sync.begin("user_a");
  await phone.sync.pull("user_a");
  assert.equal(phone.storage.getItem(SCORES), laptop.storage.getItem(SCORES));
  assert.equal(phone.storage.getItem(PLAN("user_a")), '[{"id":"p1"}]');
  assert.ok(phone.announced.includes(SCORES), "widgets are told to re-read");
});

test("edits on two devices in between are merged, not lost", async () => {
  const server = account("user_a");
  const laptop = device(server), phone = device(server);
  laptop.storage.setItem(SCORES, '{"q1":{"awarded":1,"max":2,"method":"self"}}');
  for (const d of [laptop, phone]) { d.sync.begin("user_a"); await d.sync.pull("user_a"); }
  // Offline on both: each marks a different question.
  laptop.storage.setItem(SCORES, '{"q1":{"awarded":1,"max":2,"method":"self"},"q2":{"awarded":2,"max":2,"method":"self"}}');
  phone.storage.setItem(SCORES, '{"q1":{"awarded":1,"max":2,"method":"self"},"q3":{"awarded":0,"max":1,"method":"self"}}');
  await laptop.sync.push("user_a");
  await phone.sync.push("user_a");      // conflict: merged on the phone
  await phone.sync.push("user_a");      // the merge goes up
  await laptop.sync.pull("user_a");
  for (const d of [laptop, phone]) assert.deepEqual(Object.keys(JSON.parse(d.storage.getItem(SCORES)!)).sort(), ["q1", "q2", "q3"]);
  assert.deepEqual(Object.keys(JSON.parse(server.rows.get(SCORES)!.value)).sort(), ["q1", "q2", "q3"]);
});

test("a deletion travels, and an untouched device doesn't send stale data back", async () => {
  const server = account("user_a");
  const laptop = device(server), phone = device(server);
  laptop.storage.setItem(PLAN("user_a"), '[{"id":"p1"}]');
  for (const d of [laptop, phone]) { d.sync.begin("user_a"); await d.sync.pull("user_a"); }
  laptop.storage.removeItem(PLAN("user_a"));
  await laptop.sync.push("user_a");
  assert.equal(server.rows.has(PLAN("user_a")), false);
  await phone.sync.pull("user_a");
  assert.equal(phone.storage.getItem(PLAN("user_a")), null);
  await phone.sync.push("user_a");
  assert.equal(server.rows.has(PLAN("user_a")), false);
});

test("signing out clears the account's copy; another account starts clean", async () => {
  const server = account("user_a");
  const shared = device(server);
  shared.storage.setItem(SCORES, "{}");
  shared.sync.begin("user_a");
  await shared.sync.pull("user_a");
  shared.sync.signedOut();
  assert.equal(shared.storage.getItem(SCORES), null);

  // Signed out with unsent work: nothing is cleared.
  shared.sync.begin("user_a");
  await shared.sync.pull("user_a");
  shared.storage.setItem(SCORES, '{"q9":{"awarded":1,"max":1,"method":"self"}}');
  shared.sync.signedOut();
  assert.notEqual(shared.storage.getItem(SCORES), null);

  // A different account on the same browser never sees user_a's synced data.
  const other = account("user_b");
  const same = createSync({ storage: shared.storage, request: other.request, announce: () => {}, status: () => {} });
  await createSync({ storage: shared.storage, request: server.request, announce: () => {}, status: () => {} }).push("user_a");
  same.begin("user_b");
  assert.equal(shared.storage.getItem(SCORES), null);
});

test("an account store that isn't set up leaves the browser alone", async () => {
  const storage = new Store();
  storage.setItem(SCORES, "{}");
  const states: string[] = [];
  const sync = createSync({ storage, request: async () => ({ enabled: false }), announce: () => {}, status: s => states.push(s) });
  sync.begin("user_a");
  assert.equal(await sync.pull("user_a"), false);
  assert.equal(storage.getItem(SCORES), "{}");
  assert.equal(states.at(-1), "unavailable");
});

test("old account-sync metadata does not overwrite or delete private Notebook data", async()=>{
  const server=account("user_a"), laptop=device(server);
  const privateNote="elevateu:my-notebook:v1:account:user_a",oldGuest=privateNote.replace("user_a","visitor");
  laptop.storage.setItem(privateNote,"Private local copy");
  laptop.storage.setItem(oldGuest,"Private guest copy");
  laptop.storage.setItem(META_KEY,JSON.stringify({account:"user_a",synced:{[privateNote]:{h:fingerprint("Private local copy"),t:100}}}));
  server.rows.set(privateNote,{value:"Old stored copy",t:150});
  laptop.sync.begin("user_a");
  await laptop.sync.pull("user_a");
  await laptop.sync.push("user_a");
  assert.equal(server.rows.get(privateNote)?.value,"Old stored copy");
  assert.equal(laptop.storage.getItem(privateNote),"Private local copy");
  assert.equal(laptop.announced.includes(privateNote),false);
  laptop.sync.signedOut();
  assert.equal(laptop.storage.getItem(privateNote),"Private local copy");
  const other=device(account("user_b"));
  other.storage.setItem(oldGuest,"Private guest copy");
  other.sync.begin("user_b");
  assert.equal(other.storage.getItem(privateNote.replace("user_a","user_b")),null);
});

test("legacy unowned bank data and current scoped Question Bank records stay on this browser", async () => {
  const server = account("user_b"), laptop = device(server);
  const privateKey = "elevateu:qbank-local:v3:user_a:answers:abc";
  const oldKey = "elevateu:question-scores:v1";
  laptop.storage.setItem(privateKey, "{\"secret\":true}");
  laptop.storage.setItem(oldKey, "{\"q1\":1}");
  laptop.sync.begin("user_b");
  await laptop.sync.pull("user_b");
  await laptop.sync.push("user_b");
  laptop.sync.signedOut();
  assert.equal(server.rows.has(privateKey), false);
  assert.equal(server.rows.has(oldKey), false);
  assert.equal(laptop.storage.getItem(privateKey), "{\"secret\":true}");
  assert.equal(laptop.storage.getItem(oldKey), "{\"q1\":1}");
});
