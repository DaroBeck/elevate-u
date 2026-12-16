import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MembershipPlanCards } from "../src/components/memberships/MembershipTiers";

test("membership preview explains all three tiers without offering an unfinished checkout", () => {
  const page = renderToStaticMarkup(createElement(MembershipPlanCards, { authEnabled: false }));
  for (const label of ["Bronze", "Silver", "Gold", "£0", "£6", "£10", "Subject Mastery",
    "Full Course", "recorded lessons", "worksheets", "Anki", "Quizlet", "No account needed."]) {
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
