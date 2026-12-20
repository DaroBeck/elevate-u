import assert from "node:assert/strict";
import test from "node:test";
import { getSchema, type JSONContent } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { getNotebookOutline, notebookTemplates } from "../src/lib/notebookStudyTools";

test("each template opens with a fresh, structurally valid editable document", () => {
  assert.equal(new Set(notebookTemplates.map(template => template.id)).size, notebookTemplates.length);
  assert.ok(notebookTemplates.length >= 7);
  const schema = getSchema([StarterKit]);
  for (const template of notebookTemplates) {
    const first = template.create();
    const second = template.create();
    assert.equal(first.type, "doc", template.id);
    assert.doesNotThrow(() => schema.nodeFromJSON(first).check(), template.id);
    assert.ok(first.content?.length, template.id);
    assert.ok(first.content!.every(n => n.type && n.type !== "html"), template.id);
    assert.ok(first.content!.some(n => n.type === "paragraph" && !n.content), template.id);
    assert.deepEqual(first, second);
    assert.notEqual(first.content, second.content);
    first.content!.length = 0;
    assert.ok(second.content?.length);
  }
});

test("recall and past-paper review prompts lead to specific next actions", () => {
  const recall = notebookTemplates.find(template => template.id === "recall")!.create();
  assert.deepEqual(getNotebookOutline(recall).map(x => x.text), ["Recall prompt", "From memory", "Check against the source", "Next review"]);
  assert.match(JSON.stringify(recall), /one cue to answer again/);
  const paper = notebookTemplates.find(template => template.id === "paper-review")!.create();
  assert.deepEqual(getNotebookOutline(paper).map(x => x.level), [2, 2, 2, 2, 3, 3, 2]);
  assert.match(JSON.stringify(paper), /up to three exact question numbers/);
});

test("outline keeps exact heading occurrence for duplicates, nesting and blank headings", () => {
  const content: JSONContent = { type: "doc", content: [
    { type: "heading" },
    { type: "paragraph", content: [{ type: "text", text: "Not a heading" }] },
    { type: "heading", attrs: { level: 3 }, content: [{ type: "text", text: "  Example" }, { type: "hardBreak" }, { type: "text", text: " one   " }] },
    { type: "blockquote", content: [{ type: "heading", attrs: { level: 7 }, content: [{ type: "text", text: "Example one" }] }] },
  ] };
  assert.deepEqual(getNotebookOutline(content), [
    { index: 1, level: 3, text: "Example one" },
    { index: 2, level: 2, text: "Example one" },
  ]);
  assert.deepEqual(getNotebookOutline(notebookTemplates[0].create()), []);
});
