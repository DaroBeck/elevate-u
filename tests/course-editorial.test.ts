import assert from "node:assert/strict";
import test from "node:test";
import { courseTarget, validCourseDraft } from "../src/lib/courseEditorial";
import { courseForViewer, courseResourcePresentation, flattenCourseLessons, isCourseAttachmentUrl, parseCourse, toEmbedUrl, parseCourseTopics } from "../src/lib/course";

import { getFsmqPractice } from "../src/lib/topicPracticeFsmq";
import { isPracticeKind } from "../src/lib/topicPracticeDocuments";
import { fsmqFullCourseKey, getFsmqCourseStarter, getPublishedFsmqCourse } from "../src/lib/fsmqFullCoursePreview";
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

test("the published FSMQ outline contains all 36 lessons and remains editable", () => {
  assert.equal(getPublishedFsmqCourse("gcse/biology/aqa"),undefined);
  const published=getPublishedFsmqCourse(fsmqFullCourseKey)!;
  const starter = getFsmqCourseStarter(fsmqFullCourseKey)!;
  assert.deepEqual(starter,published);
  assert.notEqual(starter.topics,published.topics);
  assert.deepEqual(starter.topics.map(t=>t.subtopics.length),[4,3,2,2,2,3]);
  assert.deepEqual(starter.topics.flatMap(t=>t.subtopics).map(c=>c.lessons.length),[2,2,2,1,2,2,3,3,2,3,3,3,2,2,2,2]);
  const lessons=flattenCourseLessons(published);
  assert.equal(lessons.length,36);
  assert.equal(new Set(lessons.map(row=>row.lesson.id)).size,36);
  assert.ok(lessons.every(({lesson})=>lesson.objectives?.every(Boolean) && !lesson.videoUrl));
  assert.equal(lessons[0].lesson.id,"fsmq-algebraic-fractions");
  assert.ok(lessons[1].lesson.title.includes("Surds"));
  assert.ok(lessons.find(({lesson})=>lesson.title.includes("Identities"))?.lesson.objectives?.some(o=>o.includes(String.raw`\sin^2 \theta + \cos^2 \theta = 1`)));
  assert.ok(lessons.find(({lesson})=>lesson.title.includes("Linear Form"))?.lesson.objectives?.some(o=>o.includes("y = ka^x") && o.includes("y = kx^n")));
  for (const {lesson} of lessons) for (const resource of lesson.resources) {
    if (!resource.url.startsWith("/api/topic-practice/fsmq/")) continue;
    const [, , , , key, kind] = resource.url.split("/");
    assert.ok(getFsmqPractice(key),key);
    assert.ok(isPracticeKind(kind),kind);
  }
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
  assert.deepEqual(lessons[0].resources,[{label:"Demo",url:demo},{label:"Worksheet",url:"/worksheet.pdf"}]);
  assert.equal(lessons[1].videoUrl,"https://player.vimeo.com/video/123?h=abc123");
});
