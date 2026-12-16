import assert from "node:assert/strict";
import test from "node:test";
import { downloadableHostedPdf,paperPackFiles,paperPackHref,paperPackRequest,packPapers } from "../src/lib/paperPack";
import { storedZip } from "../src/lib/storedZip.server";
import { paperPackManifest } from "../src/lib/paperPackManifest";
import type { PastPaper } from "../src/lib/pastPapers";
import base from "../src/lib/paperArchives/mirror/base.json";
const hosted = base.base + "/papers/gcse/biology/aqa/paper.pdf";
const june: PastPaper = {year:2025,session:"June 2025",group:"Paper 1",title:"Paper 1",questionPaper:hosted,markScheme:"https://www.aqa.org.uk/mark-scheme.pdf",extras:[{label:"same file",url:hosted+"#page=2"}]};
const mock: PastPaper = {...june,session:"Specimen 2025",kind:"specimen",title:"Specimen"};
test("pack scopes separate real exam years from specimens and dedupe exact files",()=>{
  assert.deepEqual(packPapers([june,mock],"year","2025"),[june]);
  assert.deepEqual(packPapers([june,mock],"sitting","June 2025"),[june]);
  const files=paperPackFiles([june,mock]);
  assert.equal(files.length,2);
  assert.deepEqual(files.map(f=>f.hosted),[true,false]);
  assert.equal(downloadableHostedPdf(hosted+"#page=3"),hosted);
  for(const bad of ["https://example.com/papers/a.pdf",hosted+"?download=1",base.base+"/not-papers/paper.pdf"])assert.equal(downloadableHostedPdf(bad),undefined);
  assert.equal(paperPackRequest(new URLSearchParams({course:"example.com/x/y", scope:"archive"})),undefined);
});
test("ZIP has valid stored CRC, clear end records and no unsafe ZIP paths",()=>{
  assert.throws(()=>storedZip([{name:"folder/../secret.pdf",data:Buffer.from("x")}]));
  const zip=Buffer.concat(storedZip([{name:"folder/test.txt",data:Buffer.from("123456789")}]));
  assert.equal(zip.readUInt32LE(0),0x04034b50);
  assert.equal(zip.readUInt32LE(14),0xcbf43926);
  assert.equal(zip.readUInt32LE(zip.length-22),0x06054b50);
  assert.equal(zip.readUInt16LE(zip.length-12),1);
});

test("questions-only is explicit server-side and excludes aliases, ambiguous files and all extras",()=>{
  const marks = "https://www.aqa.org.uk/released-doc.pdf";
  const misleading: PastPaper = {
    ...june, questionPaper:marks+"#page=1",
    extras:[{label:"Question insert",url:hosted+"#insert"},{label:"Scoring guidelines",url:"https://www.aqa.org.uk/key.pdf"}],
  };
  const sibling: PastPaper = {...june, title:"Paper 2", markScheme:marks};
  const combined: PastPaper = {...june, questionPaper:"https://www.aqa.org.uk/file.pdf",questionPaperLabel:"Questions and marking scheme"};
  const zip: PastPaper = {...june, questionPaper:"https://www.aqa.org.uk/exam-contents.zip"};
  const testPaper: PastPaper = {...june, questionPaper:"https://www.aqa.org.uk/clean-paper.pdf"};
  const selected = [misleading,combined,zip,testPaper];
  assert.deepEqual(paperPackFiles(selected,"questions",[...selected,sibling]).map(resource=>resource.url), [testPaper.questionPaper]);
  const request = paperPackRequest(new URL(paperPackHref("gcse/biology/aqa","sitting","June 2025",true,"questions"),"https://elevateu.example").searchParams);
  assert.equal(request?.mode,"questions");
  assert.equal(request?.list,true);
  assert.equal(paperPackRequest(new URLSearchParams({course:"gcse/biology/aqa",scope:"archive",mode:"unknown"})),undefined);
});

test("manifests show exact bytes, packaged path, links and truthful unknown sizes",()=>{
  const files = paperPackFiles([june]);
  const packaged = paperPackManifest("gcse/biology/aqa","full",files,new Map([[hosted,{status:"included",bytes:12400}]]),true);
  assert.match(packaged,/1 PDFs included; 1 documents provided as links only/);
  assert.match(packaged,/Size: 12,400 bytes/);
  assert.match(packaged,/ZIP path: june-2025\/paper-1\/question-paper.pdf/);
  assert.match(packaged,/Status: link only\nSize: unknown\nSource: https:\/\/www.aqa.org.uk\/mark-scheme.pdf/);
  const list = paperPackManifest("gcse/biology/aqa","questions",paperPackFiles([june],"questions"),new Map(),false);
  assert.match(list,/Status: available to package\nSize: unknown/);
  assert.doesNotMatch(list,/mark-scheme.pdf/);
});
