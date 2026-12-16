import { strict as assert } from "node:assert";
import { test } from "node:test";
import { officialCatalogueUrl, checkOfficialResource, checkSmallBatch } from "../scripts/official-resource-health.mjs";

const target = {url:"https://www.ocr.org.uk/Images/example.pdf",expectPDF:true};
function fixture(...statuses) {
  const calls = [];
  const request = async (url, options) => {
    calls.push([url,options]);
    const reply = statuses.shift();
    if (!reply) throw new Error("Unexpected request");
    return new Response(null,typeof reply === "number" ? {status:reply} : reply);
  };
  return { calls, request };
}
test("only known official hosts and narrow approved CDN paths pass", () => {
  for (const url of ["https://127.0.0.1/a","https://ocr.org.uk.example.org/a","http://ocr.org.uk/a","https://a@ocr.org.uk/a","https://ocr.org.uk:8080/a","https://ocr.org.uk/a?token=x","https://cdn.sanity.io/files/other/test/a.pdf"])
    assert.equal(officialCatalogueUrl(url),null);
  assert.equal(officialCatalogueUrl(target.url+"#page=4")?.url,target.url);
});
test("404 and 410 require corroboration by a range GET", async () => {
  for (const http of [404,410]) {
    const f=fixture(http,http);
    assert.deepEqual(await checkOfficialResource(target,f.request),{status:"confirmed-dead",http,headHttp:http});
    assert.deepEqual(f.calls.map(c=>c[1].method),["HEAD","GET"]);
    assert.equal(f.calls[1][1].headers.Range,"bytes=0-0");
    assert.ok(f.calls.every(c=>c[1].redirect==="manual" && c[1].credentials==="omit"));
  }
  assert.equal((await checkOfficialResource(target,fixture(405,404).request)).status,"inconclusive");
  assert.equal((await checkOfficialResource(target,fixture(404,403).request)).status,"restricted");
});
test("redirects are recorded but never followed; inappropriate PDF type is inconclusive", async () => {
  const moved=fixture({status:302,headers:{Location:"https://example.org/path?token=sensitive"}});
  assert.deepEqual(await checkOfficialResource(target,moved.request),{status:"redirected",http:302});
  assert.equal(moved.calls.length,1);
  assert.equal((await checkOfficialResource(target,fixture({status:200,headers:{"Content-Type":"text/html"}}).request)).status,"inconclusive");
  assert.equal((await checkOfficialResource(target,fixture({status:200,headers:{"Content-Type":"application/pdf"}}).request)).status,"reachable");
  assert.equal((await checkOfficialResource(target,async()=>{throw new Error("network");})).status,"transient");
});
test("429 pauses other aliases of that publisher; batch size has a hard cap", async () => {
  const f=fixture({status:429,headers:{"Retry-After":"60"}},503);
  const rows=await checkSmallBatch([target,{...target,url:"https://ocr.org.uk/other.pdf"},
    ...Array.from({length:15},()=>({...target,url:"https://www.aqa.org.uk/other.pdf"}))],f.request,async()=>{});
  assert.equal(f.calls.length,2);
  assert.equal(rows.length,12);
  assert.deepEqual(rows.slice(0,4).map(r=>r.status),["rate-limited","not-checked","transient","not-checked"]);
  assert.equal(rows[0].retryAfter,"60");
});
