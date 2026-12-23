import test from "node:test";
import assert from "node:assert/strict";
import { emptyAssessmentDraft } from "../src/lib/schoolAssessments";
import { saveSchoolAssessment,readSchoolAssessments,schoolAssessmentsKey,removeSchoolAssessment } from "../src/lib/schoolAssessmentsStorage";
test("school assessment storage isolates owners, preserves invalid history and prevents stale edits",()=>{
 const raw=new Map<string,string>();
 const fake={getItem:(k:string)=>raw.get(k)??null,setItem:(k:string,v:string)=>raw.set(k,v)};
 const descriptor=Object.getOwnPropertyDescriptor(globalThis,"localStorage");
 const windowDescriptor=Object.getOwnPropertyDescriptor(globalThis,"window");
 Object.defineProperty(globalThis,"localStorage",{configurable:true,value:fake});
 Object.defineProperty(globalThis,"window",{configurable:true,value:new EventTarget()});
 try{
   const draft={...emptyAssessmentDraft("2026-11-11"),title:"Class test",subject:"Biology",marks:{earned:6,available:10}};
   const saved=saveSchoolAssessment("alice",draft,undefined,100);
   assert.equal(saved.ok,true);if(!saved.ok)throw Error(saved.message);
   assert.equal(readSchoolAssessments("alice").length,1);
   assert.equal(readSchoolAssessments("bob").length,0);
   assert.equal(readSchoolAssessments("alice")[0].title,"Class test");
   assert.equal(saveSchoolAssessment("alice",{...draft,title:"Updated"},saved.id,110,100).ok,true);
   assert.equal(saveSchoolAssessment("alice",{...draft,title:"Stale"},saved.id,120,100).ok,false);
   assert.equal(readSchoolAssessments("alice")[0].title,"Updated");
   raw.set(schoolAssessmentsKey("alice"),"broken");
   assert.equal(saveSchoolAssessment("alice",draft).ok,false);
   assert.equal(raw.get(schoolAssessmentsKey("alice")),"broken");
   assert.equal(removeSchoolAssessment("alice",saved.id),false);
 }finally{
   if(descriptor)Object.defineProperty(globalThis,"localStorage",descriptor);else Reflect.deleteProperty(globalThis,"localStorage");
   if(windowDescriptor)Object.defineProperty(globalThis,"window",windowDescriptor);else Reflect.deleteProperty(globalThis,"window");
 }
});
