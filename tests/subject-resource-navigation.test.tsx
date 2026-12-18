import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { SubjectResourceNavigation } from "../src/components/subjects/SubjectResourceNavigation";
import { contentTypes } from "../src/lib/subjectContent";

test("each resource shows matching-course links including grade boundaries and highlights only itself in each menu", () => {
  const coursePath = "/gcse/biology/aqa";
  const approved = ["learning-checklist", "topic-frequency", "blurt-mode",
    "past-papers", "question-bank", "subject-mastery", "revision-notes",
    "topic-practice", "flashcards", "mindmaps", "mock-papers", "full-course"];
  assert.deepEqual(contentTypes.map(({ slug }) => slug), approved);
  const expected = [...approved, "grade-boundaries"].map(slug => coursePath + "/" + slug);
  for (const current of contentTypes) {
    const html = renderToStaticMarkup(<SubjectResourceNavigation
      coursePath={coursePath} courseName="Biology" examBoard="AQA" levelLabel="GCSE"
      current={current.slug} currentLabel={current.label}
    />);
    const menus = Array.from(html.matchAll(/<nav aria-label="Subject resources".*?<\/nav>/g), m => m[0]);
    assert.equal(menus.length, 2);
    for (const nav of menus) {
      assert.deepEqual(Array.from(nav.matchAll(/href="([^"]+)"/g), match => match[1]), expected);
      assert.deepEqual(Array.from(nav.matchAll(/<a([^>]* aria-current="page"[^>]*)>/g), m => m[1].match(/href="([^"]+)"/)?.[1]), [coursePath + "/" + current.slug]);
    }
  }
});


test("matching sidebars show planned access without gating, and archive filters have a mobile link", () => {
  const props = {coursePath:"/gcse/biology/aqa", courseName:"Biology", examBoard:"AQA", levelLabel:"GCSE", current:"past-papers", currentLabel:"Past Papers"};
  const published = renderToStaticMarkup(<SubjectResourceNavigation {...props} hasArchiveFilters />);
  const unavailable = renderToStaticMarkup(<SubjectResourceNavigation {...props} />);
  assert.match(published, /Biology · AQA · GCSE/);
  assert.match(published, /href="#paper-filters"[^>]*>.*Paper filters/);
  assert.doesNotMatch(unavailable, /href="#paper-filters"/);
  for (const tier of ["Bronze","Silver","Gold"]) assert.match(published, new RegExp(tier));
  for (const label of ["Bronze · free account","Silver · £6/month","Gold · £10/month"]) assert.ok(published.includes(label), label);
});
