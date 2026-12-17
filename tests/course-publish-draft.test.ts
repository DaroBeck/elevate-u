import assert from "node:assert/strict";
import test from "node:test";
import { decodeCoursePublishDraft } from "../src/lib/coursePublishDraft";
import { parseCourse } from "../src/lib/course";

const text=(value:string,marks:unknown[]=[])=>({type:"text",text:value,marks});
const doc=(...content:unknown[])=>({type:"doc",content});
const paragraph=(...content:unknown[])=>({type:"paragraph",content});
const oneLesson=[{id:"sec",title:"Section",subtopics:[{id:"ch",title:"Chapter",lessons:[{id:"lesson",title:"Lesson",resources:[]}]}]}];

function form(topics:unknown=oneLesson,description="",richDescription?:unknown){
  const f=new FormData();
  f.set("topics",JSON.stringify(topics));
  f.set("description",description);
  if(richDescription!==undefined)f.set("richDescription",JSON.stringify(richDescription));
  return f;
}

test("course publication preserves formatted structured text, original ordering and a plain-text fallback",()=>{
  const built=structuredClone(oneLesson);
  const lesson={...built[0].subtopics[0].lessons[0],objectives:["Use a fraction."],
    richObjectives:doc({type:"orderedList",content:[{type:"listItem",content:[paragraph(text("Use ",[{type:"underline"}]),text(String.raw`\(\frac{a}{b}\)`))]}]}),
    richDescription:doc(paragraph(text("Read the worked example",[{type:"bold"},{type:"textStyle",attrs:{fontFamily:"Georgia",fontSize:"20px"}}])))};
  const value=decodeCoursePublishDraft(form([{...built[0],subtopics:[{...built[0].subtopics[0],lessons:[lesson]}]}],"older summary",
    doc(paragraph(text("Updated summary",[{type:"italic"}])))));
  assert.ok(value);
  assert.equal(value.description,"Updated summary");
  assert.deepEqual(parseCourse(JSON.parse(JSON.stringify(value))),value);
  assert.equal(value.topics[0].subtopics[0].lessons[0].richObjectives?.content[0].type,"orderedList");
  assert.equal(value.topics[0].subtopics[0].lessons[0].richDescription?.content[0].content?.[0].marks?.[1]?.attrs?.fontFamily,"Georgia");
});

test("legacy drafts still publish and malformed formatting cannot replace a course",()=>{
  assert.deepEqual(decodeCoursePublishDraft(form(oneLesson,"Original summary")),{description:"Original summary",topics:oneLesson});
  assert.equal(decodeCoursePublishDraft(form(oneLesson,"safe fallback",doc({type:"iframe",attrs:{src:"https://example.org/"}}))),undefined);
  const bad=form();
  bad.set("richDescription","not-json");
  assert.equal(decodeCoursePublishDraft(bad),undefined);
  assert.equal(decodeCoursePublishDraft(form(oneLesson,"",doc(paragraph(text("x".repeat(8001)))))),undefined);
});
