import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { OverviewPublishPreview } from "../src/app/staff/content-overview/OverviewPublishPreview";
import type { Block } from "../src/lib/contentOverview";

const heading = (text: string): Block => ({ id: "heading", type: "heading", text, size: "md" });

test("Admin View renders the actual previous and proposed content separately", () => {
  const html = renderToStaticMarkup(<OverviewPublishPreview adminView published={[heading("Published example")]} draft={[heading("Draft example")]} />);
  assert.match(html, /aria-label="Before: currently published".*?Published example.*?<\/section>/);
  assert.match(html, /aria-label="After: draft, not published".*?Draft example.*?<\/section>/);
});

test("Admin View makes removal visible while regular edit mode keeps its draft-only preview", () => {
  const admin = renderToStaticMarkup(<OverviewPublishPreview adminView published={[heading("Removed heading")]} draft={[heading(" ")]} />);
  assert.match(admin, /Removed heading/);
  assert.match(admin, /No additional content will be shown/);
  const regular = renderToStaticMarkup(<OverviewPublishPreview adminView={false} published={[heading("Live heading")]} draft={[heading("Draft heading")]} />);
  assert.doesNotMatch(regular, /Live heading|Before: currently published/);
  assert.match(regular, /Draft heading/);
});

test("rollback preview distinguishes what is live from what would be restored", () => {
  const html = renderToStaticMarkup(<OverviewPublishPreview adminView isRollback published={[heading("Current")]} draft={[heading("Previous")]} />);
  assert.match(html, /aria-label="Before: currently published".*?Current.*?<\/section>/);
  assert.match(html, /aria-label="After: restored version, not published".*?Previous.*?<\/section>/);
});
