import type { CourseOverviewVariant as V, OverviewAssessment as A, OverviewTopic as T } from "./model";
const p=(id:string,label:string,marks:number,weight:string,summary:string,minutes?:number,code?:string):A=>({id,label,marks,weight,summary,...(minutes?{minutes}:{}),...(code?{code}:{})});
const t=(number:string|number,title:string,...assessedIn:string[]):T=>({number:String(number),title,assessedIn});
const pat=(name:string,code:string,path:string,summary:string,assessments:A[],topics:T[],requirements:V["requirements"],more:[string,string][]=[]):V[]=>{
  const base="https://www.aqa.org.uk/subjects/"+path+"/specification/";
  return [{id:"aqa-"+code,name:"AQA "+name,code,summary,assessments,topics,requirements,sources:[
    {label:"AQA specification at a glance",href:base+"specification-at-a-glance"},
    {label:"AQA subject content",href:base+"subject-content"},
    ...more.map(([label,url])=>({label,href:url.startsWith("https:")?url:base+url})),
  ]}];
};
const econAS=["Economic methodology and the economic problem","Price determination in a competitive market","Production, costs and revenue","Competitive and concentrated markets","Markets, market failure and government intervention","Measuring macroeconomic performance","How the macroeconomy works: circular flow and AD/AS","Economic performance","Macroeconomic policy"];
const econA=["The economic problem and economic methodology","Individual economic decision making","Price determination in a competitive market","Production, costs and revenue","Competition, imperfect markets and monopoly","The labour market","Income, wealth, poverty and inequality","Markets, market failure and government intervention","Measuring macroeconomic performance","How the macroeconomy works: circular flow and AD/AS","Economic performance","Financial markets and monetary policy","Fiscal policy and supply-side policies","The international economy"];
const commonPsych=["Social influence","Memory","Attachment"];
const psychA=[...commonPsych,"Clinical psychology and mental health","Approaches in psychology","Biopsychology","Research methods","Issues and debates"];
const psychAS=[...commonPsych,"Approaches in psychology","Clinical psychology and mental health","Research methods"];
const asCS=["Programming","Data structures","Systematic problem solving","Theory of computation","Data representation","Computer systems","Computer organisation and architecture","Consequences of computing","Communication and networking"];
const aCS=["Programming","Data structures","Algorithms","Theory of computation","Data representation","Computer systems","Computer organisation and architecture","Consequences of computing","Communication and networking","Databases","Big data","Functional programming","Systematic problem solving","Computing practical project"];
const psychChanges="https://www.aqa.org.uk/news/as-and-a-level-psychology-updates-first-teach-2025";
const csExtras:[string,string][]=[["AQA assessment and raw/scaled marks","scheme-of-assessment"],["AQA language entry options","general-administration"]];
const csReq={label:"On-screen programming exam",text:"Use the programming language selected by your centre. AQA supplies preliminary material and a skeleton program, and test data where appropriate. Answers go in the supplied electronic answer document."};
const csOpts=(code:string)=>[{label:"Programming-language entry options",intro:"Your centre enters you for one programming language.",choices:[["A","C#"],["B","Java"],["D","Python"],["E","VB.NET"]].map(([letter,title])=>({code:code+letter,title}))}];
export const aqaOtherSixthFormOverviews:Record<string,V[]>={
"a-level/economics/aqa":pat("A Level Economics","7136","economics/a-level/economics-7136","Three compulsory, equally weighted written examinations cover microeconomics, macroeconomics and integrated economic issues.",[
 p("paper-1","Paper 1: Markets and market failure",80,"33⅓%","Microeconomics. Choose one of two data-response contexts and one of three essays (40 marks each).",120,"7136/1"),
 p("paper-2","Paper 2: National and international economy",80,"33⅓%","Macroeconomics. Choose one of two data-response contexts and one of three essays (40 marks each).",120,"7136/2"),
 p("paper-3","Paper 3: Economic principles and issues",80,"33⅓%","All topics. 30 marks of multiple choice and 50 marks of written case-study questions.",120,"7136/3"),
],econA.map((title,i)=>t(i+1,title,i<8?"paper-1":"paper-2","paper-3")),[]),
"as-level/economics/aqa":pat("AS Economics","7135","economics/as-level/economics-7135","Two compulsory written exams. Each has 20 multiple-choice marks and one 50-mark data-response context chosen from two.",[
 p("paper-1","Paper 1: Markets and market failure",70,"50%","Topics 1–5 on markets and government intervention.",90,"7135/1"),
 p("paper-2","Paper 2: The national economy in a global context",70,"50%","Topics 6–9 on the macroeconomy and economic policy.",90,"7135/2"),
],econAS.map((title,i)=>t(i+1,title,i<5?"paper-1":"paper-2")),[]),
"a-level/psychology/aqa":pat("A Level Psychology","7182","psychology/a-level/psychology-7182","Three equally weighted examinations. This overview follows the revised specification for exams from summer 2027.",[
 p("paper-1","Paper 1: Introductory topics in psychology",96,"33⅓%","Four 24-mark sections: social influence, memory, attachment, and clinical psychology and mental health.",120,"7182/1"),
 p("paper-2","Paper 2: Psychology in context",96,"33⅓%","Approaches and biopsychology (24 marks each), then research methods (48 marks).",120,"7182/2"),
 p("paper-3","Paper 3: Issues and options in psychology",96,"33⅓%","Compulsory issues and debates and one topic from each of the three option groups; each section is 24 marks.",120,"7182/3"),
],psychA.map((title,i)=>t(i+1,title,i<4?"paper-1":i<7?"paper-2":"paper-3")),[{label:"Revised course for 2027",text:"Earlier papers use the previous specification. Use AQA’s changes summary to check which material still matches your course."}],[["AQA revised Psychology specification and changes",psychChanges]]),
"as-level/psychology/aqa":pat("AS Psychology","7181","psychology/as-level/psychology-7181","Two equally weighted exams, each with three 24-mark sections. This overview follows the revised specification for exams from summer 2026.",[
 p("paper-1","Paper 1: Introductory topics in psychology",72,"50%","Social influence, memory and attachment.",90,"7181/1"),
 p("paper-2","Paper 2: Psychology in context",72,"50%","Approaches, clinical psychology and mental health, and research methods.",90,"7181/2"),
],psychAS.map((title,i)=>t(i+1,title,i<3?"paper-1":"paper-2")),[],[["AQA revised Psychology specification and changes",psychChanges]]),
"a-level/computer-science/aqa":pat("A Level Computer Science","7517","computer-science/a-level/computer-science-7517","An on-screen programming exam, a written theory exam and a practical computing project.",[
 p("paper-1","Paper 1: On-screen programming and theory",100,"40%","Programming, data structures, algorithms, computation theory and systematic problem solving.",150),
 p("paper-2","Paper 2: Written computer science theory",100,"40%","Topics 14–21, from data representation to functional programming.",150,"7517/2"),
 p("nea","Computing practical project",75,"20%","Investigate or solve a practical problem, documenting your systematic approach.",undefined,"7517/C"),
],aCS.map((title,i)=>t(i+10,title,...(i<4?["paper-1"]:i<12?["paper-2"]:i===12?["paper-1","nea"]:["nea"]))),[csReq,{label:"Raw and scaled marks",text:"AQA scales each 100-mark exam to 150 marks for grading. The practical project remains out of 75; the scaled total is 375."}],csExtras),
"as-level/computer-science/aqa":pat("AS Computer Science","7516","computer-science/as-level/computer-science-7516","An on-screen programming exam and a written theory exam carry equal weight. There is no AS coursework project.",[
 p("paper-1","Paper 1: On-screen programming and theory",75,"50%","Topics 1–4: programming, data structures, systematic problem solving and computation theory.",105),
 p("paper-2","Paper 2: Written computer science theory",75,"50%","Topics 5–9, from data representation to communication and networking.",90,"7516/2"),
],asCS.map((title,i)=>t(i+1,title,i<4?"paper-1":"paper-2")),[csReq],csExtras),
"a-level/english-literature/aqa":pat("A Level English Literature A","7712","english/a-level/english-7712","Specification A: two written exams and independent comparative coursework. Includes the optional texts first assessed in 2027.",[
 p("paper-1","Paper 1: Love through the ages",75,"40%","Shakespeare, two unseen poems and a comparison of two set texts. Only Section C is open book.",180,"7712/1"),
 p("paper-2","Paper 2: Texts in shared contexts",75,"40%","Open book: a set-text essay, analysis of an unseen prose extract and a comparative essay. Choose one route below.",150),
 p("nea","Independent critical study: Texts across time",50,"20%","One 2,500-word comparative essay on two texts, with a bibliography. Marked by your teacher and moderated by AQA.",undefined,"7712/C"),
],[t("3.1","Love through the ages","paper-1"),t("3.2","Texts in shared contexts","paper-2"),t("3.3","Independent critical study: Texts across time","nea")],[
 {label:"Text choices and dates",text:"For Paper 1 study Shakespeare, prose and poetry; at least one of the prose/poetry texts must be pre-1900. For Paper 2 study prose, poetry and drama with at least one post-2000 text. For coursework, at least one of the two texts must be pre-1900."},
 {label:"Optional texts from 2027",text:"The Island of Missing Trees is added to Paper 1, Wake to Paper 2A, and Mr Loverman to Paper 2B. AQA did not remove existing texts for this update."},
],[["AQA 2027 set-text changes","https://www.aqa.org.uk/news/new-optional-texts-alevel-english-lit-spec"]]),
};
const o=(label:string,intro:string,rows:[string,string][])=>({label,intro,choices:rows.map(([code,title])=>({code,title}))});
aqaOtherSixthFormOverviews["a-level/psychology/aqa"][0].options=[
 o("Paper 3 · Option 1","Choose one",[["9","Relationships"],["10","Gender"],["11","Cognition and development"]]),
 o("Paper 3 · Option 2","Choose one",[["12","Schizophrenia"],["13","Eating behaviour"],["14","Stress"]]),
 o("Paper 3 · Option 3","Choose one",[["15","Aggression"],["16","Forensic psychology"],["17","Addiction"]]),
];
for(const [level,code] of [["a-level","7517"],["as-level","7516"]]) aqaOtherSixthFormOverviews[level+"/computer-science/aqa"][0].options=csOpts(code);
aqaOtherSixthFormOverviews["a-level/english-literature/aqa"][0].options=[o("Paper 2 · Shared contexts","Your school chooses one of the two routes.",[["2A","First World War and its aftermath"],["2B","Modern times: literature from 1945 to the present"]])];
