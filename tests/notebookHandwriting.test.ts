import assert from "node:assert/strict";
import { test } from "node:test";
import {
  centreLine, eraseAt, handwritingKey, handwritingPage, inkBottom, lassoSelect, moveStrokes, parseHandwriting,
  penOutline, samplePressure, selectionBox, thinPoints, type HandwritingStroke,
} from "../src/lib/notebookHandwriting";

const pen = (id: string, pts: number[], size = 4): HandwritingStroke => ({ id, tool: "pen", colour: "ink", size, pts });

test("handwriting is kept on the device under a notebook key", () => {
  const key = handwritingKey("user_abc", "0a1b2c3d-1111-2222-3333-444455556666");
  assert.match(key, /^elevateu:notebook-handwriting:v1:user_abc:0a1b2c3d-/);
  assert.equal(handwritingKey("../evil", "x/y"), "elevateu:notebook-handwriting:v1:evil:xy");
});

test("stored handwriting is cleaned rather than trusted", () => {
  assert.deepEqual(parseHandwriting("not json").strokes, []);
  assert.deepEqual(parseHandwriting(null).strokes, []);
  const raw = JSON.stringify({ v: 1, height: 50, strokes: [
    pen("good", [10, 10, 50, 2000, -5, 400]),
    { id: "bad colour", tool: "pen", colour: "url(evil)", size: 3, pts: [1, 1, 1] },
    { id: "x", tool: "marker", colour: "ink", size: 3, pts: [1, 1, 1] },
    { id: "nan", tool: "highlighter", colour: "yellow", size: 20, pts: [NaN, 1, 1] },
  ] });
  const parsed = parseHandwriting(raw);
  assert.equal(parsed.height, handwritingPage.minHeight);
  assert.equal(parsed.strokes.length, 1);
  assert.deepEqual(parsed.strokes[0].pts, [10, 10, 50, handwritingPage.width, 0, 100]);
});

test("pen outlines are closed shapes and dots are circles", () => {
  const line = penOutline([0, 0, 50, 10, 0, 80, 20, 0, 100], 6);
  assert.match(line, /^M.*A.*A.*Z$/);
  assert.match(penOutline([5, 5, 50], 6), /a/);
  assert.equal(penOutline([], 6), "");
  assert.match(centreLine([0, 0, 50, 10, 10, 50]), /^M0,0L10,10$/);
});

test("the eraser removes only the strokes it touches", () => {
  const strokes = [pen("a", [0, 0, 50, 100, 0, 50]), pen("b", [0, 100, 50, 100, 100, 50])];
  assert.deepEqual(eraseAt(strokes, 50, 2, 3).map(s => s.id), ["b"]);
  assert.equal(eraseAt(strokes, 500, 500, 3), strokes);
});

test("lasso picks strokes inside and they move together", () => {
  const strokes = [pen("in", [10, 10, 50, 20, 20, 50]), pen("out", [200, 200, 50, 210, 210, 50])];
  const ids = lassoSelect(strokes, [0, 0, 50, 0, 50, 50, 0, 50]);
  assert.deepEqual(ids, ["in"]);
  const moved = moveStrokes(strokes, new Set(ids), 5, 7);
  assert.deepEqual(moved[0].pts, [15, 17, 50, 25, 27, 50]);
  assert.equal(moved[1], strokes[1]);
  assert.deepEqual(selectionBox(moved, new Set(ids)), { x: 11, y: 13, width: 18, height: 18 });
  assert.equal(inkBottom(strokes), 214);
});

test("samples are thinned and pressure falls back to speed", () => {
  assert.deepEqual(thinPoints([0, 0, 50, 0.1, 0, 50, 0.2, 0, 50, 5, 0, 50]), [0, 0, 50, 5, 0, 50]);
  assert.equal(samplePressure("pen", 1, 0), 100);
  assert.ok(samplePressure("mouse", 0.5, 0) > samplePressure("mouse", 0.5, 5));
});
