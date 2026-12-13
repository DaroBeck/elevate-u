import type { CourseOverviewVariant, OverviewAssessment, OverviewTopic } from "./model";

type Level="a-level"|"as-level";
const scienceKeys={biology:"Biology",chemistry:"Chemistry",physics:"Physics"};
const p=(n:number,minutes:number,marks:number,weight:string,summary:string,code?:string):OverviewAssessment=>({id:"paper-"+n,label:"Paper "+n,minutes,marks,weight,summary,...(code?{code}:{})});
const t=(number:string|number,title:string,...papers:number[]):OverviewTopic=>({number:String(number),title,assessedIn:papers.map(n=>"paper-"+n)});
function v(level:Level,subject:string,code:string,summary:string,assessments:OverviewAssessment[],topics:OverviewTopic[],requirements:CourseOverviewVariant["requirements"],extra:[string,string][]=[]):CourseOverviewVariant[]{
  const name=({ ...scienceKeys,mathematics:"Mathematics","further-mathematics":"Further Mathematics"} as Record<string,string>)[subject];
  const section=subject==="further-mathematics"?"mathematics":subject;
  const path="https://www.aqa.org.uk/subjects/"+section+"/"+level+"/"+section+"-"+code+"/specification/";
  return [{id:"aqa-"+code,name:"AQA "+(level==="as-level"?"AS ":"A Level ")+name,code,summary,assessments,topics,requirements,sources:[
    {label:"AQA specification at a glance",href:path+"specification-at-a-glance"},{label:"AQA detailed subject content",href:path+"subject-content"},...extra.map(([label,suffix])=>({label,href:path+suffix})),
  ]}];
}
const practicalExtra:[string,string][]=[["AQA practical assessment and requirements","practical-assessment"]];
const practical=(as=false)=>[{label:as?"Required practical work":"Practical endorsement",text:as?"AQA expects students to complete at least six required practical activities. Practical skills account for at least 15% of the AS marks, assessed in the written papers; AS does not have a separately reported practical endorsement.":"Complete at least 12 required practical activities. Teachers assess practical competence against the Common Practical Assessment Criteria, and report this result separately from the A Level grade. In addition, written questions assessing practical skills count for at least 15% of the A Level marks."}];
const bio=["Biological molecules","Cells","Organisms exchange substances with their environment","Genetic information, variation and relationships between organisms","Energy transfers in and between organisms","Organisms respond to changes in their internal and external environments","Genetics, populations, evolution and ecosystems","The control of gene expression"];
const chem=[
["Atomic structure","Amount of substance","Bonding","Energetics","Kinetics","Equilibria, Le Chatelier’s principle and Kc","Oxidation, reduction and redox equations","Thermodynamics","Rate equations","Equilibrium constant Kp for homogeneous systems","Electrode potentials and electrochemical cells","Acids and bases"],
["Periodicity","Group 2: alkaline earth metals","Group 17: halogens","Period 3 elements and their oxides","Transition metals","Reactions of ions in aqueous solution"],
["Introduction to organic chemistry","Alkanes","Halogenoalkanes","Alkenes","Alcohols","Organic analysis","Optical isomerism","Aldehydes and ketones","Carboxylic acids and derivatives","Aromatic chemistry","Amines","Polymers","Amino acids, proteins and DNA","Organic synthesis","NMR spectroscopy","Chromatography"],
];
function chemTopics(as=false):OverviewTopic[]{
  const one=as?[1,2,3,4,6,7]:[1,2,3,4,6,7,8,10,11,12];
  const two=as?[2,3,4,5,6]:[2,3,4,5,6,9];
  return chem.flatMap((group,j)=>group.slice(0,as?[7,3,6][j]:group.length).map((title,k)=>{
    const a=k+1;return t("3."+(j+1)+"."+a,title,...(j===0?[...(one.includes(a)?[1]:[]),...(two.includes(a)?[2]:[])]:[j]),...(as?[]:[3]));
  }));
}
const phys=["Measurements and their errors","Particles and radiation","Waves","Mechanics and materials","Electricity"];
export const aqaSixthFormOverviews:Record<string,CourseOverviewVariant[]> = {
"a-level/biology/aqa": v("a-level","biology","7402","Three written exams, including a synoptic third paper with an essay, plus a separately reported practical endorsement.",[
  p(1,120,91,"35%","Topics 1–4 and relevant practical skills: 76 marks of short and long answers and 15 marks of extended responses.","7402/1"),
  p(2,120,91,"35%","Topics 5–8 and relevant practical skills: 76 marks of short and long answers and a 15-mark comprehension question.","7402/2"),
  p(3,120,78,"30%","Topics 1–8: 38 marks of structured questions, 15 marks of experimental data analysis and one 25-mark essay chosen from two titles.","7402/3"),
],bio.map((title,i)=>t(i+1,title,i<4?1:2,3)),practical(),practicalExtra),
"a-level/chemistry/aqa":v("a-level","chemistry","7405","Three written papers test physical, inorganic and organic chemistry, with practical and data skills throughout.",[
  p(1,120,105,"35%","Inorganic chemistry, selected physical chemistry topics and relevant practical skills.","7405/1"),
  p(2,120,105,"35%","Organic chemistry, selected physical chemistry topics and relevant practical skills.","7405/2"),
  p(3,120,90,"30%","Any content: 40 marks on practical techniques and data analysis, 20 marks across the specification and 30 marks of multiple choice.","7405/3"),
],chemTopics(),practical(),practicalExtra),
"a-level/physics/aqa":v("a-level","physics","7408","Three written papers. Paper 3 combines compulsory practical and data analysis with one optional topic.",[
  p(1,120,85,"34%","Core sections 1–5 and periodic motion from section 6.1. Includes 25 marks of multiple choice.","7408/1"),
  p(2,120,85,"34%","Thermal physics, fields and nuclear physics. Assumes earlier core knowledge from sections 1–6.1. Includes 25 marks of multiple choice.","7408/2"),
  p(3,120,80,"32%","45 marks for compulsory practical skills and data analysis, plus 35 marks on your centre’s chosen option."),
],[...phys.map((title,i)=>t(i+1,title,1)),t("6.1","Periodic motion",1),t("6.2","Thermal physics",2),t(7,"Fields and their consequences",2),t(8,"Nuclear physics",2),t("3A","Practical skills and data analysis",3)],practical(),practicalExtra),
"as-level/biology/aqa":v("as-level","biology","7401","Two papers each cover all four AS topics, including relevant practical skills.",[
  p(1,90,75,"50%","65 marks of short answers and a 10-mark comprehension question.","7401/1"),
  p(2,90,75,"50%","65 marks of short answers and 10 marks of extended responses.","7401/2"),
],bio.slice(0,4).map((title,i)=>t(i+1,title,1,2)),practical(true),practicalExtra),
"as-level/chemistry/aqa":v("as-level","chemistry","7404","Two written exams, each combining physical chemistry with another branch and testing practical skills.",[
  p(1,90,80,"50%","Inorganic and selected physical chemistry. 65 marks of short and long answers and 15 marks of multiple choice.","7404/1"),
  p(2,90,80,"50%","Organic and selected physical chemistry. 65 marks of short and long answers and 15 marks of multiple choice.","7404/2"),
],chemTopics(true),practical(true),practicalExtra),
"as-level/physics/aqa":v("as-level","physics","7407","Both exams can assess all five core AS topics.",[
  p(1,90,70,"50%","Short and long answer questions arranged by topic.","7407/1"),
  p(2,90,70,"50%","20 marks of practical skills and data analysis, 20 marks across the AS content and 30 marks of multiple choice.","7407/2"),
],phys.map((title,i)=>t(i+1,title,1,2)),practical(true),practicalExtra),
};
aqaSixthFormOverviews["a-level/physics/aqa"][0].options=[{
  label:"Paper 3B options",intro:"Your centre enters you for one of these five options. All students also take the compulsory practical and data analysis section.",
  choices:[["9","Astrophysics"],["10","Medical physics"],["11","Engineering physics"],["12","Turning points in physics"],["13","Electronics"]].map(([code,title])=>({code,title})),
}];

const pure=[
  ["A","Proof"],["B","Algebra and functions"],["C","Coordinate geometry"],["D","Sequences and series"],["E","Trigonometry"],
  ["F","Exponentials and logarithms"],["G","Differentiation"],["H","Integration"],["I","Numerical methods"],
];
const stats=[["K","Statistical sampling"],["L","Data presentation and interpretation"],["M","Probability"],["N","Statistical distributions"],["O","Statistical hypothesis testing"]];
const mechanics=[["P","Quantities and units in mechanics"],["Q","Kinematics"],["R","Forces and Newton’s laws"],["S","Moments"]];
const fmCore=[["A","Proof"],["B","Complex numbers"],["C","Matrices"],["D","Further algebra and functions"],["E","Further calculus"],["F","Further vectors"],["G","Polar coordinates"],["H","Hyperbolic functions"],["I","Differential equations"],["J","Numerical methods"]];
const mathsReq=[
  {label:"Large data set",text:"Study AQA’s prescribed large data set in advance. You may be assessed on its context or a subset of the data even though the full data set is not taken into the exam."},
  {label:"Skills used across the course",text:"Mathematical argument and proof, problem solving and modelling run through the specification."},
];
const lds={label:"AQA large data set guidance",href:"https://www.aqa.org.uk/resources/mathematics/as-and-a-level/assess/large-data-set"};
aqaSixthFormOverviews["a-level/mathematics/aqa"]=v("a-level","mathematics","7357","Three equally weighted exams. Core pure mathematics is assessed across all three; mechanics and statistics are on different papers.",[
  p(1,120,100,"33⅓%","Core pure mathematics: sections A–I.","7357/1"),
  p(2,120,100,"33⅓%","Core pure mathematics plus vectors and mechanics: sections J and P–S.","7357/2"),
  p(3,120,100,"33⅓%","Core pure mathematics plus statistics: sections K–O.","7357/3"),
],[...pure.map(([n,title])=>t(n,title,1,2,3)),t("J","Vectors",2),...stats.map(([n,title])=>t(n,title,3)),...mechanics.map(([n,title])=>t(n,title,2))],mathsReq);
aqaSixthFormOverviews["as-level/mathematics/aqa"]=v("as-level","mathematics","7356","Two equally weighted exams. Core pure mathematics is on both, with vectors and mechanics on Paper 1 and statistics on Paper 2.",[
  p(1,90,80,"50%","Core pure sections A–H, plus vectors and mechanics: sections J and P–R.","7356/1"),
  p(2,90,80,"50%","Core pure sections A–H plus statistics: sections K–O.","7356/2"),
],[...pure.slice(0,8).map(([n,title])=>t(n,title,1,2)),t("J","Vectors",1),...stats.map(([n,title])=>t(n,title,2)),...mechanics.slice(0,3).map(([n,title])=>t(n,title,1))],mathsReq);
for(const level of ["a-level","as-level"]) aqaSixthFormOverviews[level+"/mathematics/aqa"][0].sources.push(lds);
const fmReq=[
  {label:"Applied combination",text:"Take exactly two of Mechanics, Statistics and Discrete Mathematics. Your centre selects and enters the combination; you do not sit all three."},
];
const fmOptions=[{label:"Applied combinations",intro:"Your centre selects one pair of booklets for the applied paper.",choices:[
  {code:"D + S",title:"Discrete Mathematics and Statistics"},
  {code:"S + M",title:"Statistics and Mechanics"},
  {code:"M + D",title:"Mechanics and Discrete Mathematics"},
]}];
aqaSixthFormOverviews["a-level/further-mathematics/aqa"]=v("a-level","further-mathematics","7367","Two core pure maths exams and one equally weighted applied exam containing two chosen application booklets.",[
  p(1,120,100,"33⅓%","Core pure content: any of sections A–J.","7367/1"),
  p(2,120,100,"33⅓%","Core pure content: any of sections A–J.","7367/2"),
  p(3,120,100,"33⅓%","Two booklets, each covering one chosen application: Mechanics, Statistics or Discrete Mathematics."),
],fmCore.map(([n,title])=>t(n,title,1,2)),fmReq);
aqaSixthFormOverviews["as-level/further-mathematics/aqa"]=v("as-level","further-mathematics","7366","One core pure maths exam and one equally weighted applied exam containing two chosen application booklets.",[
  p(1,90,80,"50%","Core pure content: any of sections A–H.","7366/1"),
  p(2,90,80,"50%","Two booklets, each covering one chosen application: Mechanics, Statistics or Discrete Mathematics."),
],fmCore.slice(0,8).map(([n,title])=>t(n,title,1)),fmReq);
for(const level of ["a-level","as-level"]) aqaSixthFormOverviews[level+"/further-mathematics/aqa"][0].options=fmOptions;
