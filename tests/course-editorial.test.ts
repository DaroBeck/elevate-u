import assert from "node:assert/strict";
import test from "node:test";
import { courseTarget, validCourseDraft } from "../src/lib/courseEditorial";
import { courseForViewer, courseResourcePresentation, flattenCourseLessons, isCourseAttachmentUrl, parseCourse, toEmbedUrl, parseCourseTopics } from "../src/lib/course";

import { fsmqFullCourseKey, getFsmqCourseStarter, isFsmqFullCoursePreview } from "../src/lib/fsmqFullCoursePreview";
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

test("keep authored course descriptions and objectives, including legacy flat lessons", () => {
  const raw = {description:"  Welcome to the course.  ",topics:[{id:"section",title:"Section",subtopics:[{id:"chapter",title:"Chapter",objectives:["Apply algebra"],lessons:[{id:"lesson",title:"Work through fractions",objectives:["Factor the denominator"],resources:[]}]}]}]};
  const parsed = parseCourse(raw);
  assert.equal(parsed.description,"Welcome to the course.");
  assert.deepEqual(parsed.topics,raw.topics);
  assert.equal(validCourseDraft(parsed.topics),true);
  assert.equal(parseCourse([{id:"old",title:"Old course",lessons:[{id:"flat",title:"Still available",resources:[]}]}]).topics[0].subtopics[0].lessons[0].id,"flat");
  assert.equal(validCourseDraft([{...raw.topics[0],subtopics:[{...raw.topics[0].subtopics[0],objectives:[{html:"invalid"}]}]}]),false);
});

test("FSMQ deliberately demos only two lessons and supplies an editable starter without preview links", () => {
  assert.equal(isFsmqFullCoursePreview(fsmqFullCourseKey,"preview","production"),true);
  assert.equal(isFsmqFullCoursePreview(fsmqFullCourseKey,"production","development"),false);
  assert.equal(isFsmqFullCoursePreview(fsmqFullCourseKey,undefined,"production"),false);
  assert.equal(isFsmqFullCoursePreview("gcse/biology/aqa","preview","production"),false);
  const starter = getFsmqCourseStarter(fsmqFullCourseKey)!;
  assert.deepEqual(starter.topics.map(t=>t.subtopics.length),[4,3,2,2,2,3]);
  assert.deepEqual(starter.topics[2].subtopics.map(chapter=>chapter.title),["8 - Trigonometric Functions","9 - Applications of Trigonometry"]);
  const lessons=flattenCourseLessons(starter);
  assert.deepEqual(lessons.map(row=>row.lesson.title),["1 - Simplifying Algebraic Fractions","2 - Surds, Indices & Square Roots"]);
  assert.ok(lessons.every(row=>row.subtopic===starter.topics[0].subtopics[0] && row.lesson.resources.length===0));
  assert.equal(validCourseDraft(starter.topics),true);
});

test("video is streaming-only and attachments use document-specific view and download links",()=>{
  for(const bad of ["https://files.example/video.mp4","https://drive.google.com/file/d/someVideoId/view","http://player.vimeo.com/video/123"]) assert.equal(toEmbedUrl(bad),null);
  assert.equal(toEmbedUrl("https://vimeo.com/123/abc123"),"https://player.vimeo.com/video/123?h=abc123");
  assert.equal(isCourseAttachmentUrl("https://files.example/file%2Emp4"),false);
  assert.equal(isCourseAttachmentUrl("https://vimeo.com/123"),false);
  assert.deepEqual(courseResourcePresentation({label:"Worksheet",url:"/api/topic-practice/fsmq/surds-and-indices/worksheet"}),{
    embed:"/api/topic-practice/fsmq/surds-and-indices/worksheet",download:"/api/topic-practice/fsmq/surds-and-indices/worksheet?download=1",pdf:true,
  });
  assert.deepEqual(courseResourcePresentation({label:"Slides",url:"https://docs.google.com/presentation/d/test/edit"}),{
    embed:"https://docs.google.com/presentation/d/test/embed",download:"https://docs.google.com/presentation/d/test/export/pptx",pdf:false,
  });
  assert.deepEqual(courseResourcePresentation({label:"Course guide",url:"/level-3/additional-maths/ocr"}),{href:"/level-3/additional-maths/ocr",pdf:false});
});

test("the student payload removes legacy video downloads before crossing the server boundary",()=>{
  const demo = "/api/fsmq-course-preview/slides/algebraic-fractions";
  const course = {topics:[{id:"section",title:"Section",subtopics:[{id:"chapter",title:"Chapter",lessons:[
    {id:"one",title:"Lesson",videoUrl:"https://drive.google.com/file/d/privateVideo/view",resources:[
      {label:"Raw video",url:"https://cdn.example/raw.mp4"},{label:"Demo",url:demo},{label:"Worksheet",url:"/worksheet.pdf"},
    ]},
    {id:"two",title:"Second lesson",videoUrl:"https://vimeo.com/123/abc123",resources:[]},
  ]}]}]};
  const lessons=flattenCourseLessons(courseForViewer(course)).map(entry=>entry.lesson);
  assert.equal(lessons[0].videoUrl,undefined);
  assert.deepEqual(lessons[0].resources,[{label:"Worksheet",url:"/worksheet.pdf"}]);
  assert.equal(lessons[1].videoUrl,"https://player.vimeo.com/video/123?h=abc123");
  assert.equal(flattenCourseLessons(courseForViewer(course,true))[0].lesson.resources[0].url,demo);
});
