import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MembershipPlanCards } from "../src/components/memberships/MembershipTiers";

test("membership preview explains all four tiers and sends paid plans to sign-up", () => {
  const page = renderToStaticMarkup(createElement(MembershipPlanCards, { authEnabled: false }));
  for (const label of ["Free", "Bronze", "Silver", "Gold", "£0", "£6", "£10", "Subject Mastery",
    "Find and practise", "Save and track", "Learn the content", "Guided to a grade",
    "Full Course", "recorded lessons", "worksheets", "Anki", "Quizlet", "No account needed.",
    "Smart blurting", "Exam Season Pass", "£30", "7-day Gold trial", "Downloads and exports unlock once your plan starts",
    "One trial per account", "school licences"]) {
    assert.ok(page.includes(label), label);
  }
  assert.doesNotMatch(page, /Planned|not on sale|not available yet/);
  assert.match(page, /Choose Silver/);
  assert.match(page, /href="\/sign-up"/);
  assert.doesNotMatch(page, /Upgrade to|Stripe Checkout/);
});

test("signed-in members can see their current tier; public pricing does not enable payment", () => {
  const member = renderToStaticMarkup(createElement(MembershipPlanCards, { authEnabled: true, currentTier:"novice" }));
  assert.match(member, /Your current plan/);
  assert.doesNotMatch(member, /Upgrade to|Stripe Checkout/);
  const guest = renderToStaticMarkup(createElement(MembershipPlanCards, { authEnabled: true }));
  assert.ok(guest.split('href="/sign-up"').length - 1 >= 1);
  assert.match(guest, /Create a free account/);
});

test("the parent/tutor progress link sits in Bronze, not Gold", () => {
  const page = renderToStaticMarkup(createElement(MembershipPlanCards, { authEnabled: false }));
  const bronze = page.slice(page.indexOf('id="plan-free"'), page.indexOf('id="plan-novice"'));
  const gold = page.slice(page.indexOf('id="plan-master"'));
  assert.match(bronze, /parent or tutor/);
  assert.doesNotMatch(gold, /parent or tutor/);
});

test("when memberships are on sale, signed-in students can choose a plan or start the Gold trial", () => {
  const checkout = { signedIn: true, trialUsed: false, seasonPass: false, pending: false, start: () => {}, manage: () => {} };
  const page = renderToStaticMarkup(createElement(MembershipPlanCards, { authEnabled: true, currentTier: "free", checkout }));
  assert.match(page, /Choose Silver/);
  assert.match(page, /Start 7-day free trial/);
  assert.match(page, /Buy the pass/);
  assert.doesNotMatch(page, /Planned tier · not on sale/);
  const used = renderToStaticMarkup(createElement(MembershipPlanCards, { authEnabled: true, currentTier: "free", checkout: { ...checkout, trialUsed: true } }));
  assert.match(used, /Choose Gold/);
  assert.match(used, /already used your free trial/);
  const visitor = renderToStaticMarkup(createElement(MembershipPlanCards, { authEnabled: true, checkout: { ...checkout, signedIn: false } }));
  assert.match(visitor, /Create a free account to start/);
  const member = renderToStaticMarkup(createElement(MembershipPlanCards, { authEnabled: true, currentTier: "novice", checkout }));
  assert.match(member, /Manage plan/);
  assert.match(member, /Change plan/);
});
