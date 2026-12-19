import assert from "node:assert/strict";
import test from "node:test";
import { Schema } from "@tiptap/pm/model";
import { EditorState, NodeSelection, TextSelection } from "@tiptap/pm/state";
import { notebookBlockDetails, notebookBlockTransaction } from "../src/components/notebook/notebookBlockActions";
import { findNotebookText, replaceNotebookMatches } from "../src/components/notebook/notebookFindEngine";
import { notebookFontFamily, notebookFontSize, notebookToggleTitle } from "../src/components/notebook/notebookEditing";

const schema = new Schema({
  nodes: {
    doc: { content: "block+" },
    paragraph: { content: "inline*", group: "block" },
    notebookToggle: { attrs: { title: { default: "Details" } }, content: "block+", group: "block" },
    text: { group: "inline" },
    notebookMath: { inline: true, atom: true, group: "inline" },
  },
  marks: { bold: {} },
});
const p = (value: string) => schema.node("paragraph", null, value ? schema.text(value) : []);
const view = (content: ReturnType<typeof p>[], at = 1, until = at) => {
  const doc = schema.node("doc", null, content);
  return EditorState.create({ doc, selection: TextSelection.create(doc, at, until) });
};
const paragraphs = (state: EditorState) => Array.from({ length: state.doc.childCount }, (_, index) => state.doc.child(index).textContent);

test("move, duplicate and remove a block while retaining a meaningful selection", () => {
  let state = view([p("Alpha"), p("Beta"), p("Gamma")], 10);
  assert.equal(notebookBlockDetails(state)?.excerpt, "Beta");
  state = state.apply(notebookBlockTransaction(state, "move-up")!);
  assert.deepEqual(paragraphs(state), ["Beta", "Alpha", "Gamma"]);
  assert.equal(notebookBlockDetails(state)?.excerpt, "Beta");
  assert.equal(state.selection.from, 3);
  state = state.apply(notebookBlockTransaction(state, "duplicate")!);
  assert.deepEqual(paragraphs(state), ["Beta", "Beta", "Alpha", "Gamma"]);
  assert.equal(notebookBlockDetails(state)?.index, 1);
  state = state.apply(notebookBlockTransaction(state, "move-down")!);
  assert.deepEqual(paragraphs(state), ["Beta", "Alpha", "Beta", "Gamma"]);
  assert.equal(notebookBlockDetails(state)?.index, 2);
  state = state.apply(notebookBlockTransaction(state, "remove")!);
  assert.deepEqual(paragraphs(state), ["Beta", "Alpha", "Gamma"]);
  assert.equal(notebookBlockDetails(state)?.excerpt, "Gamma");
});

test("nested title is used for a toggle block and invalid multi-block actions do not apply", () => {
  const one = p("One");
  const two = schema.node("notebookToggle", { title: "Facts" }, p("Inside"));
  const doc = schema.node("doc", null, [one, two]);
  const state = EditorState.create({ doc, selection: NodeSelection.create(doc, one.nodeSize) });
  assert.equal(notebookBlockDetails(state)?.excerpt, "Facts");
  const moved = state.apply(notebookBlockTransaction(state, "move-up")!);
  assert.equal(moved.doc.firstChild?.attrs.title, "Facts");
  assert.ok(moved.selection instanceof NodeSelection);
  const across = view([p("ABC"), p("DEF")], 1, 8);
  assert.equal(notebookBlockTransaction(across, "remove"), null);
  const single = view([p("A")]);
  assert.deepEqual(paragraphs(single.apply(notebookBlockTransaction(single, "remove")!)), [""]);
});

test("literal search crosses formatting changes but never an atom or paragraph boundary", () => {
  const block = schema.node("paragraph", null, [
    schema.text("Unit", [schema.mark("bold")]), schema.text("s [1]. UNIT"),
    schema.node("notebookMath"), schema.text("S"),
  ]);
  const state = view([block, p("Units")]);
  const result = findNotebookText(state.doc, "units");
  assert.equal(result.matches.length, 2);
  assert.equal(state.doc.textBetween(result.matches[0].from, result.matches[0].to), "Units");
  assert.equal(findNotebookText(state.doc, "units", true).matches.length, 0);
  assert.equal(findNotebookText(state.doc, "[1].").matches.length, 1);
  assert.equal(findNotebookText(state.doc, "sunits").matches.length, 0);
  assert.deepEqual(findNotebookText(state.doc, "units", false, 1), { matches: [result.matches[0]], truncated: true });
});

test("replace is text only, preserves starting marks, checks the document limit and supports deletion", () => {
  const strong = schema.node("paragraph", null, [schema.text("ABC", [schema.mark("bold")]), schema.text(" ABC")]);
  const state = view([strong, p("ABC")]);
  const replace = (current: EditorState, term: string, replacement: string) => current.apply(
    replaceNotebookMatches(current, findNotebookText(current.doc, term).matches, replacement)!,
  );
  const next = replace(state, "ABC", "<b>x</b>");
  assert.deepEqual(paragraphs(next), ["<b>x</b> <b>x</b>", "<b>x</b>"]);
  assert.equal(next.doc.firstChild?.firstChild?.marks[0]?.type.name, "bold");
  assert.deepEqual(paragraphs(replace(next, "<b>x</b>", "")), [" ", ""]);
  const giant = view([p("x".repeat(99_999) + "y")]);
  assert.equal(replaceNotebookMatches(giant, findNotebookText(giant.doc, "y").matches, "zzz"), null);
});

test("display styles and titled toggles accept only bounded plain values", () => {
  assert.equal(notebookToggleTitle("  Key\n point  "), "Key point");
  assert.equal(notebookToggleTitle(" "), "Details");
  assert.equal(notebookToggleTitle("x".repeat(200)).length, 120);
  assert.equal(notebookFontSize("24px"), "24px");
  assert.equal(notebookFontSize("1337px"), null);
  assert.equal(notebookFontFamily("Serif"), "Serif");
  assert.equal(notebookFontFamily("url(https://remote.test)"), null);
});
