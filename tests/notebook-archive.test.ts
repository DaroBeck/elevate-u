import assert from "node:assert/strict";
import test from "node:test";
import { deflateRawSync, crc32 } from "node:zlib";
import {
 createNotebookNote, createNotebookSubpage, initialNotebookState, notebookBacklinks,
 trashNotebookNote, updateNotebookNote,
} from "../src/lib/notebook";
import { exportNotebookZip, importNotebookZip } from "../src/lib/notebookArchive";

/** Compact independent fixture writer; the app is tested against real Deflate emitted by Node. */
function fixtureZip(files: Array<{path:string; text:string; claimedSize?:number; checksum?:number}>) {
 const local:Buffer[]=[], central:Buffer[]=[];
 let offset=0;
 for (const file of files){
  const name=Buffer.from(file.path), body=Buffer.from(file.text), packed=deflateRawSync(body), crc=file.checksum??crc32(body);
  const a=Buffer.alloc(30);
  a.writeUInt32LE(0x04034b50,0);a.writeUInt16LE(20,4);a.writeUInt16LE(8,8);
  a.writeUInt32LE(crc,14);a.writeUInt32LE(packed.length,18);a.writeUInt32LE(file.claimedSize??body.length,22);a.writeUInt16LE(name.length,26);
  local.push(a,name,packed);
  const b=Buffer.alloc(46);
  b.writeUInt32LE(0x02014b50,0);b.writeUInt16LE(20,4);b.writeUInt16LE(20,6);b.writeUInt16LE(8,10);
  b.writeUInt32LE(crc,16);b.writeUInt32LE(packed.length,20);b.writeUInt32LE(file.claimedSize??body.length,24);b.writeUInt16LE(name.length,28);b.writeUInt32LE(offset,42);
  central.push(b,name);
  offset+=a.length+name.length+packed.length;
 }
 const directory=Buffer.concat(central), e=Buffer.alloc(22);
 e.writeUInt32LE(0x06054b50,0);e.writeUInt16LE(files.length,8);e.writeUInt16LE(files.length,10);
 e.writeUInt32LE(directory.length,12);e.writeUInt32LE(offset,16);
 return Buffer.concat([...local,directory,e]);
}

test("ZIP includes human-readable nested Markdown and exactly restores private drawing, hierarchy and trash",async()=>{
 const first=createNotebookNote(initialNotebookState(),"general-notes","Circles");
 const child=createNotebookSubpage(first.state,first.id,"Tangents");
 const other=createNotebookSubpage(child.state,first.id,"Tangents");
 const state=updateNotebookNote(trashNotebookNote(other.state,other.id),first.id,{ink:[{tool:"pen",color:"blue",width:4,points:[[0,0],[10,20]]}]});
 const output=exportNotebookZip(state);
 assert.ok(output.length>200);
 const raw=Buffer.from(output).toString("utf8");
 assert.match(raw,/Notebooks\/Study notebook\/General\/Circles\.md/);
 assert.match(raw,/Notebooks\/Study notebook\/General\/Circles\/Tangents\.md/);
 assert.doesNotMatch(raw,/Circles\/Tangents \(2\)\.md/);
 assert.match(raw,/elevateu-notebook.json/);
 const imported=await importNotebookZip(output);
 assert.ok(imported.ok);
 assert.deepEqual(imported.state,state);
});

test("compressed Markdown vault rebuilds notebooks/sections, subpages and unambiguous Obsidian links",async()=>{
 const zipped=fixtureZip([
  {path:"Biology/Cell structure/Cell membranes/Transport.md",text:"# Movement\n\nLinks to [[Cell membranes|Membranes]]."},
  {path:"Biology/Cell structure/Cell membranes.md",text:"# Cell membranes\n\n**Key points**"},
  {path:"Biology/Cell structure/Drawings/Sketch.md",text:"# Sketch\n\nBody"},
  {path:"__MACOSX/metadata.md",text:"Ignore"},
  {path:".obsidian/settings.md",text:"Ignore"},
 ]);
 const imported=await importNotebookZip(zipped);
 assert.ok(imported.ok);
 const {state}=imported;
 const root=state.notes.find(note=>note.title==="Cell membranes");
 const moved=state.notes.find(note=>note.title==="Movement");
 const sketch=state.notes.find(note=>note.title==="Sketch");
 assert.equal(state.notebooks[0].title,"Biology");
 assert.equal(state.sections[0].title,"Cell structure");
 assert.equal(state.notes.length,4);
 assert.equal(moved?.parentId,root?.id);
 assert.equal(state.notes.find(note=>note.id===sketch?.parentId)?.title,"Drawings");
 assert.deepEqual(notebookBacklinks(state,root!.id).map(note=>note.id),[moved?.id]);
});

test("malformed, oversized, damaged, unsafe, duplicate and ambiguous archive contents never import partially",async()=>{
 const traversal=await importNotebookZip(fixtureZip([{path:"../secret.md",text:"Unsafe"}]));
 assert.ok(!traversal.ok&&traversal.error.includes("unsafe"));
 const duplicate=await importNotebookZip(fixtureZip([{path:"Topic.md",text:"One"},{path:"topic.md",text:"Two"}]));
 assert.ok(!duplicate.ok);
 const wrongCRC=await importNotebookZip(fixtureZip([{path:"Good.md",text:"one"},{path:"Bad.md",text:"two",checksum:42}]));
 assert.ok(!wrongCRC.ok&&wrongCRC.error.includes("integrity"));
 const tooMuch=await importNotebookZip(fixtureZip([{path:"Bomb.md",text:"x".repeat(1024),claimedSize:2}]));
 assert.ok(!tooMuch.ok&&tooMuch.error.includes("declared"));
 const obviouslyLarge=await importNotebookZip(fixtureZip([{path:"Big.md",text:"x",claimedSize:8_000_000}]));
 assert.ok(!obviouslyLarge.ok&&obviouslyLarge.error.includes("too much"));
 const invalidManifest=await importNotebookZip(fixtureZip([{path:"elevateu-notebook.json",text:"invalid"},{path:"Otherwise good.md",text:"Note"}]));
 assert.ok(!invalidManifest.ok);
 const invalidHeader=await importNotebookZip(fixtureZip([{path:"Hello.md",text:"World"}]).subarray(0,-7));
 assert.ok(!invalidHeader.ok);
});
