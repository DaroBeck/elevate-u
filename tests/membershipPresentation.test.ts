import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MembershipPlanCards } from "../src/components/memberships/MembershipTiers";

test("membership preview explains all four tiers without offering an unfinished checkout", () => {
  const page = renderToStaticMarkup(createElement(MembershipPlanCards, { authEnabled: false }));
  for (const label of ["Free", "Bronze", "Silver", "Gold", "£0", "£6", "£10", "Subject Mastery",
    "Find and practise", "Save and track", "Learn the content", "Guided to a grade",
    "Full Course", "recorded lessons", "worksheets", "Anki", "Quizlet", "No account needed.",
    "Smart blurting", "Exam Season Pass", "£30", "7-day Gold trial", "Downloads and exports unlock once your plan starts",
    "One trial per account", "school licences"]) {
    assert.ok(page.includes(label), label);
  }
  assert.equal(page.split("Planned tier · not on sale").length - 1, 2);
  assert.ok(page.includes('href="/hub"'));
  assert.doesNotMatch(page, /href="\/sign-up|Upgrade to|Stripe Checkout/);
});

test("signed-in members can see their current tier; public pricing does not enable payment", () => {
  const member = renderToStaticMarkup(createElement(MembershipPlanCards, { authEnabled: true, currentTier:"novice" }));
  assert.match(member, /Your current plan/);
  assert.doesNotMatch(member, /Upgrade to|Stripe Checkout/);
  const guest = renderToStaticMarkup(createElement(MembershipPlanCards, { authEnabled: true }));
  assert.equal(guest.split('href="/sign-up"').length - 1, 1);
  assert.match(guest, /Create a free account/);
});

test("the parent/tutor progress link sits in Bronze, not Gold", () => {
  const page = renderToStaticMarkup(createElement(MembershipPlanCards, { authEnabled: false }));
  const bronze = page.slice(page.indexOf('id="plan-free"'), page.indexOf('id="plan-novice"'));
  const gold = page.slice(page.indexOf('id="plan-master"'));
  assert.match(bronze, /parent or tutor/);
  assert.doesNotMatch(gold, /parent or tutor/);
});
