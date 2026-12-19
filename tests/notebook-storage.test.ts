import assert from "node:assert/strict";
import test from "node:test";
import {
  checkpointNotebookNote, createNotebook, createNotebookNote, createNotebookSection, deleteNotebookNote,
  duplicateNotebookNote, initialNotebookState, moveNotebookNote, notebookBacklinks, notebookContentText,
  notebookNoteLinks, notebookWikiHref, restoreNotebookNote, restoreNotebookNoteVersion, sanitizeNotebookContent,
  searchNotebookNotes, trashNotebookNote, updateNotebookNote, validateNotebookState,
} from "../src/lib/notebook";
import {
  exportNotebookBackup, exportNotebookMarkdown, importNotebookMarkdown, loadNotebook, mergeNotebookBackup,
  notebookStorageKeys, parseNotebookBackup, saveNotebook,
} from "../src/lib/notebookStorage";

class MemoryStorage {
  readonly items = new Map<string, string>();
  quota = Infinity;
  getItem(key: string) { return this.items.get(key) ?? null; }
  setItem(key: string, value: string) {
    const other = [...this.items].filter(([name]) => name !== key).reduce((sum, [, content]) => sum + content.length, 0);
    if (other + value.length > this.quota) throw new DOMException("Full", "QuotaExceededError");
    this.items.set(key, value);
  }
  removeItem(key: string) { this.items.delete(key); }
}
const prose = (text: string) => ({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text }] }] });
function fixture() {
  const first = createNotebookNote(initialNotebookState(), "general-notes", "Quadratic roots", {
    title: "OCR past paper", href: "/level-3/additional-maths/ocr/past-papers?sitting=June%202025&attempt=6993%2F01",
  }, 1000);
  const second = createNotebookNote(first.state, "general-notes", "Revision plan", undefined, 2000);
  const content = { type: "doc", content: [{ type:"paragraph", content:[{ type:"text", text:"Discriminant and roots", marks:[{ type:"link", attrs:{href:notebookWikiHref(first.id)} }] }] }] };
  return {
    first: first.id, second: second.id,
    state: updateNotebookNote(second.state, second.id, { content, tags: ["#Équations", "équations", "algebra"], favorite: true }, 3000),
  };
}

test("create, move, duplicate, archive, restore and search pages without changing their original list", () => {
  const {state,first,second} = fixture();
  const notebook = createNotebook(state, "Another notebook");
  const section = createNotebookSection(notebook.state, notebook.id, "Complex numbers");
  const moved = moveNotebookNote(section.state, first, section.id);
  assert.equal(state.notes[0].sectionId, "general-notes");
  assert.deepEqual(searchNotebookNotes(moved, "roots", {notebookId:notebook.id}).map(x=>x.id),[first]);
  assert.deepEqual(searchNotebookNotes(moved, "#equations", {favorite:true}).map(x=>x.id), [second]);
  assert.equal(moved.notes[1].tags.length,2);
  const duplicate = duplicateNotebookNote(moved, second);
  assert.match(duplicate.state.notes.at(-1)?.title ?? "", /\(copy\)$/);
  assert.notEqual(duplicate.id,second);
  assert.equal(notebookNoteLinks(duplicate.state, duplicate.id)[0].id,first);
  const archived = trashNotebookNote(duplicate.state, first);
  assert.equal(searchNotebookNotes(archived, "quadratic").length,0);
  assert.equal(searchNotebookNotes(archived, "", {onlyTrash:true})[0].id,first);
  assert.equal(notebookNoteLinks(archived, second).length,0);
  assert.equal(restoreNotebookNote(archived, first).notes[0].archivedAt,null);
  assert.equal(deleteNotebookNote(moved, first),moved);
  assert.equal(deleteNotebookNote(archived, first).notes.some(x=>x.id===first),false);
});

test("wiki links and backlinks update when notes go to trash; checkpoints restore with undo copy", () => {
  const {state,first,second} = fixture();
  assert.deepEqual(notebookBacklinks(state, first).map(note=>note.id),[second]);
  assert.deepEqual(notebookBacklinks(trashNotebookNote(state, second), first),[]);
  const checkpoint = checkpointNotebookNote(state, second, 4000);
  const version = checkpoint.notes[1].versions?.[0];
  assert.ok(version);
  const edited = updateNotebookNote(checkpoint, second, {title:"Changed", content:prose("Different")}, 5000);
  const restored = restoreNotebookNoteVersion(edited, second, version.id, 6000);
  assert.equal(restored.notes[1].title,"Revision plan");
  assert.equal(restored.notes[1].versions?.[0].title,"Changed");
  assert.equal(notebookContentText(restored.notes[1].content),"Discriminant and roots");
  assert.equal(notebookBacklinks(restored, first)[0].id,second);
});

test("backup imports preserve source details and remake IDs without overwriting existing content", () => {
  const { state, first, second } = fixture();
  const withSnapshots = checkpointNotebookNote(state, second);
  const file = exportNotebookBackup(withSnapshots, 8000);
  const backup = parseNotebookBackup(file);
  assert.equal(backup.ok,true);
  if (!backup.ok) return;
  const merged = mergeNotebookBackup(state, backup.state);
  assert.deepEqual(merged.imported,{notebooks:1,sections:1,notes:2});
  assert.equal(merged.state.notes[0].id,first);
  const [copiedFirst,copiedSecond] = merged.state.notes.slice(2);
  assert.notEqual(copiedFirst.id,first);
  assert.notEqual(copiedSecond.id,second);
  assert.equal(copiedFirst.resource?.href,state.notes[0].resource?.href);
  assert.deepEqual(notebookBacklinks(merged.state, copiedFirst.id).map(note=>note.id),[copiedSecond.id]);
  assert.match(JSON.stringify(copiedSecond.versions),new RegExp(copiedFirst.id));
  assert.equal(parseNotebookBackup('{"kind":"elevateu.notebook.backup","state":{}}').ok,false);
  assert.equal(parseNotebookBackup(JSON.stringify({...state,notes:[...state.notes,state.notes[0]]})).ok,false);
  assert.equal(validateNotebookState({...state,notes:[{...state.notes[0],sectionId:"missing"}]}),null);
});

test("sanitizer strips untrusted attrs and rejects unknown or deeply nested nodes", () => {
  const safe = sanitizeNotebookContent({type:"doc", content:[{type:"paragraph", attrs:{style:"background: url(fake)"},
    content:[{type:"text",text:"Hi",marks:[{type:"link",attrs:{href:"javascript:alert(1)"}},{type:"bold"}]}]
  }] });
  assert.deepEqual(safe,{ type:"doc", content:[{type:"paragraph",content:[{type:"text",text:"Hi",marks:[{type:"bold"}]}]}] });
  assert.equal(sanitizeNotebookContent({type:"doc",content:[{type:"rawHtml"}]}),null);
  const nested = {type:"doc",content:[Array.from({length:40}).reduce<object>((child)=>({type:"blockquote",content:[child]}),{type:"paragraph"})]};
  assert.equal(sanitizeNotebookContent(nested),null);
});

test("browser storage separates accounts, notices quota, preserves older notes, and rejects stale writes", () => {
  const storage = new MemoryStorage();
  const {state,first} = fixture();
  assert.equal(saveNotebook(state,"user_ae",0,storage).ok,true);
  assert.equal(loadNotebook("user_be",storage).ok,true);
  const guest = loadNotebook(undefined,storage);
  assert.ok(guest.ok);
  assert.equal(guest.state.notes.length,0);
  const next = updateNotebookNote(state,first,{title:"Current title"});
  assert.deepEqual(saveNotebook(next,"user_ae",1,storage),{ok:true,revision:2});
  const stale = saveNotebook(state,"user_ae",1,storage);
  assert.equal(stale.ok,false);
  if (!stale.ok) assert.equal(stale.reason,"conflict");
  storage.quota = 1;
  const quota = saveNotebook(state,"user_ae",2,storage);
  assert.equal(quota.ok,false);
  if (!quota.ok) assert.equal(quota.reason,"quota");
  const loaded = loadNotebook("user_ae",storage);
  assert.ok(loaded.ok);
  assert.equal(loaded.state.notes[0].title,"Current title");
});

test("storage opens last good recovery and never blanks an unreadable notebook", () => {
  const storage = new MemoryStorage();
  const {state,first} = fixture();
  const {key,recovery} = notebookStorageKeys();
  assert.equal(saveNotebook(state,undefined,0,storage).ok,true);
  assert.equal(saveNotebook(updateNotebookNote(state,first,{title:"new"}),undefined,1,storage).ok,true);
  storage.setItem(key,"damaged");
  const load = loadNotebook(undefined,storage);
  assert.equal(load.ok,true);
  if (load.ok) {
    assert.equal(load.recovered,true);
    assert.equal(load.revision,1);
    assert.equal(load.state.notes[0].title,"Quadratic roots");
  }
  storage.removeItem(recovery);
  assert.equal(loadNotebook(undefined,storage).ok,false);
  assert.equal(saveNotebook(state,undefined,undefined,storage).ok,false);
  assert.equal(storage.getItem(key),"damaged");
});

test("Markdown import keeps rich study blocks and treats raw HTML as text", () => {
  const markdown = [
    "# Revision day", "", "Practise **quadratics**, ~~skip~~, ==do==, and $x^2$.",
    "", "- [x] First task", "- [ ] Next task", "", "1. First item", "2. Next item",
    "", "> [!TIP]", "> Check the signs.", "", "| A | B |", "| --- | --- |", "| 1 | 2 |",
    "", "```text", "<b>code</b>", "```", "", "<script>alert(1)</script>",
    "", "[safe](https://example.com) and [unsafe](javascript:evil)",
  ].join("\n");
  const imported = importNotebookMarkdown(markdown);
  assert.ok(imported.ok);
  assert.equal(imported.title,"Revision day");
  const nodes = imported.content.content ?? [];
  for (const type of ["paragraph","taskList","orderedList","notebookCallout","table","codeBlock"]) assert.equal(nodes.some(node=>node.type===type),true);
  assert.match(JSON.stringify(nodes), /notebookMath/);
  assert.match(JSON.stringify(nodes), /highlight/);
  assert.match(notebookContentText(imported.content), /<script>alert\(1\)<\/script>/);
  assert.doesNotMatch(JSON.stringify(nodes),/javascript:evil/);
  const {state,first} = fixture();
  const note = updateNotebookNote(state,first,{title:imported.title,content:imported.content}).notes[0];
  const exported = exportNotebookMarkdown(note);
  assert.match(exported, /^# Revision day/);
  assert.match(exported,/\| A \| B \|/);
  assert.match(exported,/- \[x\] First task/);
  assert.match(exported,/\[!TIP\]/);
  assert.match(exported,/\$x\^2\$/);
  assert.ok(importNotebookMarkdown(exported).ok);
});

test("private drawings survive duplicate, export/import, browser save and text-only revision changes", () => {
  const {state,first} = fixture();
  const stroke = { tool: "pen" as const, color: "blue" as const, width: 4, points: [[0, 0], [100, 100]] as [number,number][] };
  const note = updateNotebookNote(state,first,{ink:[stroke]});
  assert.deepEqual(note.notes[0].ink,[stroke]);
  const storage = new MemoryStorage();
  assert.ok(saveNotebook(note,undefined,0,storage).ok);
  const loaded = loadNotebook(undefined,storage);
  assert.ok(loaded.ok);
  assert.deepEqual(loaded.state.notes[0].ink,[stroke]);
  const copied = duplicateNotebookNote(note,first).state.notes.at(-1);
  assert.deepEqual(copied?.ink,[stroke]);
  const backup = parseNotebookBackup(exportNotebookBackup(note));
  assert.ok(backup.ok);
  assert.deepEqual(backup.state.notes[0].ink,[stroke]);
  assert.deepEqual(mergeNotebookBackup(state,backup.state).state.notes.at(-2)?.ink,[stroke]);
  const snapshot = checkpointNotebookNote(note,first);
  const version = snapshot.notes[0].versions?.[0];
  assert.ok(version);
  assert.deepEqual(restoreNotebookNoteVersion(snapshot,first,version.id).notes[0].ink,[stroke]);
  const unsafe = {...note,notes:[{...note.notes[0],ink:[{...stroke, color:"expression(alert(1))"},{...stroke,width:1000}]}]};
  assert.deepEqual(validateNotebookState(unsafe)?.notes[0].ink,[]);
});
