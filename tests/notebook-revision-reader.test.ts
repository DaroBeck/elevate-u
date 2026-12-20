import assert from "node:assert/strict";
import test from "node:test";
import { notebookRevisionHref, notebookRevisionCoursePath, notebookRevisionItemId, notebookRevisionPage, revisionNotesReferenceHref } from "../src/lib/notebookRevisionReference";
import { notebookRevisionReadingProps, resolveNotebookRevisionCourse } from "../src/lib/notebookRevisionCourse";
import { canReadNote, type RevisionNotes } from "../src/lib/revisionNotes";
import { noteAssetAllowed } from "../src/lib/revisionNoteAssets";
import { revisionDownloadAccess } from "../src/lib/membership";

const coursePath = "/igcse/chemistry/edexcel";
const itemId = "topic/modular-notes";
const variant = { tier: "Higher", format: "modular" } as const;
const bundle = { id:"df1561b0-ccda-444e-a067-3af257115285", pages:6 };
const notes: RevisionNotes = { topics: [{ id: "topic", title: "Chemistry", subtopics: [
  { id: "shared", title: "Particles", html: "Free taster", bundle },
  { id: "modular-notes", title: "Particles", html: "Protected modular text", variant, bundle,
    pdfUrl: "https://example.test/private-original.pdf" },
  { id: "all", title: "Whole course", html: "Whole-course notes", bundle: { ...bundle, courseReader: true } },
]}]};
const options = { formats: ["linear", "modular"] as const, tiers: ["Foundation", "Higher"] as const };
const studyOptions = { formats: [...options.formats], tiers: [...options.tiers] };

test("the handoff stores just exact reading routes and bounded selection state", () => {
  const input = { coursePath, variant, itemId, page: 5, noteId: "personal-note", sourceLabel:"Chemistry revision notes" };
  const href = new URL(notebookRevisionHref(input), "https://local.test");
  assert.equal(href.pathname, "/hub");
  assert.deepEqual(Object.fromEntries(href.searchParams), {
    view: "notebook", noteId: "personal-note", revisionCourse: coursePath,
    tier:"Higher", format:"modular", item:itemId, notePage:"5",
    source:coursePath + "/revision-notes?tier=Higher&format=modular&item=topic%2Fmodular-notes&notePage=5",
    label:"Chemistry revision notes",
  });
  assert.doesNotMatch(href.href, /private-original|\/api\/revision-notes|df1561b0/);
  assert.equal(revisionNotesReferenceHref({coursePath, page: 4}), coursePath + "/revision-notes");
  assert.equal(revisionNotesReferenceHref({coursePath, itemId, page: 999}), coursePath + "/revision-notes?item=topic%2Fmodular-notes");
});

test("only canonical catalogue courses can select the companion", () => {
  assert.equal(resolveNotebookRevisionCourse(coursePath)?.studySubject.name, "Chemistry");
  assert.equal(resolveNotebookRevisionCourse("/gcse/biology/aqa")?.studySubject.board, "AQA");
  assert.equal(resolveNotebookRevisionCourse("/gcse/biology/not-a-board"), undefined);
  assert.equal(resolveNotebookRevisionCourse("/gcse/not-a-subject/aqa"), undefined);
  for (const value of [
    "https://example.test/foo", "//example.test/gcse/biology/aqa", "/api/revision-notes/gcse/biology/aqa/0/download",
    "/gcse/biology/aqa/revision-notes", "/gcse/biology/aqa?gold=1", [coursePath], coursePath+"\n", "/gcse/biology/../aqa",
  ]) {
    assert.equal(notebookRevisionCoursePath(value), undefined);
    assert.equal(resolveNotebookRevisionCourse(value), undefined);
  }
  assert.equal(notebookRevisionHref({coursePath:"https://example.test/private-original.pdf"}), "/hub?view=notebook");
  assert.equal(notebookRevisionItemId("topic/../../download"),undefined);
  assert.equal(notebookRevisionItemId(itemId+"\n"),undefined);
  assert.equal(notebookRevisionPage("2\n"),undefined);
});

test("the reader shares the existing membership projection and exact format fallback, not raw originals", () => {
  const free = notebookRevisionReadingProps(notes, "free", studyOptions);
  const silver = notebookRevisionReadingProps(notes, "novice", studyOptions);
  const gold = notebookRevisionReadingProps(notes, "master", studyOptions);
  assert.deepEqual(free.views["modular:Higher"].indices, [1,2]);
  assert.deepEqual(free.views["linear:Higher"].indices, [0,2]);
  assert.equal(free.reader[0].html, "Free taster");
  assert.equal(free.reader[1].html, "");
  assert.equal(free.reader[1].pages,0);
  assert.equal(free.reader[2].available,false,"a full course reader is never the free taster");
  assert.equal(silver.reader[1].html, "Protected modular text");
  assert.equal(silver.reader[1].pages,6);
  for (const payload of [free,silver,gold])
    assert.doesNotMatch(JSON.stringify(payload), /private-original|df1561b0|pdfUrl|original\.pdf|bundle/);
});

test("ordinary asset policy denies originals to guests, Silver, Gold trial and Gold without the course", () => {
  const course = [{level:"igcse",subject:"chemistry",board:"edexcel"}];
  const other = [{level:"igcse",subject:"biology",board:"edexcel"}];
  const original = notes.topics[0].subtopics[0];
  const permitted = (tier: "free" | "novice" | "master", onTrial: boolean, saved: unknown, asset="download") =>
    noteAssetAllowed(asset, original.bundle?.pages ?? 0, canReadNote(original,0,tier),
      revisionDownloadAccess({tier,onTrial,seasonPass:false},saved,coursePath)==="allowed");
  for (const [tier,trial,saved] of [["free",false,course], ["novice",false,course], ["master",true,course], ["master",false,other]] as const)
    assert.equal(permitted(tier,trial,saved),false);
  assert.equal(permitted("master",false,course),true);
  assert.equal(permitted("free",false,[], "p2"),true,"the free taster remains viewable, not downloadable");
});
