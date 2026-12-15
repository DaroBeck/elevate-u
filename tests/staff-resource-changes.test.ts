import test from "node:test";
import assert from "node:assert/strict";
import { changeFileFilter, changeFileLabel, changeReportStatus } from "../src/lib/staffResourceChanges";

test("replacement filters accept only catalogue file fields or the attachments group", () => {
  assert.equal(changeFileFilter("markScheme"), "markScheme");
  assert.deepEqual(changeFileFilter("attachments"), { startsWith: "extra-" });
  assert.equal(changeFileFilter("email"), undefined);
  assert.equal(changeFileFilter(["markScheme"]), undefined);
  assert.equal(changeFileLabel("extra-3"), "Paper attachment");
});

test("report status filters only match actual inbox statuses", () => {
  assert.deepEqual(changeReportStatus("resolved"), ["resolved","Resolved"]);
  assert.equal(changeReportStatus("archived"), undefined);
  assert.equal(changeReportStatus(["open"]), undefined);
});
