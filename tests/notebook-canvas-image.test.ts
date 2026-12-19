import assert from "node:assert/strict";
import test from "node:test";
import { emptyCanvas, type NotebookCanvasData } from "../src/lib/notebookCanvas";
import { canvasPngGeometry, PNG_LIMIT, wrapCanvasImageText } from "../src/lib/notebookCanvasImage";

const board:NotebookCanvasData={...emptyCanvas,cards:[
  {id:"one",x:1020,y:-940,title:"First",body:"Screen-independent card",color:"mint"},
  {id:"two",x:-700,y:220,title:"Second",body:"Off viewport",color:"lavender",noteId:"sheet"},
],arrows:[{id:"a",from:"one",to:"two",label:"Supports or complicates"}]};

test("image geometry ignores panning/zoom and encloses both actual cards",()=>{
  const size=canvasPngGeometry(board);
  assert.ok(size);
  assert.deepEqual(size,canvasPngGeometry({...board,view:{x:-22000,y:8500,zoom:.4}}));
  assert.ok(size.left<-700&&size.top<-940);
  assert.ok(size.left+size.worldWidth>1244&&size.top+size.worldHeight>344);
  assert.equal(canvasPngGeometry(emptyCanvas),null);
});

test("large diagonal world bounds never request an oversized backing buffer",()=>{
  const size=canvasPngGeometry({...board,cards:[
    {...board.cards[0],x:-25000,y:-25000},
    {...board.cards[1],x:25000,y:25000},
  ]});
  assert.ok(size);
  assert.ok(size.width<=PNG_LIMIT.edge&&size.height<=PNG_LIMIT.edge);
  assert.ok(size.width*size.height<=PNG_LIMIT.area);
  assert.ok(size.scale<1);
});

test("image text wraps paragraphs and unbroken words, applying an ellipsis to shortened text",()=>{
  const measure=(value:string)=>[...value].length;
  assert.deepEqual(wrapCanvasImageText("First line\n\nSecond line",24,measure,8),["First line","","Second line"]);
  assert.deepEqual(wrapCanvasImageText("supercalifragilistic",5,measure,2),["super","cali…"]);
  const long=wrapCanvasImageText("one two three four five",8,measure,4);
  assert.ok(long.every(line=>measure(line)<=8));
});
