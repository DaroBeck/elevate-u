import { test } from "node:test";
import assert from "node:assert/strict";
import { decodeDeskGrades, gradeFromCompleteSet, gradeFromPaper, gradeFromTotal, gradeRows, rollingPracticeGrade } from "../src/lib/deskGrades";
import { getGradeBoundarySeries } from "../src/lib/gradeBoundarySeries";
import type { SavedPaperScore } from "../src/lib/paperChecklist";

const biology = {path:"/gcse/biology/aqa",name:"Biology",level:"GCSE",board:"AQA",defaults:{tier:"Higher" as const}};
const rows = gradeRows(getGradeBoundarySeries("gcse","biology","aqa"));
const June = rows.find(r=>r.sitting==="June 2025"&&r.tier==="Higher")!;
const score = (i:number,value:string,mode:SavedPaperScore["mode"]="timed"): SavedPaperScore => ({
 key:`2025|June 2025|Paper ${i}|Paper ${i} · Higher|8461/${i}H|Higher|`,label:`June 2025 · Paper ${i}`,value,max:100,mode,
});

test("raw total follows the exact published threshold, including just below and ungraded",()=>{
 assert.equal(June.max,200);
 assert.equal(gradeFromTotal(June,"127")?.grade,"8");
 assert.equal(gradeFromTotal(June,"126")?.grade,"7");
 assert.equal(gradeFromTotal(June,"0")?.grade,"U");
 for(const invalid of [""," ","201","12.5","-1","18%","1e2"]) assert.equal(gradeFromTotal(June,invalid),undefined);
 const foundation=rows.find(r=>r.sitting===June.sitting&&r.tier==="Foundation")!;
 assert.equal(gradeFromTotal(foundation,"141")?.grade,"5");
});

test("notional marks are paper evidence, not qualification evidence",()=>{
 assert.deepEqual([gradeFromPaper(biology,score(1,"65"))?.kind,gradeFromPaper(biology,score(1,"65"))?.grade],["component","8"]);
 assert.equal(gradeFromPaper(biology,score(1,"65","open-book")),undefined);
 assert.equal(gradeFromPaper(biology,{...score(1,"65"),max:80}),undefined);
 assert.equal(gradeFromPaper(biology,{...score(1,"65"),key:score(1,"65").key.replace("June 2025","November 2025")}),undefined);
 assert.equal(gradeFromPaper(biology,{...score(1,"65"),key:score(1,"65").key+"modified"}),undefined);
});

test("complete Biology set requires both exact timed papers with no substitution or duplicates",()=>{
 const first=score(1,"65"), second=score(2,"62");
 assert.equal(gradeFromCompleteSet(biology,June,[first,second])?.grade,"8");
 assert.equal(gradeFromCompleteSet(biology,June,[first]),undefined);
 assert.equal(gradeFromCompleteSet(biology,June,[first,second,second]),undefined);
 assert.equal(gradeFromCompleteSet(biology,June,[first,{...second,mode:"untimed"}]),undefined);
 assert.equal(gradeFromCompleteSet(biology,June,[first,{...second,key:second.key.replace("June 2025","November 2025")}]),undefined);
 assert.equal(gradeFromCompleteSet(biology,June,[first,{...second,key:second.key+"extra"}]),undefined);
 assert.equal(gradeFromCompleteSet(biology,{...June,scale:"scaled"},[first,second]),undefined);
});

test("Edexcel Maths keeps June and November separate",()=>{
 const maths={path:"/gcse/mathematics/edexcel",name:"Mathematics",level:"GCSE",board:"Edexcel"};
 const data=gradeRows(getGradeBoundarySeries("gcse","mathematics","edexcel"));
 const nov=data.find(r=>r.sitting==="November 2025"&&r.tier==="Higher")!;
 const june=data.find(r=>r.sitting==="June 2025"&&r.tier==="Higher")!;
 const papers=[1,2,3].map(i=>({...score(i,"71"),max:80,key:`2025|November 2025|Paper ${i}|Paper ${i} · Higher|1MA1/${i}H|Higher|`}));
 assert.equal(gradeFromCompleteSet(maths,nov,papers)?.grade,"9");
 assert.equal(gradeFromCompleteSet(maths,june,papers),undefined);
 assert.equal(gradeFromTotal(june,"213")?.grade,"8");
});

test("qualification tiers and modular scales are separate; missing maxima and ambiguous rows are rejected",()=>{
 const rows=gradeRows(getGradeBoundarySeries("igcse","chemistry","edexcel")).filter(r=>r.sitting==="June 2025");
 assert.ok(rows.some(r=>r.option?.includes("Modular")&&r.scale==="ums"&&r.max===240));
 assert.ok(rows.some(r=>r.option?.includes("1CR 2CR")&&r.scale==="raw"&&r.max===180));
 const source=June.source;
 const series={title:"Test",code:"TEST",maxMark:100,grades:["A"],summaryPdf:"",sittings:[{sitting:"June 2025",marks:[50],source}]};
 assert.equal(gradeRows({...series,scope:"unit"}).length,0);
 assert.equal(gradeRows({...series,sittings:[...series.sittings,...series.sittings]}).length,0);
 assert.equal(gradeRows({...series,sittings:[{...series.sittings[0],maxMarkUnavailable:true}]}).length,0);
});

test("only safe grade fields and HTTPS official provenance survive local storage reload",()=>{
 assert.deepEqual(decodeDeskGrades(JSON.stringify({target:" a* ",current:{kind:"school",grade:"b"}})),{target:"A*",current:{kind:"school",grade:"B"}});
 assert.equal(decodeDeskGrades(JSON.stringify({target:"<img>",current:{kind:"total",result:{...gradeFromTotal(June,"127"),source:"javascript:alert(1)"}}})).current,undefined);
 const result=gradeFromTotal(June,"127")!;
 assert.equal(decodeDeskGrades(JSON.stringify({current:{kind:"total",result}})).current?.kind,"total");
});

test("rolling mode saves with no score and migrates older one-paper settings",()=>{
 assert.deepEqual(decodeDeskGrades('{"current":{"kind":"paper"},"target":"9"}'),{current:{kind:"paper"},target:"9"});
 assert.deepEqual(decodeDeskGrades('{"current":{"kind":"paper","key":"old pinned score"}}').current,{kind:"paper"});
 assert.equal(rollingPracticeGrade(biology,[],rows),undefined);
});

test("timed component indications use the latest three comparable distinct papers and the boundary for each sitting",()=>{
 const maths={path:"/gcse/mathematics/edexcel",name:"Mathematics",level:"GCSE",board:"Edexcel",defaults:{tier:"Higher" as const}};
 const bySitting=(sitting:string,i:number,value:string,at:number):SavedPaperScore=>({ ...score(i,value),at,max:80,
   key:`${sitting.slice(-4)}|${sitting}|Paper ${i}|Paper ${i} · ${i===1?"Non-calculator":"Calculator"} · Higher|1MA1/${i}H|Higher|`,
   label:`${sitting} · Paper ${i}` });
 const first=bySitting("June 2025",1,"65",30), second=bySitting("November 2025",1,"40",20), third=bySitting("June 2024",1,"78",10);
 const other=bySitting("June 2025",2,"75",25), old=bySitting("November 2024",1,"80",1);
 for(const candidate of [first,second,third,other,old]) assert.ok(gradeFromPaper(maths,candidate),candidate.key);
 const result=rollingPracticeGrade(maths,[first,second,third,other,old,
   {...first,at:100,value:"100",mode:"open-book"},{...first,at:29,value:"100"}]);
 assert.equal(result?.kind,"component");
 assert.deepEqual(result?.entries.map(entry=>entry.label),[first.label,second.label,third.label]);
 const expected=Math.floor([first,second,third].map(p=>Number(gradeFromPaper(maths,p)!.grade)).reduce((a,b)=>a+b)/3);
 assert.equal(result?.grade,String(expected));
});

test("complete sets take priority and never use component cut-offs or raw marks pooled across sittings",()=>{
 const set=(year:number,value:string,at:number)=>[1,2].map(i=>({...score(i,value),at,
   key:score(i,value).key.replaceAll("2025",String(year)),label:`June ${year} · Paper ${i}`}));
 const two=set(2025,"64",10), previous=set(2024,"53",20), newer=set(2023,"100",30).slice(0,1);
 const result=rollingPracticeGrade(biology,[...two,...previous,...newer],rows);
 assert.equal(result?.kind,"qualification");
 assert.equal(result?.entries.length,2);
 assert.deepEqual(result?.entries.map(entry=>entry.label.split(" · ")[0]),["June 2024","June 2025"]);
 const achieved=result!.entries.map(entry=>Number(entry.grade));
 assert.equal(result?.grade,String(Math.floor((achieved[0]+achieved[1])/2)));
});
