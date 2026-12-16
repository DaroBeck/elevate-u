import assert from "node:assert/strict";
import { test } from "node:test";
import { qualificationSuggestionMessage } from "../src/lib/qualificationSuggestion";

test("a qualification suggestion keeps the course, board and rationale without contact fields", () => {
  const form = new FormData();
  form.set("qualification", "  SQA  Higher Mathematics ");
  form.set("rationale", "My class needs revision resources.");
  form.set("email", "unused@example.test");
  assert.equal(qualificationSuggestionMessage(form),
    "Qualification suggestion: SQA Higher Mathematics\n\nReason: My class needs revision resources.");
});

test("missing or excessive rationale and non-text fields are rejected", () => {
  const form = new FormData();
  form.set("qualification", "SQA Maths");
  assert.equal(qualificationSuggestionMessage(form), undefined);
  form.set("rationale", "a".repeat(501));
  assert.equal(qualificationSuggestionMessage(form), undefined);
  form.set("rationale", "Many students need this.");
  form.set("qualification", new Blob(["not a course"]), "data.txt");
  assert.equal(qualificationSuggestionMessage(form), undefined);
});
