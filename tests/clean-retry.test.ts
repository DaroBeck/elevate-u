import assert from "node:assert/strict";
import test from "node:test";
import { cleanPaperHref, cleanPaperTarget, cleanQuestionHref, cleanRetryHref } from "../src/lib/cleanRetry";
import { studyLink } from "../src/lib/studyWorkspace";

const course="/gcse/biology/aqa";
test("question retry points to one indexed item and drops old practice state",()=>{
  const item=course+"/question-bank?item=paper-question-1&progress=marked&start=1";
  assert.equal(cleanQuestionHref(item),course+"/question-bank?item=paper-question-1&retry=1");
  assert.equal(cleanQuestionHref(course+"/question-bank?item=invalid%20item"),undefined);
});
test("paper retry round-trips an exact paper key without making it a resume link",()=>{
  const key="2025|June|1|Paper one|8461/1F".repeat(15);
  const link=cleanPaperHref(course,key)!;
  assert.equal(studyLink(link),link);
  const retry=new URL(cleanRetryHref(link,"1.2")!,"https://test.invalid");
  assert.equal(cleanPaperTarget(retry.searchParams),key);
  assert.equal(retry.searchParams.get("retryQuestion"),"1.2");
  assert.equal(retry.searchParams.has("attempt"),false);
});
test("reject external links, non-paper routes and ambiguous paper retry selectors",()=>{
  assert.equal(cleanRetryHref("https://external.invalid/gcse/biology/aqa/past-papers?retryPaper=test"),undefined);
  assert.equal(cleanRetryHref(course+"?retryPaper=invalid"),undefined);
  assert.equal(cleanPaperTarget(new URLSearchParams("retryPaper=a&retryPaper=b")),undefined);
});
