import assert from "node:assert/strict";
import test from "node:test";
import { initialNotebookState, notebookWikiHref, type NotebookNote } from "../src/lib/notebook";
import { buildNotebookGraph, notebookGraphPath, notebookMapPoints, notebookMentionCandidates, notebookNeighborhood, notebookQuickResults } from "../src/lib/notebookDiscovery";

function note(id: string, title: string, text = "", patch: Partial<NotebookNote> = {}): NotebookNote {
  return {
    id, title, createdAt: 1, updatedAt: 1, sectionId: "general-notes", tags: [], favorite: false,
    archivedAt: null, links: [], content: { type: "doc", content: [{ type: "paragraph", ...(text ? { content: [{ type: "text", text }] } : {}) }] },
    ...patch,
  };
}
function state(...notes: NotebookNote[]) { return { ...initialNotebookState(), notes }; }

test("graph deduplicates reciprocal and repeated links and excludes archived and missing destinations", () => {
  const doc = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "B", marks: [{ type: "link", attrs: { href: notebookWikiHref("b") } }] }] }] };
  const graph = buildNotebookGraph(state(
    note("a", "Alpha", "", { links: ["a", "b", "b", "trash", "missing"], content: doc }),
    note("b", "Beta", "", { links: ["a"] }), note("trash", "In bin", "", { archivedAt: 1, links: ["b"] }),
  ));
  assert.deepEqual(graph.edges, [{ a: "a", b: "b", aToB: true, bToA: true }]);
  assert.deepEqual([...graph.notes.keys()], ["a", "b"]);
  assert.deepEqual([...graph.peers.get("b")!], ["a"]);
});

test("local distances and shortest browser paths permit browsing against a directed link", () => {
  const graph = buildNotebookGraph(state(note("a", "Alpha", "", {links:["b"]}), note("b", "Beta", "", {links:["c"]}), note("c", "Cellulose"), note("d", "Disconnected")));
  assert.deepEqual([...notebookNeighborhood(graph,"c",1)], ["c","b"]);
  assert.deepEqual([...notebookNeighborhood(graph,"c",2)], ["c","b","a"]);
  assert.deepEqual(notebookGraphPath(graph,"c","a"), ["c","b","a"]);
  assert.deepEqual(notebookGraphPath(graph,"c","d"), []);
});

test("mention discovery only suggests exact, unique unlinked note titles in body text", () => {
  const target = note("a","Cilia (motile)");
  const linked = note("b","Existing link"," CILIA (MOTILE). ",{links:["a"]});
  const phrase = note("c","Body mention","Know how cilia (motile) move.");
  const not = note("d","Not a mention","Precilia (motile) are not a subject.");
  assert.deepEqual(notebookMentionCandidates(buildNotebookGraph(state(target,linked,phrase,not)),"a").map(note=>note.id), ["c"]);
  assert.deepEqual(notebookMentionCandidates(buildNotebookGraph(state(target,phrase,note("e","CIlia (motile)"))),"a"), []);
});

test("switcher deduplicates recent/starred pages and finds body and tag matches", () => {
  const data = state(note("a","Alpha","impulse",{favorite:true,tags:["revision"]}),note("b","Beta","homeostasis"),note("c","Deleted","impulse",{archivedAt:1}));
  assert.deepEqual(notebookQuickResults(data,"",["b","b","missing","a"]).map(row=>[row.note.id,row.category]),[["b","Recent"],["a","Recent"]]);
  assert.deepEqual(notebookQuickResults(data,"impulse #revision").map(row=>row.note.id),["a"]);
  assert.deepEqual(notebookQuickResults(data,"homeostasis").map(row=>row.note.id),["b"]);
});

test("bounded radial positions place the selected page in the centre", () => {
  const ids = Array.from({length:26}, (_,i)=>String(i));
  const points = notebookMapPoints(ids,"4");
  assert.equal(points.length,26);
  assert.deepEqual(points[0],{id:"4",x:380,y:212});
  assert.ok(points.every(p=>p.x>=62 && p.x<=698 && p.y>=35 && p.y<=389));
});
