import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { Canopy } from "../src/components/canopy/Canopy";

test("the public Canopy landing is useful without exposing room controls", () => {
  const html = renderToStaticMarkup(<Canopy available={false} subjects={[]} />);
  assert.match(html, /<h2[^>]+id="canopy-title"[^>]*>Canopy<\/h2>/);
  assert.match(html, /Create a free account to open a shared room/);
  assert.match(html, /<button type="button"[^>]*>Start a solo focus session<\/button>/);
  assert.match(html, /href="\/hub\?view=garden"/);
  assert.match(html, /Find a group/);
  assert.doesNotMatch(html, /Create private group|your invite link/i);
});
