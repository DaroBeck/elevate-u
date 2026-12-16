import assert from "node:assert/strict";
import test from "node:test";
import { courseTarget, validCourseDraft } from "../src/lib/courseEditorial";
import { isCourseAttachmentUrl, toEmbedUrl, parseCourseTopics } from "../src/lib/course";

const course = [{ id: "chapter", title: "Getting started", subtopics: [{id: "section", title: "The idea", lessons: [{id: "lesson", title: "A worked example", videoUrl: "https://youtu.be/bu6f8t-8NBA", resources: [{label: "Download worksheet", url: "https://elevate-u-one.vercel.app/worksheet.pdf"}]}]}]}];

test("only exact catalogue course targets are allowed", () => {
  assert.deepEqual(courseTarget("gcse", "biology", "aqa"), {level: "gcse", subjectSlug: "biology", boardCode: "aqa"});
  assert.equal(courseTarget("gcse", "../biology", "aqa"), null);
  assert.equal(courseTarget("gcse", "biology", "not-an-exam-board"), null);
});

test("valid drafts preserve custom chapter order and published course payloads", () => {
  assert.equal(validCourseDraft(course), true);
  assert.deepEqual(parseCourseTopics(course), course);
  assert.equal(validCourseDraft([course[0], course[0]]), false);
  assert.equal(validCourseDraft([{...course[0], subtopics: null}]), false);
});

test("bad document schemes and arbitrary iframe hosts are not accepted", () => {
  for (const url of ["javascript:alert(1)", "//bad.example/file.pdf", "/\\\\bad.example", "https://someone@host.example/file"]) {
    assert.equal(isCourseAttachmentUrl(url), false, url);
  }
  assert.equal(toEmbedUrl("https://video.bad.example/embed/movie"), null);
  assert.equal(toEmbedUrl("http://vimeo.com/123"), null);
  assert.equal(toEmbedUrl("https://player.vimeo.com/video/123"), "https://player.vimeo.com/video/123");
  assert.equal(toEmbedUrl("https://youtu.be/bu6f8t-8NBA"), "https://www.youtube-nocookie.com/embed/bu6f8t-8NBA");
});
