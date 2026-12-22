import assert from "node:assert/strict";
import { test } from "node:test";
import { getIndexedQuestionRefs, indexedQuestionRoutes } from "../src/lib/questionBankIndexed";
import { getRolloutQuestionRefs } from "../src/lib/questionBankRollout";
import { getQuestionBankPilot } from "../src/lib/questionBankPilot";
import verified from "../src/lib/questionBankData/verified-question-references.json";
import type { BankQuestionRef } from "../src/lib/questionBankIndex";
import { packQuestionRefs, unpackQuestionRefs } from "../src/lib/questionBankWire";

// What a prop looks like once it has crossed from the server to the browser.
const sent = <T>(value: T): T => JSON.parse(JSON.stringify(value));
const roundTrip = (refs: BankQuestionRef[]) => unpackQuestionRefs(sent(packQuestionRefs(refs)));

test("every bank's questions reach the browser exactly as the server built them", () => {
  const routes = [...new Set([...indexedQuestionRoutes(), ...Object.keys(verified), "gcse/biology/aqa"])];
  let checked = 0;
  for (const route of routes) {
    const [level, subject, board] = route.split("/");
    const indexed = getIndexedQuestionRefs(level, subject, board);
    const refs = indexed.length ? indexed : [...getQuestionBankPilot(level, subject, board), ...getRolloutQuestionRefs(level, subject, board)];
    // As the page sends them: a legacy specification's questions carry the era they are listed under.
    const listed = refs.map(q => q.legacySpec ? { ...q, era: q.legacySpec } : q);
    assert.deepEqual(roundTrip(listed), sent(listed), route);
    checked += refs.length;
  }
  assert.ok(checked > 10_000, `only ${checked} questions checked`);
});

test("sending paper details once makes the Cambridge page's data less than half the size", () => {
  const refs = [...getIndexedQuestionRefs("a-level", "biology", "cambridge"), ...getIndexedQuestionRefs("as-level", "biology", "cambridge")];
  assert.ok(JSON.stringify(packQuestionRefs(refs)).length < JSON.stringify(refs).length / 2);
});
