import type { CourseOverviewVariant as V, OverviewAssessment as P, OverviewTopic as T } from "./model";
const p=(id:string,label:string,minutes:number|undefined,marks:number,weight:string,summary:string,code?:string):P=>({id,label,minutes,marks,weight,summary,...(code?{code}:{})});
const t=(number:string|number,title:string,...assessedIn:string[]):T=>({number:String(number),title,assessedIn});
const src=(path:string,extras:[string,string][] = [])=>{
 const base="https://www.aqa.org.uk/subjects/"+path+"/specification/";
 return [{label:"AQA specification at a glance",href:base+"specification-at-a-glance"},...extras.map(([label,s])=>({label,href:s.startsWith("http")?s:base+s}))];
};
const op=(label:string,intro:string,rows:[string,string][])=>({label,intro,choices:rows.map(([code,title])=>({code,title}))});
const soc1:[string,string][]=[["3.2.1","Culture and Identity"],["3.2.2","Families and Households"],["3.2.3","Health"],["3.2.4","Work, Poverty and Welfare"]];
const soc2:[string,string][]=[["3.2.5","Beliefs in Society"],["3.2.6","Global Development"],["3.2.7","The Media"],["3.2.8","Stratification and Differentiation"]];
const geoPhysical:[string,string][]=[["3.1.2","Hot desert systems and landscapes"],["3.1.3","Coastal systems and landscapes"],["3.1.4","Glacial systems and landscapes"]];
const geoPeople:[string,string][]=[["3.2.3","Contemporary urban environments"],["3.2.4","Population and the environment"],["3.2.5","Resource security"]];
const bizUnits:[string,string,string[]][]=[
 ["3.1","What is business? Managing marketing and finance",["Business and objectives","Forms of business and stakeholders","Marketing management","Financial management"]],
 ["3.2","Managing people and operations",["People management","Operations management","Managing business culture (A Level only)"]],
 ["3.3","Business and society, the external environment and business strategy",["Business and society","Business and the external environment","Strategy","Change"]],
];
const bizOld=["What is business?","Managers, leadership and decision making","Decision making to improve marketing performance","Decision making to improve operational performance","Decision making to improve financial performance","Decision making to improve human resource performance","Analysing the strategic position of a business","Choosing strategic direction","Strategic methods","Managing strategic change"];
const bizSrc=(as:boolean)=>[{label:"AQA current specification: assessment structure and full content",href:"https://cdn.sanity.io/files/p28bar15/green/48dab3a84bc6cce76b4483b77516ab3a3edf3c77.pdf#page=7"},{label:"AQA qualification information",href:"https://www.aqa.org.uk/subjects/business/"+(as?"as-level/business-7137":"a-level/business-7138")}];
const newBiz=(as:boolean):V=>{
 const code=as?"7137":"7138", total=as?2:3, minutes=as?105:120, marks=as?80:90, w=as?"50%":"33⅓%";
 return {id:"aqa-"+code,name:"AQA "+(as?"AS":"A Level")+" Business · first teaching 2026",code,
 summary:as?"Two equally weighted case-study exams under the revised specification, first assessed in summer 2027.":"Three equally weighted case-study exams under the revised specification, first assessed in summer 2028.",
 assessments:bizUnits.slice(0,total).map(([section,title],i)=>p("paper-"+(i+1),"Paper "+(i+1),minutes,marks,w,(as?"AS content in ":"")+"unit "+section+": "+title+(i===0?".":i===1?", with links to Unit 3.1.":", with links to Units 3.1 and 3.2.")+(as?" Two case studies, each with six compulsory questions (40 marks per study).":" Two case studies, each with five compulsory questions (45 marks per study)."),code+"/"+(i+1))),
 topics:bizUnits.slice(0,total).map(([n,title,subtopics],i)=>({...t(n,title,...Array.from({length:total-i},(_,j)=>"paper-"+(i+j+1))),subtopics:as&&i===1?subtopics.slice(0,2):subtopics})),
 requirements:[{label:"Quantitative skills",text:"Use calculations and interpret quantitative information in business contexts; see the specification’s quantitative skills annex."}],
 sources:bizSrc(as)};
};
export const aqaWave3Sixth:Record<string,V[]>={
"a-level/geography/aqa":[{
 id:"aqa-7037",name:"AQA A Level Geography",code:"7037",summary:"Two written exams and an independently written investigation based on fieldwork.",
 assessments:[
  p("physical","Component 1: Physical geography",150,120,"40%","Water and carbon cycles are compulsory. Choose one landscape option and either Hazards or Ecosystems under stress.","7037/1"),
  p("human","Component 2: Human geography",150,120,"40%","Global systems and global governance and Changing places are compulsory. Choose one further human geography topic.","7037/2"),
  p("fieldwork","Component 3: Geography fieldwork investigation",undefined,60,"20%","An individual 3,000–4,000-word investigation that uses field data. Teacher marked and AQA moderated.","7037/C"),
 ],
 topics:[t("3.1.1","Water and carbon cycles","physical"),t("3.2.1","Global systems and global governance","human"),t("3.2.2","Changing places","human"),t("3.3","Independent fieldwork investigation","fieldwork"),t("3.4","Geographical skills","physical","human","fieldwork")],
 options:[op("Component 1 · Landscapes","Choose one.",geoPhysical),op("Component 1 · Section C","Choose one.",[["3.1.5","Hazards"],["3.1.6","Ecosystems under stress"]]),op("Component 2 · Section C","Choose one.",geoPeople)],
 requirements:[{label:"Fieldwork",text:"Complete four days of fieldwork across physical and human geography. Your individual investigation must use field data and address a question or issue you define that links to the specification."}],
 sources:src("geography/a-level/geography-7037",[["AQA fieldwork requirements","subject-content/geography-fieldwork-investigation"]]),
}],
"as-level/geography/aqa":[{
 id:"aqa-7036",name:"AQA AS Geography",code:"7036",summary:"Two equally weighted written exams. Fieldwork is required and examined in Component 2, not assessed as separate coursework.",
 assessments:[p("physical","Component 1: Physical geography and people and the environment",90,80,"50%","One physical geography option and one people-and-environment option. Each section is worth 40 marks.","7036/1"),p("human","Component 2: Human geography and fieldwork",90,80,"50%","Changing places (40 marks) and fieldwork and geographical skills (40 marks).","7036/2")],
 topics:[t("3.2","Changing places","human"),t("3.4","Geography fieldwork investigation","human"),t("3.5","Geographical skills","human")],
 options:[op("Component 1 · Section A","Choose one.",[["3.1.1","Water and carbon cycles"],["3.1.2","Coastal systems and landscapes"],["3.1.3","Glacial systems and landscapes"]]),op("Component 1 · Section B","Choose one.",[["3.3.1","Hazards"],["3.3.2","Contemporary urban environments"]])],
 requirements:[{label:"Fieldwork",text:"Complete at least two days of fieldwork, covering physical and human geography. Your centre confirms completion to AQA."}],
 sources:src("geography/as-level/geography-7036",[["AQA fieldwork requirements","subject-content/geography-fieldwork-investigation"]]),
}],
"a-level/sociology/aqa":[{
 id:"aqa-7192",name:"AQA A Level Sociology",code:"7192",summary:"Three equally weighted written exams; Paper 2 covers two topics chosen from two option groups.",
 assessments:[
 p("paper-1","Paper 1: Education with theory and methods",120,80,"33⅓%","50 marks on Education, 20 on Methods in Context and 10 on Theory and Methods.","7192/1"),
 p("paper-2","Paper 2: Topics in sociology",120,80,"33⅓%","One topic from each option group, worth 40 marks each.","7192/2"),
 p("paper-3","Paper 3: Crime and deviance with theory and methods",120,80,"33⅓%","50 marks on Crime and Deviance and 30 on Theory and Methods.","7192/3"),
 ],
 topics:[t("3.1.1","Education","paper-1"),t("3.1.2","Methods in Context","paper-1"),t("3.1.3 / 3.3.2","Theory and Methods","paper-1","paper-3"),t("3.3.1","Crime and Deviance","paper-3")],
 options:[op("Paper 2 · Group 1","Choose one.",soc1),op("Paper 2 · Group 2","Choose one.",soc2)],requirements:[],
 sources:src("sociology/a-level/sociology-7192"),
}],
"as-level/sociology/aqa":[{
 id:"aqa-7191",name:"AQA AS Sociology",code:"7191",summary:"Two equally weighted written exams cover education, research methods and one chosen topic.",
 assessments:[
 p("paper-1","Paper 1: Education with methods in context",90,60,"50%","40 marks on Education and 20 marks on Methods in Context.","7191/1"),
 p("paper-2","Paper 2: Research methods and topics in sociology",90,60,"50%","Compulsory Research Methods (20 marks), plus one chosen Sociology topic (40 marks).","7191/2"),
 ],
 topics:[t("3.1.1","Education","paper-1"),t("3.1.2","Methods in Context","paper-1"),t("3.2.1","Research Methods","paper-2")],
 options:[op("Paper 2 · Optional topic","Choose one.",soc1.map(([,title],i)=>["3.2.2."+(i+1),title]))],requirements:[],
 sources:src("sociology/as-level/sociology-7191"),
}],
"a-level/business/aqa":[newBiz(false),{
 id:"aqa-7132",name:"AQA A Level Business · final assessment June 2027",code:"7132",summary:"Outgoing specification for the June 2027 cohort. All ten topics can appear on any of the three equally weighted papers.",
 assessments:[
 p("paper-1","Paper 1: Business 1",120,100,"33⅓%","15 multiple-choice marks, 35 short-answer marks and two essays worth 25 marks each.","7132/1"),
 p("paper-2","Paper 2: Business 2",120,100,"33⅓%","Three compulsory, multi-part data-response questions.","7132/2"),
 p("paper-3","Paper 3: Business 3",120,100,"33⅓%","One compulsory case study followed by approximately six questions.","7132/3"),
 ],
 topics:bizOld.map((title,i)=>t(i+1,title,"paper-1","paper-2","paper-3")),
 requirements:[{label:"Use the specification for your cohort",text:"7132 has its final sitting in June 2027. Students starting the course in September 2026 use the separate 7138 specification."}],
 sources:src("business/a-level/business-7132",[["AQA final assessment and replacement","https://www.aqa.org.uk/subjects/business/a-level/business-7132/key-dates"]]),
}],
"as-level/business/aqa":[newBiz(true)],
};
