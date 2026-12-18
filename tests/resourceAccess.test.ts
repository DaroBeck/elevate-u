import assert from "node:assert/strict";
import test from "node:test";
import { contentTypes } from "../src/lib/subjectContent";
import { resourceAccessByContent, resourceAccessLabels } from "../src/lib/resourceAccess";

test("all twelve subject tiles have planned access levels; papers and the question bank stay free", () => {
  assert.equal(contentTypes.length, 12);
  assert.deepEqual(Object.fromEntries(contentTypes.map(({ slug }) => [slug, resourceAccessByContent[slug]?.access])), {
    "learning-checklist": "public",
    "past-papers": "public",
    "topic-frequency": "public",
    "question-bank": "public",
    "subject-mastery": "account",
    "topic-practice": "novice",
    "blurt-mode": "public",
    "revision-notes": "novice",
    flashcards: "novice",
    mindmaps: "novice",
    "mock-papers": "master",
    "full-course": "master",
  });
  assert.equal(resourceAccessLabels.account, "Bronze · free account");
  assert.match(resourceAccessLabels.novice, /£6\/month/);
  assert.match(resourceAccessLabels.master, /£10\/month/);
  assert.match(resourceAccessByContent.flashcards.note ?? "", /exports planned for Gold/);
});

test("the Gold trial allows no downloads; the exam season pass is a one-off Gold pass", async () => {
  const { goldTrial, examSeasonPass } = await import("../src/lib/resourceAccess");
  const { canDownloadNotes } = await import("../src/lib/membership");
  assert.equal(goldTrial.days, 7);
  assert.equal(goldTrial.downloadsDuringTrial, 0);
  assert.equal(canDownloadNotes("master"), true);
  assert.equal(canDownloadNotes("master", true), false);
  assert.equal(canDownloadNotes("novice"), false);
  assert.equal(examSeasonPass.tier, "master");
  assert.equal(examSeasonPass.price, 30);
});
