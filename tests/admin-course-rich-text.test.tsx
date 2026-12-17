import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AdminCourseRichText, plainCourseTextDoc } from "../src/components/shared/AdminCourseRichText";

test("legacy objective lines open as a bulleted list and keep formula source",()=>{
  const objectives=String.raw`Know the rule.\(\frac{\sin\theta}{\cos\theta}\)`+"\r\n\r\nUse the rule.";
  const doc=plainCourseTextDoc(objectives,true);
  assert.deepEqual(doc.content,[{type:"bulletList",content:[
    {type:"listItem",content:[{type:"paragraph",content:[{type:"text",text: objectives.split("\r")[0]}]}]},
    {type:"listItem",content:[{type:"paragraph",content:[{type:"text",text:"Use the rule."}]}]},
  ]}]);
  assert.deepEqual(plainCourseTextDoc("Welcome\n\nStart here").content,[
    {type:"paragraph",content:[{type:"text",text:"Welcome"}]},
    {type:"paragraph"},
    {type:"paragraph",content:[{type:"text",text:"Start here"}]},
  ]);
});

test("server-side editor keeps its submitted plain fallback and previews maths",()=>{
  const html=renderToStaticMarkup(createElement(AdminCourseRichText,{
    label:"Course description",name:"description",plainText:"Use 3/4 of the total.",onChange:()=>{},
  }));
  assert.match(html,/name="description" value="Use 3\/4 of the total\."/);
  assert.match(html,/Course description/);
  assert.match(html,/<mfrac>/);
});
