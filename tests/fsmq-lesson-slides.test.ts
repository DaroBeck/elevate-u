import assert from "node:assert/strict";
import test from "node:test";
import {readFile} from "node:fs/promises";
import {PDFDocument} from "pdf-lib";
import {isPublishedFsmqSlide,renderFsmqLessonSlides} from "../src/lib/fsmqLessonSlides";

test("only the two original, published teaching decks resolve",()=>{
  assert.equal(isPublishedFsmqSlide("algebraic-fractions"),true);
  assert.equal(isPublishedFsmqSlide("surds-and-indices"),true);
  assert.equal(isPublishedFsmqSlide("constructor"),false);
  assert.equal(isPublishedFsmqSlide("nonexistent"),false);
});

test("both original FSMQ slide decks generate branded three-page PDFs",async()=>{
  const logo=await readFile("public/branding/logo.png");
  for(const key of ["algebraic-fractions","surds-and-indices"]){
    const bytes=await renderFsmqLessonSlides(key,logo);
    assert.ok(bytes);
    const pdf=await PDFDocument.load(bytes);
    assert.equal(pdf.getPageCount(),3);
    assert.equal(pdf.getAuthor(),"ElevateU");
  }
  assert.equal(await renderFsmqLessonSlides("nonexistent",logo),null);
});
