import assert from "node:assert/strict";
import test from "node:test";
import { isSyncedKey } from "../src/lib/accountSync";
import { emptyNotebookState } from "../src/lib/notebook";
import { decodeNotebookSync, nextNotebookSync, NOTEBOOK_SYNC_KEY } from "../src/lib/notebookSyncServer";

test("Notebook sync requires opt-in, prevents stale writes and removes every cloud revision on disconnect", () => {
  const state = decodeNotebookSync();
  const notebook = emptyNotebookState();
  const save = (current: ReturnType<typeof decodeNotebookSync>, body: object, remove = false) => nextNotebookSync(current, { body, remove });
  assert.deepEqual(save(state, { notebook, revision: 0 }), { error: "Enable Notebook sync before uploading.", status: 403 });
  assert.deepEqual(save(state, { notebook: {}, revision: 0, enable: true }), { error: "Invalid Notebook content.", status: 400 });
  const enabled = save(state, { notebook, revision: 0, enable: true });
  assert.ok("revision" in enabled && enabled.enabled);
  assert.equal(enabled.revision, 1);
  assert.equal(save(enabled, { notebook, revision: 1 }), enabled);
  assert.deepEqual(save(enabled, { notebook, revision: 0 }), { error: "Notebook changed on another device.", status: 409 });
  const deleted = save(enabled, { revision: 1 }, true);
  assert.deepEqual(deleted, { enabled: false, revision: 2, notebook: null, versions: [] });
  assert.ok("revision" in deleted);
  assert.deepEqual(save(deleted, { notebook, revision: 1 }), { error: "Notebook changed on another device.", status: 409 });
  assert.equal(isSyncedKey(NOTEBOOK_SYNC_KEY, "user_test"), false);
});
