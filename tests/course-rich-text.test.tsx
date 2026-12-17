import assert from "node:assert/strict";
import test from "node:test";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {parseCourse} from "../src/lib/course";
import {validCourseDraft} from "../src/lib/courseEditorial";
import {courseRichTextPlain, parseCourseRichText} from "../src/lib/courseRichText";
import {CourseRichContent} from "../src/components/shared/CourseRichContent";

const paragraph=(text:string)=>({type:"paragraph",content:[{type:"text",text}]});
const doc=(...content:unknown[])=>({type:"doc",content});
const render=(input:unknown)=>renderToStaticMarkup(createElement(CourseRichContent,{doc:parseCourseRichText(input)!}));

test("formatting, numbering, and accessible equation markup survive canonicalization",()=>{
  const formatted=doc({
    type:"heading",attrs:{level:1,textAlign:"center"},
    content:[{type:"text",text:"Lesson aim",marks:[{type:"bold"},{type:"italic"}]}],
  },{
    type:"orderedList",attrs:{start:2},
    content:[{type:"listItem",content:[{type:"paragraph",content:[
      {type:"text",text:"Simplify 2/3",marks:[{type:"underline"},
        {type:"textStyle",attrs:{fontFamily:"Georgia",fontSize:"18px",color:"#113366",lineHeight:null}}]},
    ]}]}],
  });
  const parsed=parseCourseRichText(formatted)!;
  assert.equal(courseRichTextPlain(parsed),"Lesson aim\nSimplify 2/3");
  const html=render(formatted);
  assert.match(html,/<h3 style="text-align:center"/);
  assert.match(html,/<em><strong>Lesson aim<\/strong><\/em>/);
  assert.match(html,/<ol[^>]+start="2"/);
  assert.match(html,/<u>Simplify .*<mfrac>/);
  assert.match(html,/style="font-family:Georgia;font-size:18px;color:#113366"/);
});

test("allowlist prevents stored HTML or CSS, invalid tree shapes and excessive nesting",()=>{
  const html=render(doc({type:"paragraph",attrs:{textAlign:"url(evil)",onClick:"javascript:alert(1)"},content:[
    {type:"text",text:"<img src=x onerror=alert(1)>",marks:[
      {type:"link",attrs:{href:"javascript:alert(1)"}},
      {type:"textStyle",attrs:{fontFamily:"url(evil)",fontSize:"20000px",color:"var(--evil)",background:"url(evil)"}},
    ]},
  ]}));
  assert.match(html,/&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.doesNotMatch(html,/<img|<a\b|url\(evil\)|var\(--evil\)|style=/);
  assert.equal(parseCourseRichText(doc({type:"iframe",attrs:{src:"https://example.com"}})),undefined);
  assert.equal(parseCourseRichText(doc({type:"paragraph",content:[paragraph("invalid nesting")]})),undefined);
  assert.equal(parseCourseRichText(doc(paragraph("a".repeat(10501)))),undefined);
  assert.equal(parseCourseRichText(doc({type:"listItem",content:[paragraph("outside list")]})),undefined);
});

test("course parser and draft validation preserve plain legacy records and supported formatted fields",()=>{
  const rich=doc(paragraph("Use dy/dx"));
  const draft={description:"Plain landing",richDescription:rich,topics:[{id:"s",title:"Section",subtopics:[{
    id:"c", title:"Chapter",objectives:["Chapter aim"],richObjectives:rich,lessons:[{
      id:"l",title:"Lesson",description:"Plain lesson",richDescription:rich,objectives:["Lesson aim"],richObjectives:rich,resources:[],
    }],
  }]}]};
  assert.ok(validCourseDraft(draft.topics));
  assert.deepEqual(parseCourse(draft),draft);
  assert.deepEqual(parseCourse([{id:"old",title:"Legacy",subtopics:[]}]),{topics:[{id:"old",title:"Legacy",subtopics:[]}]});
  const hostile=structuredClone(draft);
  hostile.topics[0].subtopics[0].lessons[0].richObjectives=doc({type:"iframe"});
  assert.equal(validCourseDraft(hostile.topics),false);
  assert.deepEqual(parseCourse(hostile).topics[0].subtopics[0].lessons[0].objectives,["Lesson aim"]);
  assert.equal(parseCourse(hostile).topics[0].subtopics[0].lessons[0].richObjectives,undefined);
});
