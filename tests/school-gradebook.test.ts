import test from "node:test";
import assert from "node:assert/strict";
import { cleanSchoolGradePlan, gradePlanResult, percentageToBp, parseSchoolGradePlans, type SchoolGradePlan } from "../src/lib/schoolGradebook";
import type { SchoolAssessment } from "../src/lib/schoolAssessments";
import { readSchoolGradebooks,saveSchoolGradebook,schoolGradebookKey,removeSchoolGradebook } from "../src/lib/schoolGradebookStorage";
const course="/gcse/mathematics/aqa",today="2026-12-23";
const mark=(id:string,earned=30,total=40,others:Partial<SchoolAssessment>={}):SchoolAssessment=>({id,title:"Test "+id,subject:"Maths",term:"Autumn 2026",coursePath:course,date:"2026-11-15",type:"class-test",mode:"timed",marks:{earned,available:total},feedback:"",strengths:"",revisit:"",nextStep:"",createdAt:1,updatedAt:1,...others});
const plan=(overrides:Partial<SchoolGradePlan>={}):SchoolGradePlan=>({id:"scheme",title:"Autumn grade",subject:"Maths",coursePath:course,term:"Autumn 2026",createdAt:1,updatedAt:1,components:[{id:"a",label:"Test",weightBp:2500,assessmentId:"test"},{id:"b",label:"Mock",weightBp:7500}],bands:[{id:"band1",label:"Merit",minimumBp:7500}],targetBp:8000,...overrides});
test("precise basis points, partial weighted contributions and target across remaining weight",()=>{
 assert.equal(percentageToBp("25.50"),2550);assert.equal(percentageToBp("100.00"),10000);assert.equal(percentageToBp("12.345"),undefined);assert.equal(percentageToBp("100.01"),undefined);assert.equal(percentageToBp("-2"),undefined);
 const row=gradePlanResult(plan(),[mark("test")],today);
 assert.equal(row.totalWeightBp,10000);assert.equal(row.scoredWeightBp,2500);
 assert.equal(row.pendingWeightBp,7500);assert.equal(row.weightedPoints,18.75);
 assert.equal(row.scoredAverage,75);assert.equal(row.finalPercentage,undefined);assert.equal(row.band,undefined);
 assert.ok(Math.abs(row.target!.requiredAverage!-81.66666666666667)<1e-6);assert.equal(row.target?.possible,true);
});
test("invalid, duplicate, missing, future or grade-only components suppress all calculated results",()=>{
 const variants=[
  mark("test",30,40,{coursePath:"/gcse/mathematics/edexcel"}),
  mark("test",30,40,{term:"Spring 2027"}),
  mark("test",30,40,{marks:undefined,teacherGrade:"A"}),
  mark("test",30,40,{date:"2027-01-02"}),
 ];
 for(const row of variants){const result=gradePlanResult(plan(),[row],today);assert.ok(result.issues.length);assert.equal(result.target,undefined);assert.equal(result.scoredAverage,undefined);}
 assert.equal(gradePlanResult(plan(),[],today).target,undefined);
 const duplicate=plan({components:[{id:"a",label:"One",weightBp:5000,assessmentId:"test"},{id:"b",label:"Two",weightBp:5000,assessmentId:"test"}]});
 assert.equal(cleanSchoolGradePlan(duplicate),undefined);
 assert.ok(gradePlanResult(duplicate,[mark("test")],today).issues.length);
 const badWeight=plan({components:[{id:"a",label:"One",weightBp:5000,assessmentId:"test"}]});
 assert.equal(gradePlanResult(badWeight,[mark("test")],today).target,undefined);
 const pending=gradePlanResult(plan({components:[{id:"p",label:"All pending",weightBp:10000}]}),[],today);
 assert.equal(pending.target,undefined);
});
test("final weighted percentage and custom school band only once every component has a mark",()=>{
 const complete=plan({components:[{id:"a",label:"Test",weightBp:3000,assessmentId:"test"},{id:"b",label:"Mock",weightBp:7000,assessmentId:"mock"}]});
 const finished=gradePlanResult(complete,[mark("test",20,40),mark("mock",80,100,{type:"mock"})],today);
 assert.equal(finished.finalPercentage,71);assert.equal(finished.band,undefined);assert.equal(finished.target?.reached,false);
 const stronger=gradePlanResult(complete,[mark("test",40,40),mark("mock",80,100)],today);
 assert.equal(stronger.finalPercentage,86);assert.equal(stronger.band,"Merit");assert.equal(stronger.target?.reached,true);
 assert.equal(gradePlanResult({...complete,bands:[]},[mark("test",40,40),mark("mock",80,100)],today).band,undefined);
 const impossible=gradePlanResult(plan({targetBp:10000}),[mark("test",20,40)],today);
 assert.equal(impossible.target?.possible,false);assert.ok(impossible.target!.requiredAverage!>100);
});
test("gradebooks are owner isolated and stale writes cannot overwrite another edit",()=>{
 const data=new Map<string,string>(),store={getItem:(key:string)=>data.get(key)??null,setItem:(key:string,value:string)=>{data.set(key,value);}};
 const original=plan(),saved=saveSchoolGradebook("alice",original,undefined,undefined,store,10,()=>"g1");
 assert.equal(saved.ok,true);if(!saved.ok)return;
 assert.equal(readSchoolGradebooks("alice",store).length,1);assert.equal(readSchoolGradebooks("bob",store).length,0);
 assert.ok(saveSchoolGradebook("alice",{...original,title:"Edited"},"g1",10,store,20).ok);
 assert.equal(saveSchoolGradebook("alice",{...original,title:"Stale"},"g1",10,store,30).ok,false);
 assert.equal(readSchoolGradebooks("alice",store)[0].title,"Edited");
 assert.equal(removeSchoolGradebook("alice","g1",10,store),false);
 data.set(schoolGradebookKey("alice"),"broken");
 assert.equal(saveSchoolGradebook("alice",original,undefined,undefined,store).ok,false);
 assert.equal(data.get(schoolGradebookKey("alice")),"broken");
 assert.equal(parseSchoolGradePlans("broken"),null);
});
