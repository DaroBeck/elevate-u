import test from "node:test";
import assert from "node:assert/strict";
import { navigationTarget, normaliseRichLinkTargets } from "../src/lib/navigationTarget";
import { courseContextHref, exactSetupSpecification } from "../src/lib/studySubjectDefaults";

test("ordinary internal and external links stay in the same tab", () => {
  for (const href of ["/hub", "/past-papers#paper", "https://www.ibo.org/programmes/", "https://example.org/?filename=paper.pdf", "https://example.org/a.zip", "blob:https://example.org/123"]) {
    assert.equal(navigationTarget(href), undefined);
  }
});
test("direct PDFs and known generated PDFs can open separately", () => {
  for (const href of ["/papers/foo.pdf", "https://example.org/spec.PDF?token=a#page=2", "/papers/example%2EPDF", "data:application/pdf;base64,AA=="]) {
    assert.equal(navigationTarget(href), "_blank");
  }
  assert.equal(navigationTarget("blob:https://example.org/123", "pdf"), "_blank");
});
test("rich text targets are normalised without reclassifying an exam board website", () => {
  assert.equal(normaliseRichLinkTargets('<p><a href="/search" title="x > y" target="_blank">Search</a></p>'), '<p><a href="/search" title="x > y">Search</a></p>');
  assert.match(normaliseRichLinkTargets("<a href='/exam.pdf#page=2' target='_self'>PDF</a>"), /target="_blank" rel="noopener noreferrer"/);
});
test("course context preserves the destination hash and only transfers course choices", () => {
  const params = new URLSearchParams("format=modular&tier=Higher&attempt=private&specCode=4WCH1");
  assert.equal(courseContextHref("/igcse/chemistry/edexcel?overview=1#details", params),
    "/igcse/chemistry/edexcel?overview=1&tier=Higher&format=modular&specCode=4WCH1#details");
  assert.doesNotMatch(courseContextHref("/igcse/chemistry/edexcel/past-papers?tier=Foundation&paper=1F&session=June+2025", params), /paper=|session=|attempt=/);
});
test("specification is inferred by format without requiring a tier in its name", () => {
  const specs = [{ code: "4CH1", name: "Chemistry (Linear)" }, { code: "4WCH1", name: "Chemistry (Modular)" }];
  assert.equal(exactSetupSpecification(specs, undefined, "modular", "Higher")?.code, "4WCH1");
  assert.equal(exactSetupSpecification(specs, "4CH1", "modular")?.code, "4CH1");
  assert.equal(exactSetupSpecification(specs, undefined), undefined);
});
