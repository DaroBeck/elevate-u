import assert from "node:assert/strict";
import test from "node:test";
import { downloadableHostedPdf,paperPackFiles,paperPackRequest,packPapers } from "../src/lib/paperPack";
import { storedZip } from "../src/lib/storedZip.server";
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
