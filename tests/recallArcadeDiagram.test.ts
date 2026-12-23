import test from "node:test";
import assert from "node:assert/strict";
import {diagramDimensionsAllowed,diagramFileType,diagramPosition,findArcadeMarker,placeArcadeMarker,removeArcadeMarker,arcadeDiagramFileLimit} from "../src/lib/recallArcadeDiagram";
import type {ArcadeCard} from "../src/lib/recallArcade";
const card:ArcadeCard={key:"notebook:card",noteId:"notebook",noteTitle:"Personal",courses:[],card:{id:"card",prompt:"Label: my own clue",answer:"Label A",createdAt:0,dueAt:0,step:0,attempts:0,personal:true}};
test("only recognized raster signatures, declared MIME and bounded file sizes accepted",()=>{
 const png=Uint8Array.from([137,80,78,71,13,10,26,10,0,0,0,0]);
 const jpeg=Uint8Array.from([255,216,255,0,0,0,0,0,0,0,0,0]);
 const webp=Uint8Array.from([...Buffer.from("RIFF"),0,0,0,0,...Buffer.from("WEBP")]);
 assert.equal(diagramFileType(png,"image/png",12),true);assert.equal(diagramFileType(jpeg,"image/jpeg",12),true);assert.equal(diagramFileType(webp,"image/webp",12),true);
 assert.equal(diagramFileType(png,"image/jpeg",12),false);assert.equal(diagramFileType(png,"image/svg+xml",12),false);assert.equal(diagramFileType(png,"image/png",arcadeDiagramFileLimit+1),false);assert.equal(diagramFileType(new Uint8Array(12),"image/png",12),false);
 assert.equal(diagramDimensionsAllowed(4000,4000),true);assert.equal(diagramDimensionsAllowed(8000,8000),false);assert.equal(diagramDimensionsAllowed(0,100),false);
});
test("positions are clamped to the chosen image and marker numbers remain stable during edits",()=>{
 assert.deepEqual(diagramPosition(-3,105),{x:0,y:100});assert.deepEqual(diagramPosition(NaN,42.126),{x:50,y:42.1});
 const one=placeArcadeMarker({},card,20,40);const moved=placeArcadeMarker(one,card,34,56);assert.equal(moved[card.key].number,1);assert.equal(moved[card.key].x,34);
 const second={...card,key:"notebook:card2",card:{...card.card,id:"card2",answer:"Label B"}};
 const two=placeArcadeMarker(moved,second,90,80);assert.equal(two[second.key].number,2);assert.equal(removeArcadeMarker(two,card.key)[card.key],undefined);
});
test("diagram markers only resolve against the exact original card content, not inferred or changed labels",()=>{
 const markers=placeArcadeMarker({},card,25,75);assert.equal(findArcadeMarker(markers,card)?.number,1);
 assert.equal(findArcadeMarker(markers,{...card,card:{...card.card,answer:"Edited elsewhere"}}),undefined);
 assert.equal(findArcadeMarker(markers,{...card,key:"different-owner:card"}),undefined);
});
