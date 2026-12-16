import assert from "node:assert/strict";
import test from "node:test";
import { archiveReturnHref, rememberArchiveView } from "../src/lib/archiveReturn";

test("the sidebar returns to the same course, sitting, tier, format and result filters", () => {
  const values = new Map<string, string>();
  const session = { setItem: (k: string, v: string) => { values.set(k, v); }, getItem: (k: string) => values.get(k) ?? null };
  const course = "/igcse/chemistry/edexcel";
  rememberArchiveView(session, course, new URLSearchParams({
    format:"modular", tier:"all", session:"January 2025", paper:"Unit 1", sort:"oldest", unfinished:"1", attempt:"do-not-reopen",
  }));
  assert.equal(archiveReturnHref(session,course),course + "/past-papers?format=modular&tier=all&paper=Unit+1&session=January+2025&sort=oldest&unfinished=1");
  assert.equal(archiveReturnHref(session,"/gcse/chemistry/edexcel"),"/gcse/chemistry/edexcel/past-papers");
  rememberArchiveView(session,course,new URLSearchParams());
  assert.equal(archiveReturnHref(session,course),course + "/past-papers");
});

test("there is always a normal archive link, even without storage or with an untrusted value", () => {
  const course = "/gcse/biology/aqa";
  assert.equal(archiveReturnHref({getItem:()=>{throw new Error("unavailable");}},course),course + "/past-papers");
  assert.equal(archiveReturnHref({getItem:()=> "destination=https://example.net&attempt=123&unfinished=0&q=cell"},course),course + "/past-papers?q=cell");
});
