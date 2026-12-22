import test from "node:test";
import assert from "node:assert/strict";
import { createReleaseZip, readValidatedZip, webpSize } from "../src/lib/questionBankBulkZip";
import { reviewBulkRelease, type BulkBank, bankDigest } from "../src/lib/questionBankBulkRelease";
import { getIndexedBankData } from "../src/lib/questionBankIndexed";
import { checkCatalogueLink, resourcePreflight } from "../src/lib/resourcePreflight";
import { readFileSync } from "node:fs";

const key="a123456789abcdef", newKey="1234567890abcdef";
const image=new Uint8Array(Buffer.from("UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoDAAIAAUAmJaQAA3AA/vz0AAA=","base64"));
const route="gcse/biology/aqa";
const baseline:BulkBank={[route]:{prefix:"qbank/test",papers:[{code:"8461/1F",year:2024,sitting:"June 2024",title:"Paper 1",label:"Paper 1",tier:"foundation",qp:"https://filestore.aqa.org.uk/qp.pdf",ms:"https://filestore.aqa.org.uk/ms.pdf"}],parts:[{p:0,ref:"01.1",m:1,f:"structured",d:"core",c:["1.1"],t:"Question",q:[[key,3,2]],ms:[[key,3,2]]}]}};
const candidate=()=>structuredClone(baseline);
test("ZIP accepts actual WebP and limits entries; CRC mismatch or forbidden paths fail",async()=>{
  assert.deepEqual(webpSize(image),[3,2]);
  const blob=createReleaseZip([{name:key+".webp",bytes:image}]);
  const bytes=new Uint8Array(await blob.arrayBuffer());
  const entries=await readValidatedZip(bytes);
  assert.deepEqual(entries,[{name:key+".webp",bytes:image}]);
  const altered=bytes.slice();
  altered[30+21+5]^=1;
  await assert.rejects(()=>readValidatedZip(altered),/checksum/i);
  const duplicate=new Uint8Array(await createReleaseZip([{name:key+".webp",bytes:image},{name:key+".webp",bytes:image}]).arrayBuffer());
  await assert.rejects(()=>readValidatedZip(duplicate),/duplicated/i);
  const unsupported=new Uint8Array(await createReleaseZip([{name:"malware.exe",bytes:image}]).arrayBuffer());
  await assert.rejects(()=>readValidatedZip(unsupported),/unexpected/i);
  assert.equal(webpSize(image.slice(0,10)),undefined);
});
test("baseline comparisons enforce exact paper identity, crop presence, new dimensions and duplicate IDs",async()=>{
  const model=candidate(), row=model[route].parts[0];row.q=[[newKey,3,2]];row.c=["1.2"];
  let result=reviewBulkRelease(baseline,model,[{name:newKey+".webp",bytes:image}],{[route]:["1.1","1.2"]});
  assert.equal(result.changed,1);assert.equal(result.imagesNew,1);assert.equal(result.issues.length,0);
  result=reviewBulkRelease(baseline,model,[]);assert.ok(result.issues.some(i=>i.severity==="block"));
  model[route].parts.push({...row});assert.ok(reviewBulkRelease(baseline,model,[]).issues.some(i=>/Duplicate question/.test(i.message)));
  model[route].papers[0].tier="higher";assert.ok(reviewBulkRelease(baseline,model,[]).issues.some(i=>/metadata or source/.test(i.message)));
  model[route].parts=[];assert.equal(reviewBulkRelease(baseline,model,[]).removed,1);
  assert.notEqual(await bankDigest(baseline),await bankDigest(model));
  assert.ok(reviewBulkRelease(baseline,baseline,[{name:newKey+".webp",bytes:image}]).issues.some(i=>/unreferenced/.test(i.message)));
});
test("both routes of genuine Cambridge Biology bank validate all 7151 unchanged parts",()=>{
  const raw=getIndexedBankData("as-level/biology/cambridge") as BulkBank;
  const result=reviewBulkRelease(raw,raw,[]);
  assert.equal(result.unchanged,7151);assert.equal(result.issues.length,0);
  assert.ok(Object.keys(raw).length>1);
});
test("preflight never follows redirects or blindly fetches uploaded URLs; distinguishes missing and blocked",async()=>{
  let calls=0;
  const mock=(status:number,type="application/pdf")=>(async(_url:RequestInfo|URL,opts?:RequestInit)=>{
    assert.equal(opts?.redirect,"manual");assert.equal(opts?.method,"HEAD");calls++;
    return new Response(null,{status,headers:{"content-type":type}});
  }) as typeof fetch;
  let r=await checkCatalogueLink("https://evil.test/a.pdf","unknown",mock(200));assert.equal(r.state,"unverified");assert.equal(calls,0);
  r=await checkCatalogueLink("https://filestore.aqa.org.uk/a.pdf","official",mock(404));assert.equal(r.state,"missing");assert.equal(calls,2);
  r=await checkCatalogueLink("https://filestore.aqa.org.uk/a.pdf","official",mock(403));assert.equal(r.state,"unavailable");
  r=await checkCatalogueLink("https://filestore.aqa.org.uk/a.pdf","official",mock(302));assert.equal(r.state,"unverified");
  r=await checkCatalogueLink("https://filestore.aqa.org.uk/a.pdf","official",mock(200));assert.equal(r.state,"reachable");
  const findings=resourcePreflight(route,[],[{year:2024,session:"June 2024",group:"Paper 1",title:"Paper",questionPaper:"https://filestore.aqa.org.uk/qp.pdf"}],[],new Map());
  assert.ok(findings.some(f=>/markScheme/.test(f.label)&&f.state==="review"));
});
test("actual admin view guards page and network action",()=>{
  assert.match(readFileSync("src/app/staff/resource-preflight/page.tsx","utf8"),/await requireStaffResourceAdmin\(true\)/);
  assert.match(readFileSync("src/app/staff/resource-preflight/actions.ts","utf8"),/await requireStaffResourceAdmin\(\)/);
  assert.match(readFileSync("src/app/staff/layout.tsx","utf8"),/resource-preflight", label: "Resource Preflight", adminOnly: true/);
});
