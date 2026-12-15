import assert from "node:assert/strict";
import test from "node:test";
import { matchingResourceRevision, resourceUndoUrl } from "../src/lib/resourceHistoryPolicy";

const original="https://www.ocr.org.uk/Images/old.pdf";
const replacement="https://www.ocr.org.uk/Images/new.pdf";
test("requires the exact head when history is installed and supports legacy databases",()=>{
  const head={id:"8",afterUrl:replacement,beforeUrl:original};
  assert.equal(matchingResourceRevision("7",true,head),false);
  assert.equal(matchingResourceRevision("8",true,head),true);
  assert.equal(matchingResourceRevision(null,true,head),false);
  assert.equal(matchingResourceRevision(null,true),true);
  assert.equal(matchingResourceRevision(null,false,head),true);
});
test("rolls back only against expected current link and never recovers unsafe non-catalogue URLs",()=>{
  const head={id:"8",afterUrl:replacement,beforeUrl:original};
  const https=(url:string)=>url.startsWith("https://");
  assert.equal(resourceUndoUrl(head,replacement,original,https),original);
  assert.equal(resourceUndoUrl(head,original,original,https),undefined);
  assert.equal(resourceUndoUrl({...head,beforeUrl:null},replacement,null,https),null);
  assert.equal(resourceUndoUrl({...head,beforeUrl:"javascript:void(0)"},replacement,original,https),undefined);
});
