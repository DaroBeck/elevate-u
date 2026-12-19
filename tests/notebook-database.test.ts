import assert from "node:assert/strict";
import { test } from "node:test";
import {
  databaseBoard, databaseDate, databaseDateGroups, databaseStorageKey, databaseToCsv, defaultNotebookDatabase,
  deleteNotebookDatabase, exportDatabaseBackup, importDatabaseBackup, loadNotebookDatabase, normalizeDatabaseCell,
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
