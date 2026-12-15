import test from "node:test";
import assert from "node:assert/strict";
import { canAccessStaffResources, can } from "../src/lib/roles";

test("the staff resource tools require the exact admin role", () => {
  assert.equal(canAccessStaffResources("admin"), true);
  for (const role of ["editor", "contributor", "member", "Admin", null, undefined]) {
    assert.equal(canAccessStaffResources(role), false);
  }
  assert.equal(can("editor", "publish"), true, "other staff publishing permissions are unchanged");
});
