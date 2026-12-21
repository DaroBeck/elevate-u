import { isOfficialResourceOnlyCourse } from "./official-resource-only-courses";
import assert from "node:assert/strict";
import { test } from "node:test";
import { getBankSpecificationDetails } from "../src/lib/questionBankSpecDetails";
import { getCourseOverview } from "../src/lib/courseOverview";
import { bankGroupsForTier, bankLeafIds, bankSelectionState, buildBankOutline, buildBankPaperFilters, buildBankQuestionStyles, getBankPickerLabels, markBands, toggleBankSelection } from "../src/lib/questionBank";

const outline = (level: string, subject: string, board: string) =>
  buildBankOutline(getCourseOverview(level, subject, board), level, subject, board);

test("OCR Biology A uses official module IDs, subtopic numbers and the AS split", () => {
  const full = outline("a-level", "biology", "ocr-a")[0];
  assert.deepEqual(full.groups.map(g => g.id), ["1", "2", "3", "4", "5", "6"]);
  const { children, ...cell } = full.groups[1].topics[0];
  assert.deepEqual(cell, { id: "2.1.1", title: "2.1.1 Cell structure", year: "12" });
  assert.equal(children?.length, 6);
  assert.deepEqual(children?.map(node => node.displayNumber), ["2.1.1.1", "2.1.1.2", "2.1.1.3", "2.1.1.4", "2.1.1.5", "2.1.1.6"]);
  assert.match(children?.[0].title ?? "", /light microscope/i);
  assert.equal(full.groups[4].topics.find(t => t.id === "5.2.1")?.year, "13");
  const as = outline("as-level", "biology", "ocr-a")[0];
  assert.deepEqual(as.groups.map(g => g.id), ["1", "2", "3", "4"]);
  assert.deepEqual(as.groups[0].topics.map(t => t.id), ["1.1.1", "1.1.2", "1.1.3", "1.1.4"]);
  assert.ok(as.groups.every(g => g.topics.every(t => t.year === "12")));
});

test("maths taxonomy adapts to qualification without inventing a course", () => {
  assert.deepEqual(outline("a-level", "mathematics", "edexcel")[0].groups.map(g => g.title),
    ["Pure mathematics", "Statistics", "Mechanics"]);
  const gcse = outline("gcse", "mathematics", "edexcel");
  assert.equal(gcse.length, 1, "foundation and higher share the same topic tree");
  assert.equal(gcse[0].groups.length, 6);
  assert.ok(gcse[0].groups.find(g => g.title === "Algebra")?.topics.some(t => t.title === "Sequences"));
  assert.equal(outline("gcse", "not-a-subject", "edexcel").length, 0);
});

test("paper controls preserve AS and full paper numbers, series, specimens and tiers", () => {
  const row = { title: "Foundation Paper 1", group: "Paper 1", session: "June 2025", year: 2025, questionPaper: "https://example.org/exam.pdf" };
  const options = buildBankPaperFilters([
    { ...row, qualificationLevel: "a-level" },
    { ...row, title: "Higher", qualificationLevel: "as-level", session: "November 2025" },
    { ...row, kind: "specimen" },
    { ...row, group: "Modified only", modified: true },
    { ...row, group: "No question paper", questionPaper: undefined },
  ]);
  assert.deepEqual(options.sittings.map(s => s.label), ["November 2025", "June 2025", "Specimen"]);
  assert.deepEqual(options.tiers.map(t => t.label), ["Foundation", "Higher"]);
  assert.deepEqual(options.papers.map(p => p.id), ["a-level:Paper 1", ":Paper 1", "as-level:Paper 1"]);
  assert.deepEqual(markBands.map(({min,max}) => [min,max]), [[2,5],[6,9],[10,17]]);
});

test("a leaf changes both parent states and a module toggles all descendants", () => {
  const topicGroup = outline("a-level", "biology", "ocr-a")[0].groups[1];
  const moduleIds = topicGroup.topics.flatMap(bankLeafIds);
  const cellIds = bankLeafIds(topicGroup.topics[0]);
  let selected = toggleBankSelection([cellIds[0]], new Set());
  assert.equal(bankSelectionState(cellIds, selected), "mixed");
  assert.equal(bankSelectionState(moduleIds, selected), "mixed");
  selected = toggleBankSelection(cellIds, selected);
  assert.equal(bankSelectionState(cellIds, selected), true);
  assert.equal(bankSelectionState(moduleIds, selected), "mixed");
  selected = toggleBankSelection(moduleIds, selected);
  assert.equal(bankSelectionState(moduleIds, selected), true);
  selected = toggleBankSelection(moduleIds, selected);
  assert.equal(bankSelectionState(moduleIds, selected), false);
  assert.equal(selected.size, 0);
});

test("every active subject and board has a nonempty official topic or option outline", async () => {
  const { allSubjectsForLevel, examBoardsFor, levelLabels, slugify, OTHER_SUBJECTS_LABEL } = await import("../src/lib/subjects");
  const audit = new Set<string>();
  for (const level of Object.keys(levelLabels) as (keyof typeof levelLabels)[]) {
    for (const subject of allSubjectsForLevel(level)) {
      if (subject === OTHER_SUBJECTS_LABEL) continue;
      for (const board of examBoardsFor(level, subject)) {
        const slug = slugify(subject);
        const route = `${level}/${slug}/${board.code}`;
        if (isOfficialResourceOnlyCourse(route)) continue;
        const details = await getBankSpecificationDetails(level, slug, board.code);
        const rows = buildBankOutline(getCourseOverview(level, slug, board.code), level, slug, board.code, details);
        assert.ok(rows.length, route);
        audit.add(route);
        for (const variant of rows) {
          assert.ok(variant.source?.startsWith("https://") && variant.groups.length, route);
          const groups = variant.groups.map(group => group.id);
          assert.equal(new Set(groups).size, groups.length, route + "/" + variant.id);
          const labels = getBankPickerLabels(variant.groups);
          const numbers: string[] = [];
          const visit = (topic: (typeof variant.groups)[number]["topics"][number]) => {
            const shown = labels.topics.get(topic.id);
            assert.ok(shown?.number && /^\d+(?:\.\d+)+$/.test(shown.number), route);
            numbers.push(shown.number);
            topic.children?.forEach(visit);
          };
          for (const group of variant.groups) {
            const label = labels.sections.get(group.id);
            assert.ok(label?.title, route);
            if (label.number && !group.topics.some(t => labels.topics.get(t.id)?.number === label.number)) numbers.push(label.number);
            group.topics.forEach(visit);
          }
          assert.equal(new Set(numbers).size, numbers.length, route + "/" + variant.id + " visible numbers");
          const ids = variant.groups.flatMap(g => g.topics.flatMap(bankLeafIds));
          assert.ok(ids.length, route);
          assert.equal(new Set(ids).size, ids.length, route + "/" + variant.id);
        }
      }
    }
  }
  assert.ok(audit.size >= 1414);
});

test("option-only official specifications are browsable without inventing topics", () => {
  const result = outline("a-level", "history", "aqa");
  assert.ok(result.length >= 1);
  for (const variant of result) {
    assert.ok(variant.groups.some(group => /option/i.test(group.title) && group.topics.some(topic => topic.displayNumber)));
  }
  assert.equal(outline("level-3", "aea-mathematics", "edexcel")[0]?.groups.length, 3);
});


const detailedOutline = async (level: string, subject: string, board: string) =>
  buildBankOutline(getCourseOverview(level, subject, board), level, subject, board, await getBankSpecificationDetails(level, subject, board));

test("matched AQA Biology headings expose numbered third-level checkboxes", async () => {
  const [first] = await detailedOutline("gcse", "biology", "aqa");
  const cell = first.groups.flatMap(g => g.topics).find(t => t.displayNumber === "4.1.1");
  assert.equal(cell?.title, "Cell structure");
  assert.ok(cell.children?.some(t => t.displayNumber === "4.1.1.5" && t.title === "Microscopy"));
  assert.equal(bankSelectionState(bankLeafIds(cell), new Set([bankLeafIds(cell)[0]])), "mixed");
});

test("matched Pearson headings keep scope and qualification variants separate", async () => {
  const [linear, modular] = await detailedOutline("igcse", "biology", "edexcel");
  assert.equal(linear.id, "linear");
  assert.equal(modular.id, "modular");
  assert.equal(linear.groups[0].topics.length, 2);
  assert.ok(linear.groups[0].topics.some(t => t.title === "Characteristics of living organisms"));
  const [full] = await detailedOutline("a-level", "chemistry", "edexcel");
  const [as] = await detailedOutline("as-level", "chemistry", "edexcel");
  assert.ok(full.groups.flatMap(g => g.topics).some(t => t.displayNumber === "19C" && t.title === "Chromatography"));
  assert.ok(as.groups.flatMap(g => g.topics).some(t => t.displayNumber === "6B" && t.title === "Alkanes"));
  assert.ok(!as.groups.flatMap(g => g.topics).some(t => t.displayNumber === "19C"));

  const [fullMath] = await detailedOutline("a-level", "mathematics", "edexcel");
  const [asMath] = await detailedOutline("as-level", "mathematics", "edexcel");
  assert.ok(fullMath.groups[0].topics.find(t => t.title === "Proof")?.children?.some(t => t.title === "Proof by contradiction"));
  assert.ok(!asMath.groups[0].topics.find(t => t.title === "Proof")?.children?.some(t => t.title === "Proof by contradiction"));
});

test("tiers are declared by the course even when no papers are indexed", () => {
  const options = (level: string, subject: string, board: string) =>
    buildBankPaperFilters([], `${level}/${subject}/${board}`, getCourseOverview(level, subject, board)).tiers.map(t => t.id);
  assert.deepEqual(options("gcse", "biology", "aqa"), ["foundation", "higher"]);
  assert.deepEqual(options("igcse", "biology", "edexcel"), []);
  assert.deepEqual(options("a-level", "further-mathematics", "edexcel"), []);
});

test("tier paper filtering preserves shared paper numbers and untitled tiers", () => {
  const r = { title: "Mock", group: "Paper 1", session: "June 2025", year: 2025, questionPaper: "https://example.org/paper.pdf" };
  const options = buildBankPaperFilters([
    { ...r, title: "Paper 1 (Foundation)" },
    { ...r, title: "Paper 1 (Higher)" },
    { ...r, group: "Paper 2", title: "Paper 2 Foundation Tier" },
    { ...r, group: "Paper 3" },
    { ...r, group: "Paper 4", title: "Core practicals" },
  ], "gcse/biology/aqa");
  assert.deepEqual(options.tiers.map(x => x.id), ["foundation", "higher"]);
  assert.deepEqual(options.papers.map(x => x.tiers), [["foundation", "higher"], ["foundation"], undefined, undefined]);
});

test("question skills are scoped to the subject, with board formats separate", () => {
  const styles = (level: string, subject: string, board: string) =>
    buildBankQuestionStyles(subject, getCourseOverview(level, subject, board));
  const bio = styles("gcse", "biology", "aqa");
  assert.deepEqual(bio.skills.map(x => x.id), ["practical", "calculation", "data-interpretation"]);
  assert.deepEqual(bio.formats.map(x => x.id), ["multiple-choice", "short-answer", "structured", "extended-response"]);
  assert.ok(styles("a-level", "mathematics", "edexcel").skills.some(x => x.id === "calculation"));
  assert.ok(!styles("a-level", "mathematics", "edexcel").skills.some(x => x.id === "practical"));
  assert.ok(!styles("gcse", "english-literature", "aqa").skills.some(x => ["practical", "calculation"].includes(x.id)));
});

test("Foundation hides explicitly labelled Higher-only GCSE Biology topics", async () => {
  const [bio] = await detailedOutline("gcse", "biology", "aqa");
  assert.ok(bio.groups.some(g => g.topics.some(t => /Monoclonal antibodies.+HT only/i.test(t.title))));
  assert.ok(!bankGroupsForTier(bio.groups, "foundation").some(g => g.topics.some(t => /Monoclonal antibodies.+HT only/i.test(t.title))));
  assert.ok(bankGroupsForTier(bio.groups, "foundation").some(g => g.topics.some(t => t.title === "Cell structure")));
  assert.equal(bankGroupsForTier(bio.groups, "higher"), bio.groups);
});

test("the picker uses course-relative references without changing exam-board data", async () => {
  const [bio] = await detailedOutline("gcse", "biology", "aqa");
  const labels = getBankPickerLabels(bio.groups);
  assert.deepEqual(labels.sections.get(bio.groups[0].id), { title: "Cell biology", number: "1.0" });
  const cell = bio.groups[0].topics.find(t => t.displayNumber === "4.1.1");
  assert.ok(cell);
  assert.deepEqual(labels.topics.get(cell.id), { title: "Cell structure", number: "1.1" });
  const micro = cell.children?.find(t => t.displayNumber === "4.1.1.5");
  assert.ok(micro);
  assert.deepEqual(labels.topics.get(micro.id), { title: "Microscopy", number: "1.1.5" });
  assert.equal(labels.sections.get(bio.groups[1].id)?.number, "2.0");
  const topicIds = bankLeafIds(cell);
  assert.ok(topicIds.includes(micro.id));
  const higherOnlyGroup = bio.groups.find(group => group.topics.some(t => /HT only/i.test(t.title)));
  assert.ok(higherOnlyGroup);
  const foundation = bankGroupsForTier(bio.groups, "foundation");
  const retained = foundation.find(group => group.id === higherOnlyGroup.id);
  assert.ok(retained && retained.topics.length < higherOnlyGroup.topics.length);
  for (const t of retained.topics) assert.ok(labels.topics.has(t.id));
});

test("flat topic indexes start at 1.0, and module numbering doesn't leak into titles", () => {
  const labels = getBankPickerLabels([
    { id: "index", title: "Specification topics", topicIndex: true, topics: [
      { id: "one", title: "302 · 3D geometry" }, { id: "two", title: "4.2 · 1984" },
    ] },
    { id: "unit", title: "Module 12 · Poetry", topics: [{ id: "three", title: "2.1.10 Modern poetry" }] },
  ]);
  assert.deepEqual(labels.sections.get("index"), { title: "Specification topics" });
  assert.deepEqual(labels.topics.get("one"), { title: "3D geometry", number: "1.0" });
  assert.deepEqual(labels.topics.get("two"), { title: "1984", number: "2.0" });
  assert.deepEqual(labels.sections.get("unit"), { title: "Poetry", number: "3.0" });
  assert.deepEqual(labels.topics.get("three"), { title: "Modern poetry", number: "3.1" });
});

test("MEI Further Maths shows each paper once and drills into each topic", async () => {
  const [full] = await detailedOutline("a-level", "further-mathematics", "ocr-b");
  assert.equal(full.groups.length, 9);
  assert.ok(!full.groups.some(g => g.id.startsWith("option-")));
  assert.equal(full.groups.find(g => g.id === "Y431")?.title, "Y431 · Mechanics (Minor option)");
  assert.equal(full.groups.find(g => g.id === "Y421")?.title, "Y421 · Mechanics (Major option)");
  assert.ok(full.groups.every(g => g.topics.every(t => t.children?.length)));
  const [as] = await detailedOutline("as-level", "further-mathematics", "ocr-b");
  // Five current papers, then the withdrawn Mechanics b and Statistics b.
  assert.equal(as.groups.length, 7);
  assert.deepEqual(as.groups.slice(5).map(g => g.title), ["Y415 · Mechanics b (withdrawn)", "Y416 · Statistics b (withdrawn)"]);
  assert.ok(as.groups.slice(5).every(g => g.topics.every(t => t.children?.length && t.year === "12")));
  assert.ok(as.groups[0].topics.every(t => t.year === "12"));
  assert.ok(as.groups[0].topics.find(t => t.title === "Complex numbers")?.children?.every(t => !t.title.includes("De Moivre")));
  assert.ok(full.groups[0].topics.find(t => t.title === "Complex numbers")?.children?.some(t => t.title.includes("De Moivre")));
});

test("matched option rows fold into topics without removing distinct alternatives", async () => {
  const [psych] = await detailedOutline("gcse", "psychology", "edexcel");
  assert.equal(psych.groups.filter(g => g.title.includes("Criminal psychology")).length, 1);
  assert.ok(psych.groups.find(g => g.title.includes("Criminal psychology"))?.title.includes("(Optional)"));
  const [furtherAs] = await detailedOutline("as-level", "further-mathematics", "edexcel");
  assert.ok(furtherAs.groups.some(g => g.title === "Approved AS combinations" && g.topics.length > 1));
  const [history] = await detailedOutline("a-level", "history", "aqa");
  assert.ok(history.groups.some(g => /option/i.test(g.title)));
});

test("nested maths stays within the correct board and qualification", async () => {
  const [a] = await detailedOutline("a-level", "further-mathematics", "edexcel");
  const [as] = await detailedOutline("as-level", "further-mathematics", "edexcel");
  assert.equal(a.groups[0].title, "Core Pure");
  assert.ok(a.groups.find(g => g.title.startsWith("Further Mechanics 1"))?.topics.some(t => t.title === "Collisions in two dimensions"));
  assert.ok(!as.groups.find(g => g.title.startsWith("Further Mechanics 1"))?.topics.some(t => t.title === "Collisions in two dimensions"));
  const [cambridge] = await detailedOutline("a-level", "further-mathematics", "cambridge");
  assert.ok(cambridge.groups.find(g => g.title === "Further Pure Mathematics 2")?.topics.some(t => t.title === "Matrices" && t.children?.some(c => c.title.includes("Eigenvalues"))));
  const [ocr] = await detailedOutline("gcse", "mathematics", "ocr");
  assert.ok(ocr.groups.find(g => g.title.includes("Number and calculation"))?.topics.some(t => t.children?.some(c => c.title.includes("standard form"))));
});
