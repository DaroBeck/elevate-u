import assert from "node:assert/strict";
import { test } from "node:test";
import {
  databaseBoard, databaseDate, databaseDateGroups, databaseStorageKey, databaseToCsv, defaultNotebookDatabase,
  databaseViewMatches, deleteNotebookDatabase, exportDatabaseBackup, importDatabaseBackup, loadNotebookDatabase, normalizeDatabaseCell, openDatabaseView, readDatabaseView, remapDatabaseNoteRelations,
  parseNotebookDatabase, sanitizeNotebookDatabase, saveNotebookDatabase, serializeNotebookDatabase, visibleDatabaseRows,
  type NotebookDatabaseState,
} from "../src/lib/notebookDatabase";

function fixture(): NotebookDatabaseState {
  return {
    ...defaultNotebookDatabase(),
    columns: [...defaultNotebookDatabase().columns, {id:"marks",title:"Marks",kind:"number"},{id:"topics",title:"Topics",kind:"tags"},{id:"revised",title:"Revised",kind:"checkbox"}],
    rows: [
      {id:"a",title:"Paper 2 corrections",values:{status:"In progress",subject:"Biology",priority:"High",due:"2026-12-20",marks:18,topics:["Cells","Enzymes"],revised:true}},
      {id:"b",title:"Paper 1",values:{status:"To do",subject:"Chemistry",priority:"Normal",due:"2026-12-18",marks:6,topics:["Ions"]}},
      {id:"c",title:"My notes",values:{status:"Done",subject:"Biology"}},
    ]
  };
}
test("database keeps typed fields and rejects malformed, duplicate or reserved identifiers", () => {
  const state=fixture();
  assert.ok(sanitizeNotebookDatabase(state));
  assert.equal(sanitizeNotebookDatabase({...state,columns:[...state.columns,state.columns[0]]}),undefined);
  assert.equal(sanitizeNotebookDatabase({...state,columns:[{id:"__proto__",title:"Hidden",kind:"text"}]}),undefined);
  assert.equal(sanitizeNotebookDatabase({...state,columns:[{id:"a",title:"Notes",kind:"text"},{id:"b",title:"notes",kind:"text"}]}),undefined);
  assert.equal(databaseDate("2026-02-30"),false);
  assert.equal(databaseDate("2028-02-29"),true);
  assert.equal(normalizeDatabaseCell({id:"number",title:"Count",kind:"number"},"2e7"),undefined);
  assert.equal(normalizeDatabaseCell({id:"number",title:"Count",kind:"number"},"-26.5"),-26.5);
  assert.deepEqual(normalizeDatabaseCell({id:"tags",title:"Tags",kind:"tags"}," Topic,topic, Another "),["Topic","Another"]);
});

test("filters any field, sorts numbers and checks, leaves blanks last, and reuses visible rows for board and dates", () => {
  const state=fixture();
  assert.deepEqual(visibleDatabaseRows(state,"ions").map(row=>row.id),["a","b"]);
  assert.deepEqual(visibleDatabaseRows({...state,filter:{column:"topics",op:"equals",value:"cells"}}).map(row=>row.id),["a"]);
  assert.deepEqual(visibleDatabaseRows({...state,filter:{column:"revised",op:"equals",value:"Unchecked"}}).map(row=>row.id),["b","c"]);
  assert.deepEqual(visibleDatabaseRows({...state,sort:{column:"marks",descending:true}}).map(row=>row.id),["a","b","c"]);
  assert.deepEqual(visibleDatabaseRows({...state,sort:{column:"marks",descending:false}}).map(row=>row.id),["b","a","c"]);
  assert.deepEqual(databaseBoard(state,visibleDatabaseRows(state,"biology")).map(lane=>[lane.option,lane.rows.map(row=>row.id)]),[["",[]],["To do",[]],["In progress",["a"]],["Done",["c"]]]);
  assert.deepEqual(databaseDateGroups(state,state.rows).map(([date])=>date),["2026-12-18","2026-12-20",""]);
});

test("portable data round-trips and CSV neutralizes formula-shaped text without corrupting numeric values", () => {
  const state=fixture();
  state.rows[0].title='=SUM(1,2)';
  state.rows[0].values.marks=-4.5;
  state.rows[0].values.subject='OCR, "A"';
  const csv=databaseToCsv(state,[state.rows[0]]);
  assert.ok(csv.includes('"\'=SUM(1,2)"'));
  assert.ok(csv.includes('"OCR, ""A"""'));
  assert.ok(csv.includes(",-4.5,"));
  assert.equal(csv.split("\r\n").length,3);
  const text=serializeNotebookDatabase(state);
  assert.ok(text);
  assert.deepEqual(parseNotebookDatabase(text),sanitizeNotebookDatabase(state));
  assert.deepEqual(importDatabaseBackup(exportDatabaseBackup(state)),sanitizeNotebookDatabase(state));
  assert.equal(importDatabaseBackup('{"version":1}'),undefined);
});

test("per-page saves and deletion are scoped, emit changes and refuse stale revisions",()=>{
  const memory=new Map<string,string>();
  const browser=new EventTarget();
  const originalStore=Object.getOwnPropertyDescriptor(globalThis,"localStorage"), originalWindow=Object.getOwnPropertyDescriptor(globalThis,"window");
  Object.defineProperty(globalThis,"localStorage",{configurable:true,value:{getItem:(key:string)=>memory.get(key)??null,setItem:(key:string,val:string)=>memory.set(key,val),removeItem:(key:string)=>memory.delete(key)}});
  Object.defineProperty(globalThis,"window",{configurable:true,value:browser});
  try {
    assert.equal(loadNotebookDatabase("alice","n1")?.revision,0);
    assert.equal(saveNotebookDatabase("alice","n1",fixture(),0)?.revision,1);
    assert.equal(saveNotebookDatabase("alice","n1",fixture(),0),undefined);
    assert.equal(loadNotebookDatabase("alice","n2")?.revision,0);
    assert.equal(loadNotebookDatabase("bob","n1")?.revision,0);
    assert.equal(deleteNotebookDatabase("alice","n1"),true);
    assert.equal(memory.has(databaseStorageKey("alice","n1")),false);
  } finally {
    if(originalStore)Object.defineProperty(globalThis,"localStorage",originalStore);else Reflect.deleteProperty(globalThis,"localStorage");
    if(originalWindow)Object.defineProperty(globalThis,"window",originalWindow);else Reflect.deleteProperty(globalThis,"window");
  }
});

test("named views restore independent sorting, filters and group fields without copying rows",()=>{
  const state=fixture();
  const saved={id:"first",title:"Priority board",view:"board" as const,boardColumn:"priority",
    filter:{column:"subject",op:"equals" as const,value:"Biology"}, sort:{column:"marks",descending:true}};
  const dated={id:"second",title:"Due dates",view:"dates" as const,dateColumn:"due",boardColumn:"status"};
  const open=openDatabaseView({...state,savedViews:[saved,dated]},"first");
  assert.equal(open.rows,state.rows);
  assert.equal(open.view,"board");
  assert.equal(open.boardColumn,"priority");
  assert.deepEqual(visibleDatabaseRows(open).map(row=>row.id),["a","c"]);
  assert.equal(databaseViewMatches(open,{...saved,dateColumn:"due"}),true);
  assert.equal(databaseViewMatches({...open,view:"table"},open),false);
  assert.equal(openDatabaseView(open,"second").view,"dates");
  assert.deepEqual(readDatabaseView(openDatabaseView(open,"second")).filter,undefined);
  assert.equal(openDatabaseView(open).activeView,undefined);
  const imported=importDatabaseBackup(exportDatabaseBackup(open));
  assert.deepEqual(imported?.savedViews?.map(row=>row.title),["Priority board","Due dates"]);
  assert.equal(imported?.rows.length,3);
  const filtered=sanitizeNotebookDatabase({...open,columns:state.columns.filter(column=>column.id!=="subject"&&column.id!=="priority")});
  assert.equal(filtered?.savedViews?.[0].filter,undefined);
  assert.equal(filtered?.savedViews?.[0].boardColumn,"status");
});

test("relation field validates local IDs, resolves note titles, and remaps only relation cells",()=>{
  const state=fixture();
  state.columns.push({id:"related",title:"Source notes",kind:"relation"});
  state.rows[0].values.related="note-old";
  state.rows[1].values.related="note-other";
  state.rows[2].values.related="javascript:ignore";
  const validated=sanitizeNotebookDatabase(state)!;
  assert.equal(validated.rows[2].values.related,undefined);
  const remapped=remapDatabaseNoteRelations(validated,new Map([["note-old","note-new"]]),true);
  assert.equal(remapped.rows[0].values.related,"note-new");
  assert.equal(remapped.rows[1].values.related,undefined);
  assert.equal(validated.rows[0].values.related,"note-old");
  assert.equal(remapped.rows[0].values.subject,"Biology");
  assert.equal(remapDatabaseNoteRelations(validated,new Map()).rows[1].values.related,"note-other");
  assert.deepEqual(visibleDatabaseRows(remapped,"chapter notes",new Map([["note-new","Chapter notes"]])).map(row=>row.id),["a"]);
  assert.match(databaseToCsv(remapped,remapped.rows,new Map([["note-new","Chapter notes"]])),/"Chapter notes"/);
});
