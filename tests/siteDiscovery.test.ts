import assert from "node:assert/strict";
import test from "node:test";
import robots from "../src/app/robots";
import sitemap from "../src/app/sitemap";

test("sitemap lists useful canonical routes, not unfilled banks, placeholders or filter variants", () => {
  const urls = sitemap().map(entry => entry.url);
  const root = "https://elevate-u-one.vercel.app";
  assert.ok(urls.length > 100 && urls.length < 50_000);
  assert.equal(new Set(urls).size, urls.length);
  for (const path of ["/", "/gcse", "/gcse/biology/aqa", "/gcse/biology/aqa/past-papers", "/gcse/biology/aqa/question-bank", "/a-level/biology/ocr-a/question-bank"]) assert.ok(urls.includes(root + path), path);
  for (const path of ["/hub", "/staff", "/search", "/gcse/biology/aqa/full-course", "/level-3/additional-maths/ocr/question-bank"]) assert.ok(!urls.includes(root + path), path);
  assert.ok(urls.every(url => url.startsWith(root + "/") && !url.includes("?")));
  assert.equal(robots().sitemap, root + "/sitemap.xml");
});

test("preview has no sitemap entries and disallows crawlers", () => {
  const previous = process.env.VERCEL_ENV;
  process.env.VERCEL_ENV = "preview";
  try {
    assert.deepEqual(sitemap(), []);
    assert.deepEqual(robots(), { rules: { userAgent: "*", disallow: "/" } });
  } finally {
    if (previous === undefined) delete process.env.VERCEL_ENV;
    else process.env.VERCEL_ENV = previous;
  }
});
