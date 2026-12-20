import assert from "node:assert/strict";
import test from "node:test";
import { notebookHref, notebookNoteHref, notebookNoteId, notebookSuggestion, notebookFormula } from "../src/components/notebook/notebookEditing";

test("insertion suggestions are actually tied to the caret, not ordinary slashes or closed note links", () => {
  assert.deepEqual(notebookSuggestion("  /che", 19), { kind: "block", from: 15, to: 19, query: "che" });
  assert.deepEqual(notebookSuggestion("See [[Cell biology", 35), { kind: "note", from: 21, to: 35, query: "Cell biology" });
  for (const value of ["1/2", "roughly /half", "Example [[Closed note]]", "example /n", ""]) {
    assert.equal(notebookSuggestion(value, 70), null);
  }
});
test("notebook links accept web and local paths, but no active schemes, deceptive origins or whitespace obfuscation", () => {
  const internal = notebookNoteHref("course 13?&");
  assert.equal(notebookNoteId(internal), "course 13?&");
  assert.equal(notebookHref(internal), internal);
  assert.equal(notebookHref("https://example.org/path"), "https://example.org/path");
  assert.equal(notebookHref("/gcse/maths/aqa"), "/gcse/maths/aqa");
  assert.equal(notebookHref("mailto:student@example.org"), "mailto:student@example.org");
  for (const bad of ["//outside.test/a", "/\\outside.test/a", "JaVaScRiPt:alert(1)", "data:text/html,hi", "https://name:pass@outside.test", "http:\n//outside.test", "mailto:test@example.org?body=secret", "https://"]) {
    assert.equal(notebookHref(bad), null, bad);
    assert.equal(notebookNoteId("https://outside.test" + internal), null);
  }
});
test("maths accepts bounded single-line notation and strips the optional explicit delimiters", () => {
  assert.equal(notebookFormula(String.raw`\(\frac{1}{2}\)`), String.raw`\frac{1}{2}`);
  assert.equal(notebookFormula("x^2 + 7"), "x^2 + 7");
  assert.equal(notebookFormula(""), null);
  assert.equal(notebookFormula("a\nb"), null);
  assert.equal(notebookFormula("c".repeat(301)), null);
});
