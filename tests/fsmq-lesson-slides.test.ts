import assert from "node:assert/strict";
import test from "node:test";
import {readFile} from "node:fs/promises";
import {PDFDocument} from "pdf-lib";
import {fsmqSlidesAllowed,renderFsmqLessonSlides} from "../src/lib/fsmqLessonSlides";

test("sample teaching slides stay off production",()=>{
  assert.equal(fsmqSlidesAllowed({VERCEL_ENV:"production",NODE_ENV:"development"}),false);
  assert.equal(fsmqSlidesAllowed({VERCEL_ENV:undefined,NODE_ENV:"production"}),false);
  assert.equal(fsmqSlidesAllowed({VERCEL_ENV:"preview",NODE_ENV:"production"}),true);
  assert.equal(fsmqSlidesAllowed({VERCEL_ENV:undefined,NODE_ENV:"development"}),true);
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
