import type { CourseOverviewVariant, OverviewAssessment } from "./model";
import { cambridgeIgcseWave2 } from "./cambridgeIgcseWave2";
const b="https://www.cambridgeinternational.org/";
const source=(code:string,period:string,asset:string)=>[{label:`Cambridge official ${code} syllabus (${period})`,href:b+`Images/${asset}-syllabus.pdf`}];
const row=(n:number,title:string,minutes:number,marks:number,weight:string,summary:string,component=false):OverviewAssessment=>({id:"p"+n,label:`${component?"Component":"Paper"} ${n} · ${title}`,minutes,marks,weight,summary});
export const cambridgeIgcseWave3:Record<string,CourseOverviewVariant[]>={};
const languages=[
 ["french","French",[["0520","664620","743340"],["7156","664663","743940"]]],
 ["spanish-foreign-language","Spanish",[["0530","664626","743350"],["7160","664667","743948"]]],
 ["german","German",[["0525","664624","743346"],["7159","664665","743944"]]],
] as const;
for(const [slug,name,specs] of languages)cambridgeIgcseWave3[`igcse/${slug}/cambridge`]=specs.flatMap(([code,old,next],grade)=>[false,true].map(future=>{
 const period=future?"2028–30":"2025–27", raw=future?40:45;
 return {id:`${code}-${future?2028:2025}`,name:`${name} (${grade?"9–1":"A*–G"}) · ${period}`,code,summary:`For exams ${period}. All candidates take four papers, each worth 25%.`,
 assessments:[
  row(1,"Listening",50,40,"25%","Approximately 50 minutes. Respond to recorded spoken material."),
  row(2,"Reading",60,raw,"25%","Read and respond to written texts."),
  row(3,"Speaking",10,40,"25%","Approximately 10 minutes. One role-play and conversations on two topics; conducted by the centre and moderated by Cambridge."),
  row(4,"Writing",60,raw,"25%","Write for set purposes and audiences in the target language."),
 ],
 topics:["Everyday activities","Personal and social life","The world around us","The world of work","The international world"].map((title,i)=>({number:"ABCDE"[i],title,assessedIn:["p1","p2","p3","p4"]})),
 topicNote:"The five contexts can recur across all four language skills.",
 requirements:[{label:"Speaking",text:"The separately scheduled speaking test is required and contributes 25% to the final grade."}],
 sources:source(code,period,`${future?next:old}-${future?"2028-2030":"2025-2027"}`),
 };
}));
cambridgeIgcseWave3["igcse/additional-mathematics/cambridge"]=[["2025–27","662470-2025-2027"],["2028–30","745683-2028-2030"]].map(([period,asset],i)=>({
 id:`0606-${i?2028:2025}`,name:`Additional Mathematics · ${period}`,code:"0606",summary:`For exams ${period}. Take both written papers. Grades A*–E are available.`,
 assessments:[row(1,"Non-calculator",120,80,"50%","Answer all questions without a calculator."),row(2,"Calculator",120,80,"50%","Answer all questions. Bring a scientific calculator.")],
 topics:"Functions|Quadratic functions|Factors of polynomials|Equations, inequalities and graphs|Simultaneous equations|Logarithmic and exponential functions|Straight-line graphs|Coordinate geometry of the circle|Circular measure|Trigonometry|Permutations and combinations|Series|Two-dimensional vectors|Calculus".split("|").map((title,j)=>({number:String(j+1),title,assessedIn:["p1","p2"]})),
 requirements:[{label:"Calculator rules",text:"Calculators are not permitted in Paper 1. A scientific calculator is needed in Paper 2."}],sources:source("0606",period,asset),
}));
cambridgeIgcseWave3["igcse/english-as-2nd-language/cambridge"]=( [["0510","A*–G","721337","endorsement"],["0511","A*–G","721343","count"],["0993","9–1","721392","endorsement"],["0991","9–1","721375","count"],["0465","C–G","721307","core"]] as const).map(([code,scale,asset,mode])=>{
 const core=mode==="core", count=mode==="count";
 return {id:code,name:`${scale} · ${core?"Egypt Core":count?"Count-in Speaking":"Speaking endorsement"}`,code,summary:`For exams 2027–29. ${core?"The Egypt Core route has two papers and no speaking exam.":count?"Speaking contributes to the overall award.":"Speaking is required but separately endorsed."}`,
 assessments:[
  row(1,"Reading and writing",core?105:120,60,count?"50%":"70%","Four reading and two writing exercises.",!core),
  row(2,"Listening",core?45:50,core?30:40,count?"25%":"30%","Approximately this duration; five exercises.",!core),
  ...(!core?[row(3,"Speaking",15,40,count?"25%":"Separately endorsed","Approximately 10–15 minutes. A required centre-conducted speaking test.",true)]:[]),
 ],
 topics:[{title:"Reading",assessedIn:["p1"],subtopics:["Understanding detail and implied meaning","Selecting information and recognising viewpoints"]},{title:"Writing",assessedIn:["p1"],subtopics:["Purpose and audience","Organising ideas","Vocabulary and accuracy"]},{title:"Listening",assessedIn:["p2"],subtopics:["Identifying information","Interpreting spoken ideas and opinions"]},...(!core?[{title:"Speaking",assessedIn:["p3"],subtopics:["Responding clearly","Developing ideas","Pronunciation and interaction"]}]:[])],
 requirements:[{label:"Speaking rules",text:core?"0465 is the separate Egypt Core syllabus. There is no speaking exam.":count?"Speaking counts for 25%.":"Speaking is required but does not affect the overall written grade."}],sources:source(code,"2027–29",asset+"-2027-2029"),
 };
});

function copyForO(v:CourseOverviewVariant,title:string,code:string,period:string,asset:string):CourseOverviewVariant {
 return {...v,id:`${code}-${period.slice(0,4)}`,name:`${title} · ${period}`,code,sources:source(code,period,asset)};
}
cambridgeIgcseWave3["o-level/additional-mathematics/cambridge"]=cambridgeIgcseWave3["igcse/additional-mathematics/cambridge"].map((v,i)=>copyForO(v,"Additional Mathematics","4037",i?"2028–30":"2025–27",i?"744873-2028-2030":"662720-2025-2027"));
const econ=cambridgeIgcseWave2["igcse/economics/cambridge"][0];
cambridgeIgcseWave3["o-level/economics/cambridge"]=[copyForO(econ,"Economics","2281","2027–29","718206-2027-2029")];
const business=cambridgeIgcseWave2["igcse/business/cambridge"][0];
cambridgeIgcseWave3["o-level/business/cambridge"]=[{...copyForO(business,"Business","7081","2027–29","718211-2027-2029"),summary:"For exams 2027–29. This replaces O Level Business Studies 7115 after November 2026. Take both written papers."}];
cambridgeIgcseWave3["o-level/computer-science/cambridge"]=cambridgeIgcseWave2["igcse/computer-science/cambridge"].filter(v=>v.code==="0478").map((v,i)=>({
 ...copyForO(v,"Computer Science","2210",i?"2029–31":"2026–28",i?"763448-2029-2031":"697287-2026-2028"),
 assessments:v.assessments.map((a,j)=>i&&j===0?{...a,summary:"Computer systems and logic. Programming fundamentals may also underpin questions; see the detailed assessment section."}:a),
}));
const geo=cambridgeIgcseWave2["igcse/geography/cambridge"].find(v=>v.code==="0460"&&!v.id.includes("-cw"))!;
cambridgeIgcseWave3["o-level/geography/cambridge"]=[{
 ...copyForO(geo,"Geography","2217","2027–29","718204-2027-2029"),summary:"For exams 2027–29. All candidates take Physical Geography, Human Geography and written Geographical Investigations. There is no coursework route.",
 assessments:geo.assessments.map((a,i)=>i===2?{...a,label:"Paper 3 · Geographical Investigations"}:a),
 requirements:[{label:"Geographical investigations",text:"All candidates take written Paper 3. Learn the stages of geographical enquiry and how to interpret fieldwork evidence."},{label:"Geographical examples",text:"Prepare relevant examples of the kind required by the syllabus. Your centre chooses appropriate cases or places."}],
}];
