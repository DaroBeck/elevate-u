import test from "node:test";
import assert from "node:assert/strict";
import { canAccessStaffResources, can } from "../src/lib/roles";

import { isStaffAdminMode } from "../src/lib/staffAdminMode";
test("the staff resource tools require the exact admin role", () => {
  assert.equal(canAccessStaffResources("admin"), true);
  for (const role of ["editor", "contributor", "member", "Admin", null, undefined]) {
    assert.equal(canAccessStaffResources(role), false);
  }
  assert.equal(can("editor", "publish"), true, "other staff publishing permissions are unchanged");
});

test("resource tools are hidden until this admin explicitly selects Admin View", () => {
  assert.equal(isStaffAdminMode("admin", "user_1"), false);
  assert.equal(isStaffAdminMode("admin", "user_1", "user_2"), false);
  assert.equal(isStaffAdminMode("admin", "user_1", "user_1"), true);
  for (const role of ["editor", "contributor", null]) {
    assert.equal(isStaffAdminMode(role, "user_1", "user_1"), false);
  }
});
