import assert from "node:assert/strict";
import test from "node:test";
import { contentTypes } from "../src/lib/subjectContent";
import { resourceAccessByContent, resourceAccessLabels } from "../src/lib/resourceAccess";

test("all twelve subject tiles have planned access levels; papers and the question bank stay free", () => {
  assert.equal(contentTypes.length, 12);
  assert.deepEqual(contentTypes.map(({ slug }) => resourceAccessByContent[slug]?.access), [
    "public", "public", "public", "public", "account", "novice", "public", "novice", "novice", "novice", "master", "master",
  ]);
  assert.equal(resourceAccessLabels.account, "Bronze · free account");
  assert.match(resourceAccessLabels.novice, /£6\/month/);
  assert.match(resourceAccessLabels.master, /£10\/month/);
  assert.match(resourceAccessByContent.flashcards.note ?? "", /exports planned for Gold/);
});
