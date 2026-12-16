import assert from "node:assert/strict";
import { test } from "node:test";
import { pdfStartingPage, pdfViewport } from "../src/lib/pdfViewport";

test("keeps original PDF URL and embedded source page until a control is used", () => {
  const url = "/example.pdf?token=a%2Bb#page=3";
  assert.equal(pdfViewport(url), url);
  assert.equal(pdfStartingPage(url), 3);
  assert.equal(pdfViewport(url, undefined, "125"), url + "&zoom=125");
});

test("keeps public query parameters, replaces the destination only on navigation", () => {
  const url = "/example.pdf?v=42#nameddest=questions&zoom=125";
  assert.equal(pdfViewport(url, 4, "width"), "/example.pdf?v=42#page=4&view=FitH");
  assert.equal(pdfViewport("/example.pdf#Questions", undefined, "100"), "/example.pdf#Questions");
  assert.equal(pdfViewport("/example.pdf#Questions", 2, "100"), "/example.pdf#page=2&zoom=100");
});

test("does not initialize to an invalid source page", () => {
  assert.equal(pdfStartingPage("paper.pdf#page=-3"), 1);
  assert.equal(pdfStartingPage("paper.pdf#page=1.2"), 1);
});
