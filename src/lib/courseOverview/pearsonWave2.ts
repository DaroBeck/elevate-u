import type { CourseOverviewVariant, OverviewAssessment, OverviewTopic } from "./model";
import { pearsonOverviews } from "./pearson";
const B="https://qualifications.pearson.com";
const g=B+"/en/qualifications/edexcel-a-levels/";
const i=B+"/en/qualifications/edexcel-international-gcses/";
const m=B+"/content/dam/pdf/A%20Level/Mathematics/2017/specification-and-sample-assesment/";
const p=B+"/content/dam/pdf/International%20GCSE/";
const source=(page:string,pdf:string)=>[{label:"Pearson qualification page",href:page},{label:"Pearson specification",href:pdf}];
function a(id:string,label:string,code:string,minutes:number,marks:number,weight:string,summary:string):OverviewAssessment{return {id,label,code,minutes,marks,weight,summary}}
function topics(value:string, ids:string[]):OverviewTopic[]{return value.split("|").map(title=>({title,assessedIn:ids}))}
const pure="Proof|Algebra and functions|Coordinate geometry|Sequences and series|Trigonometry|Exponentials and logarithms|Differentiation|Integration|Vectors";
const applied="Statistical sampling|Data presentation and interpretation|Probability|Statistical distributions|Hypothesis testing|Quantities and units|Kinematics|Forces and Newton’s laws";
const mathematics=(as:boolean):CourseOverviewVariant[]=>{
 const code=as?"8MA0":"9MA0", app=as?"p2":"p3";
 return [{id:code,name:as?"AS Mathematics":"A Level Mathematics",code,summary:as?"Two written exams: Pure Mathematics and Statistics & Mechanics.":"Three written exams: two Pure Mathematics papers and one combined Statistics & Mechanics paper.",
 assessments:as?[a("p1","Paper 1 · Pure Mathematics",code+"/01",120,100,"62.5%","All AS pure topics."),a("p2","Paper 2 · Statistics and Mechanics",code+"/02",75,60,"37.5%","Both applied sections are compulsory.")]:[
  a("p1","Paper 1 · Pure Mathematics 1",code+"/01",120,100,"33⅓%","Any A Level pure topic."),
  a("p2","Paper 2 · Pure Mathematics 2",code+"/02",120,100,"33⅓%","Any A Level pure topic."),
  a("p3","Paper 3 · Statistics and Mechanics",code+"/03",120,100,"33⅓%","Statistics and Mechanics are two sections of this one paper."),
 ],
 topics:[...topics(pure+(as?"":"|Numerical methods"),as?["p1"]:["p1","p2"]),...topics(applied+(as?"":"|Moments"),[app])],
 requirements:[{label:"Calculators and statistics",text:"Calculators are permitted as specified by Pearson. Statistical questions can use or assume familiarity with the official Large Data Set. There is no coursework."}],
 sources:source(g+"mathematics-2017.html",m+(as?"as-l3-mathematics-specification.pdf":"a-level-l3-mathematics-specification-issue4.pdf")),
 }];
};
const furtherCore=["Proof","Complex numbers","Matrices","Further algebra and functions","Further calculus","Further vectors","Polar coordinates","Hyperbolic functions","Differential equations"];
const optMods=[["FP1","Further Pure Mathematics 1"],["FP2","Further Pure Mathematics 2"],["FS1","Further Statistics 1"],["FS2","Further Statistics 2"],["FM1","Further Mechanics 1"],["FM2","Further Mechanics 2"],["D1","Decision Mathematics 1"],["D2","Decision Mathematics 2"]] as const;
const optionsA=[["3A","FP1"],["3B","FS1"],["3C","FM1"],["3D","D1"],["4A","FP2"],["4B","FS2"],["4C","FM2"],["4D","D2"]] as const;
const optionsAS=[["2A","FP1 + FP2"],["2B","FP1 + FS1"],["2C","FP1 + FM1"],["2D","FP1 + D1"],["2E","FS1 + FM1"],["2F","FS1 + D1"],["2G","FS1 + FS2"],["2H","FM1 + D1"],["2J","FM1 + FM2"],["2K","D1 + D2"]] as const;
function further(as:boolean):CourseOverviewVariant[]{
 const code=as?"8FM0":"9FM0", options=as?optionsAS:optionsA;
 return [{id:code,name:as?"AS Further Mathematics":"A Level Further Mathematics",code,summary:as?"Take one Core Pure paper and one option paper containing two approved modules.":"Take two Core Pure papers and two valid option papers. Each of the four papers counts for 25%.",
 assessments:as?[
  a("p1","Paper 1 · Core Pure",code+"/01",100,80,"50%","Compulsory core paper."),
  a("opt","Paper 2 · Option combination",code+"/2A–2K",100,80,"50%","One exam paper combining two modules, with 40 marks per module."),
 ]:[
  a("p1","Paper 1 · Core Pure Mathematics 1",code+"/01",90,75,"25%","Any of the Core Pure topics."),
  a("p2","Paper 2 · Core Pure Mathematics 2",code+"/02",90,75,"25%","Any of the Core Pure topics."),
  a("opt1","Paper 3 · First option",code+"/3A–3D",90,75,"25%","Choose one first-level option. The second option must make an approved pair."),
  a("opt2","Paper 4 · Second option",code+"/3A–4D",90,75,"25%","Choose a different first-level option, or the matching second-level module."),
 ],
 topics:[...furtherCore.slice(0,as?6:undefined).map(title=>({title,assessedIn:as?["p1"]:["p1","p2"]})),...optMods.map(([,title])=>({title,assessedIn:as?["opt"]:["opt1","opt2"],note:"Only if it is part of your approved option combination."}))],
 options:[{label:as?"Approved AS combinations":"Option modules",intro:as?"Choose one option code. The paper contains both modules in its label.":"Either choose two different first-level options (3A–3D), or one matched pair (e.g. 3A and 4A).",choices:options.map(([c,x])=>({code:c,title:optMods.find(m=>m[0]===x)?.[1]??x}))}],
 requirements:[{label:"Coursework and calculators",text:"All papers are external written exams. An approved calculator is allowed. No coursework."}],
 sources:source(g+"mathematics-2017.html",m+(as?"as-l3-further-mathematics-specification.pdf":"a-level-l3-further-mathematics-specification.pdf")),
 }];
}
const schoolLanguages = [
 ["french","French","4FR1","international-gcse-french-specification.pdf","international-gcse-french-2017.html"],
 ["spanish-foreign-language","Spanish","4SP1","international-gcse-spanish-2017-specification1.pdf","international-gcse-spanish-2017.html"],
] as const;
const trade=(commerce:boolean):CourseOverviewVariant[]=>[false,true].map(modular=>{
 const s=commerce?"CM":"EC", code=`4${modular?"X":""}${s}1`, title=commerce?"Commerce":"Economics", m1=commerce?"Commercial operations and associated risks":"Microeconomics and business economics",m2=commerce?"Facilitating commercial operations":"Macroeconomics and the global economy";
 return {id:modular?"modular":"linear",name:modular?"Modular":"Linear",code,summary:`Two untiered written ${modular?"units":"exams"}. Both are compulsory; each makes up 50% of the grade.`,
  assessments:[m1,m2].map((label,j)=>a("p"+(j+1),`${modular?"Unit":"Paper"} ${j+1} · ${label}`,modular?`4W${s}${j+1}/01`:`${code}/0${j+1}`,90,80,"50%","Four compulsory groups of questions. Expect short responses, applied scenarios or data, and longer answers.")),
  topics:commerce?[
   {title:"Commercial operations",assessedIn:["p1"],subtopics:["Production and specialisation","Enterprises, retailers and wholesalers","Buying, selling, online commerce and international trade"]},
   {title:"Commercial risks",assessedIn:["p1"],subtopics:["Insurance and consumer protection","Exchange rates and trade protection"]},
   {title:"Finance for commerce",assessedIn:["p2"],subtopics:["Institutions and sources of finance","Payment and calculations","Measuring business performance"]},
   {title:"Aids to commerce",assessedIn:["p2"],subtopics:["Communications, transport and warehousing","Promotion, trade documents and consumer credit","Exports"]},
  ]:[
   {title:"The market system",assessedIn:["p1"],subtopics:["Scarcity and opportunity cost","Resource allocation, markets and mixed economies","Demand, supply and elasticity"]},
   {title:"Business economics",assessedIn:["p1"],subtopics:["Production and productivity","Costs, revenue and profit","Competition, labour and intervention"]},
   {title:"Government and the economy",assessedIn:["p2"],subtopics:["Objectives and policy trade-offs","Fiscal, monetary and supply-side policy"]},
   {title:"The global economy",assessedIn:["p2"],subtopics:["Globalisation","Trade and exchange rates"]},
  ],
  requirements:[{label:"Coursework and entry",text:modular?"Both written units are compulsory. There is no coursework. Centres outside the UK use cash-in when the units are complete.":"Both written exams are taken at the end of the course. There is no coursework."}],
  sources:source(i+(modular?title.toLowerCase()+"-2023-modular.html":"international-gcse-"+title.toLowerCase()+"-2017.html"),p+title+(modular?`/2023/specification-and-sample-assessments/international-gcse-in-${title.toLowerCase()}-modular-specification.pdf`:commerce?"/2017/specification-and-sample-assessments/international-gcse-Spec-Commerce.pdf":"/2017/Specification%20and%20SAMS/international-gcse-spec-9781446942789.pdf")),
 };
});
export const pearsonWave2:Record<string,CourseOverviewVariant[]> = {
 "a-level/mathematics/edexcel":mathematics(false),
 "as-level/mathematics/edexcel":mathematics(true),
 "a-level/further-mathematics/edexcel":further(false),
 "as-level/further-mathematics/edexcel":further(true),
 "igcse/further-pure-mathematics/edexcel":[{
  id:"4PM1",name:"Further Pure Mathematics",code:"4PM1",summary:"Two externally assessed calculator papers. Either paper may test any topic in the qualification.",
  assessments:[1,2].map(n=>a("p"+n,`Paper ${n}`,`4PM1/0${n}`,120,100,"50%","Questions can draw on the full specification. A formula sheet is supplied.")),
  topics:topics("Logarithmic functions and indices|The quadratic function|Identities and inequalities|Graphs|Series|Binomial series|Scalar and vector quantities|Cartesian coordinates|Calculus|Trigonometry",["p1","p2"]),
  requirements:[{label:"Prior knowledge and calculator",text:"Assumes the relevant Higher Mathematics A or Mathematics B content except statistics and matrices. Calculator papers; no coursework."}],
  sources:source(i+"international-gcse-further-pure-mathematics-2017.html",p+"Further%20Pure%20Mathematics/2016/Specification%20and%20sample%20assessments/international-gcse-in-further-pure-mathematics-spec.pdf"),
 }],
 "igcse/economics/edexcel":trade(false),
 "igcse/commerce/edexcel":trade(true),
};
for(const [slug,title,code,file,page] of schoolLanguages){
 const prior=pearsonOverviews["igcse/german/edexcel"][0];
 pearsonWave2[`igcse/${slug}/edexcel`]=[{...prior,name:`International GCSE ${title}`,code,
  assessments:prior.assessments.map((paper,index)=>({...paper,code:`${code}/0${index+1}`,...(index===0?{summary:`Seven listening tasks based on recorded ${title}. There is a separate five-minute reading period.`}:{})})),
  sources:source(i+page,p+title+"/2017/specification-and-sample-assessments/"+file),
 }];
}
