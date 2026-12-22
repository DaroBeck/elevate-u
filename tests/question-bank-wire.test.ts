import assert from "node:assert/strict";
import { test } from "node:test";
import { getIndexedQuestionRefs, indexedQuestionRoutes } from "../src/lib/questionBankIndexed";
import { getRolloutQuestionRefs } from "../src/lib/questionBankRollout";
import { getQuestionBankPilot } from "../src/lib/questionBankPilot";
import verified from "../src/lib/questionBankData/verified-question-references.json";
import { filterBankQuestionRefs, type BankQuestionFilter, type BankQuestionRef } from "../src/lib/questionBankIndex";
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

test("compact row columns and shared paper details keep Cambridge data under 40% of its full size", () => {
  const refs = [...getIndexedQuestionRefs("a-level", "biology", "cambridge"), ...getIndexedQuestionRefs("as-level", "biology", "cambridge")];
  assert.ok(JSON.stringify(packQuestionRefs(refs)).length < JSON.stringify(refs).length * 0.4);
});


test("part-specific page numbers have lossless round trips and don't duplicate source metadata", () => {
  const original = getIndexedQuestionRefs("a-level", "biology", "cambridge")[0];
  const first = { ...original, questionPage: 2, contextPage: 1, schemePage: 4 };
  const second = { ...original, id: original.id + "-next", questionPage: 11, contextPage: 10, schemePage: 7, preview: "Different preview" };
  const packed = packQuestionRefs([first, second]);
  assert.equal(packed.shared.length, 1);
  assert.deepEqual(roundTrip([first, second]), sent([first, second]));
});

test("presence masks preserve optional fields and allow more than 30 row columns", () => {
  const original = getIndexedQuestionRefs("a-level", "biology", "cambridge")[0];
  const future = { ...original, ...Object.fromEntries(Array.from({ length: 40 }, (_, i) => ["future" + i, i % 2 ? i : null])) };
  assert.deepEqual(roundTrip([original, future]), sent([original, future]));
});

test("unsorted count passes preserve exactly the filtered row IDs, including level, tier and duplicates", () => {
  const fixtures = [
    [...getIndexedQuestionRefs("a-level", "biology", "cambridge"), ...getIndexedQuestionRefs("as-level", "biology", "cambridge")],
    getIndexedQuestionRefs("gcse", "chemistry", "aqa"),
  ];
  const defaults: BankQuestionFilter = {
    topicIds: new Set(), tier: "all", paper: "all", sitting: "all", era: "current", examLevel: "all",
    formats: [], skills: [], skillMode: "include", skillRules: {}, bands: [], search: "", sort: "newest", hideRepeats: true,
  };
  const cases: Partial<BankQuestionFilter>[] = [
    {}, { sort: "marks-high" }, { sort: "oldest" }, { ignoreTopics: true }, { examLevel: "as-level" },
    { examLevel: "a-level", search: "Q1" }, { tier: "foundation" }, { hideRepeats: false }, { bands: ["1"] },
    { skillRules: { calculation: "only" }, difficulties: ["stretch"] }, { formats: ["multiple-choice"] },
    { search: '"active transport"' }, { era: "legacy" }, { sitting: "June 2022" }, { questionTypes: ["3-5"] },
  ];
  for (const refs of fixtures) for (const change of cases) {
    const filters = { ...defaults, ...change };
    const normal = filterBankQuestionRefs(refs, undefined, filters);
    const count = filterBankQuestionRefs(refs, undefined, filters, { sort: false });
    assert.deepEqual(count.map(q => q.id).sort(), normal.map(q => q.id).sort(), JSON.stringify(change));
  }
});
