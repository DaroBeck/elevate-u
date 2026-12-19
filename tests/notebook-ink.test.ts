import { test } from "node:test";
import assert from "node:assert/strict";
import { eraseInkAt, inkBounds, inkPointAt, inkStrokePath, sanitizeNotebookInk, type NotebookInkStroke } from "../src/lib/notebookInk";

const line: NotebookInkStroke={tool:"pen",color:"violet",width:4,points:[[100,500],[900,500]]};
test("ink data accepts only allowed tools, colors, bounded integer widths and normalized integer points",()=>{
  assert.deepEqual(sanitizeNotebookInk([{...line,points:[[100,500],[1.2,2],[1001,2],["10",2],[3],[1,2]],extra:"ignored"},{...line,color:"url(https://example.invalid)"},{...line,width:-5},{...line,tool:"image"},null, "stroke"]),[
    {tool:"pen",color:"violet",width:4,points:[[100,500],[1,2]]},
  ]);
  assert.deepEqual(sanitizeNotebookInk({strokes:[line]}),[]);
});
test("per-stroke and total sketch size are bounded independently",()=>{
  const payload=Array.from({length:500},()=>({...line,points:Array.from({length:400},()=>[2,3])}));
  const cleaned = sanitizeNotebookInk(payload);
  assert.ok(cleaned.length <= inkBounds.strokes);
  assert.equal(cleaned[0].points.length,inkBounds.pointsPerStroke);
  assert.equal(cleaned.reduce((total,s)=>total+s.points.length,0),inkBounds.points);
});
test("aspect-aware drawing and stroke eraser detect line segments, dots and nearest top layer",()=>{
  const dot:NotebookInkStroke={tool:"highlighter",color:"gold",width:12,points:[[500,503]]};
  assert.equal(inkStrokePath(line.points),"M100 312.5L900 312.5");
  const strokes=[line,dot];
  assert.deepEqual(eraseInkAt(strokes,[500,500],5),[line]);
  assert.deepEqual(eraseInkAt([line],[500,503],5),[]);
  assert.strictEqual(eraseInkAt(strokes,[999,990],5),strokes);
});
test("pointer position clamps outside the drawing pad and handles zero-size elements",()=>{
  assert.deepEqual(inkPointAt(70,47,{left:20,top:7,width:100,height:80}),[500,500]);
  assert.deepEqual(inkPointAt(-100,999,{left:20,top:7,width:100,height:80}),[0,1000]);
  assert.deepEqual(inkPointAt(30,40,{left:20,top:7,width:0,height:0}),[0,0]);
});
