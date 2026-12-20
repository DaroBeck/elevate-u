import assert from "node:assert/strict";
import test from "node:test";
import {createNotebookNote,initialNotebookState,updateNotebookNote,validateNotebookState} from "../src/lib/notebook";
import {keepBothNotebooks,notebookSyncNext,parseNotebookRemote} from "../src/lib/notebookSyncClient";
function copies(){
 const origin=createNotebookNote(initialNotebookState(),"general-notes","Original");
 const local=updateNotebookNote(origin.state,origin.id,{title:"Browser correction"});
 const remote=updateNotebookNote(origin.state,origin.id,{title:"Other device correction"});
 assert.ok(local&&remote);
 return {origin:origin.state,local,remote,id:origin.id};
}
test("simultaneous changes never upload in the background and Keep both preserves both versions",()=>{
 const {local,remote,id}=copies();
 const server={enabled:true,revision:9,notebook:remote,versions:[]};
 assert.equal(notebookSyncNext(local,6,server,{localRevision:5,remoteRevision:8}),"conflict");
 const merged=keepBothNotebooks(local,remote);
 assert.ok(merged.state&&validateNotebookState(merged.state));
 assert.equal(merged.state.notes.find(n=>n.id===id)?.title,"Browser correction");
 assert.ok(merged.state.notes.some(n=>n.id!==id&&n.title==="Other device correction"));
 assert.ok(merged.state.notebooks.some(n=>n.title.startsWith("Recovered:")));
});
test("only one-sided known changes flow automatically; a fresh or identical device can catch up",()=>{
 const {origin,local}=copies();
 assert.equal(notebookSyncNext(local,6,{enabled:true,revision:8,notebook:origin,versions:[]},{localRevision:5,remoteRevision:8}),"push");
 assert.equal(notebookSyncNext(origin,5,{enabled:true,revision:9,notebook:local,versions:[]},{localRevision:5,remoteRevision:8}),"pull");
 assert.equal(notebookSyncNext(initialNotebookState(),0,{enabled:true,revision:8,notebook:local,versions:[]}),"pull");
 assert.equal(notebookSyncNext(local,3,{enabled:true,revision:8,notebook:local,versions:[]}),"aligned");
 assert.equal(notebookSyncNext(origin,5,{enabled:false,revision:9,notebook:null,versions:[]}),"off");
 assert.equal(parseNotebookRemote({enabled:true,revision:8,notebook:{invalid:true},versions:[]}),null);
});
