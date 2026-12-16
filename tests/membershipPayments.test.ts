import assert from "node:assert/strict";
import test from "node:test";
import { hasUsedGoldTrial, membershipFromMetadata, seasonPassWindow } from "../src/lib/membership";
import { patchForSeasonPass, patchForSubscription } from "../src/lib/membershipWebhook";
import { notesForMember, type RevisionNotes } from "../src/lib/revisionNotes";

test("subscriptions map to plans; a Gold trial is flagged and marks the trial used", () => {
  assert.deepEqual(patchForSubscription({ status: "trialing", tier: "master" }), { membership: "master", membershipTrial: true, goldTrialUsed: true });
  assert.deepEqual(patchForSubscription({ status: "active", tier: "master" }), { membership: "master", membershipTrial: false });
  assert.deepEqual(patchForSubscription({ status: "past_due", tier: "novice" }), { membership: "novice", membershipTrial: false });
  for (const status of ["canceled", "unpaid", "incomplete", "incomplete_expired"]) {
    assert.deepEqual(patchForSubscription({ status, tier: "master" }), { membership: "free", membershipTrial: false });
  }
  assert.deepEqual(patchForSubscription({ status: "active", tier: null }), { membership: "free", membershipTrial: false });
});

test("reading the plan back: trial, season pass, and expiry", () => {
  const now = Date.UTC(2027, 3, 1);
  assert.deepEqual(membershipFromMetadata({ membership: "master", membershipTrial: true }, now), { tier: "master", onTrial: true, seasonPass: false });
  assert.deepEqual(membershipFromMetadata({ membership: "novice", seasonPassEndsAt: Date.UTC(2027, 6, 1) }, now), { tier: "master", onTrial: false, seasonPass: true });
  assert.deepEqual(membershipFromMetadata({ membership: "free", seasonPassEndsAt: Date.UTC(2026, 6, 1) }, now), { tier: "free", onTrial: false, seasonPass: false });
  assert.deepEqual(membershipFromMetadata(undefined, now), { tier: "free", onTrial: false, seasonPass: false });
  assert.equal(hasUsedGoldTrial({ goldTrialUsed: true }), true);
  assert.equal(hasUsedGoldTrial({}), false);
});

test("the Exam Season Pass is sold 1 March to 15 June and ends with June", () => {
  assert.equal(seasonPassWindow(new Date(Date.UTC(2027, 1, 28))).onSale, false);
  assert.equal(seasonPassWindow(new Date(Date.UTC(2027, 2, 1))).onSale, true);
  assert.equal(seasonPassWindow(new Date(Date.UTC(2027, 5, 15, 23))).onSale, true);
  assert.equal(seasonPassWindow(new Date(Date.UTC(2027, 5, 16))).onSale, false);
  assert.equal(seasonPassWindow(new Date(Date.UTC(2027, 3, 10))).endsAt, Date.UTC(2027, 6, 1));
  assert.equal(patchForSeasonPass(Date.UTC(2027, 6, 1), Date.UTC(2027, 3, 1))?.seasonPassEndsAt, Date.UTC(2027, 6, 1));
  assert.equal(patchForSeasonPass(Number.NaN), null);
});

test("locked subtopics and PDF links never reach the browser", () => {
  const notes: RevisionNotes = { topics: [{ id: "t", title: "T", subtopics: [
    { id: "a", title: "A", html: "<p>free</p>", pdfUrl: "https://x/a.pdf" },
    { id: "b", title: "B", html: "<p>paid</p>", pdfUrl: "https://x/b.pdf" },
  ] }] };
  const visitor = notesForMember(notes, i => i === 0, false);
  assert.equal(visitor.topics[0].subtopics[0].html, "<p>free</p>");
  assert.equal(visitor.topics[0].subtopics[1].html, "");
  assert.ok(visitor.topics[0].subtopics.every(s => !s.pdfUrl));
  const gold = notesForMember(notes, () => true, true);
  assert.equal(gold.topics[0].subtopics[1].pdfUrl, "https://x/b.pdf");
});
