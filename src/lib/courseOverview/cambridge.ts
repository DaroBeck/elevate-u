import type { CourseOverviewVariant, OverviewAssessment, OverviewTopic } from "./model";
const B="https://www.cambridgeinternational.org";
const topics={
  biology:"Characteristics and classification of organisms|Organisation|Movement into and out of cells|Biological molecules|Enzymes|Plant nutrition|Human nutrition|Transport in plants|Transport in animals|Diseases and immunity|Gas exchange|Respiration|Excretion|Coordination and response|Drugs|Reproduction|Inheritance|Variation and selection|Organisms and their environment|Human impacts on ecosystems|Biotechnology and genetic modification",
  chemistry:"States of matter|Atoms, elements and compounds|Stoichiometry|Electrochemistry|Chemical energetics|Chemical reactions|Acids, bases and salts|The Periodic Table|Metals|Environmental chemistry|Organic chemistry|Experimental techniques and chemical analysis",
  physics:"Motion, forces and energy|Thermal physics|Waves|Electricity and magnetism|Nuclear physics|Space physics",
  mathematics:"Number|Algebra and graphs|Coordinate geometry|Geometry|Mensuration|Trigonometry|Transformations and vectors|Probability|Statistics",
};
type CambridgeSubject = keyof typeof topics;
function variant(s:CambridgeSubject,code:string,scale:string,asset:string,core:boolean):CourseOverviewVariant {
  const math=s==="mathematics";
  const tier=core?"Core":"Extended", one=core?1:2, two=core?3:4;
  const period=math?"2025–27":"2026–28";
  const grade=scale==="9–1"?(core?"5–1":math?"9–3":"9–1"):(core?"C–G":math?"A*–E":"A*–G");
  const assessments:OverviewAssessment[] = math ? [
    {id:"p1",label:`Paper ${one} · Non-calculator`,minutes:core?90:120,marks:core?80:100,weight:"50%",summary:`${tier} content. Answer all questions without a calculator.`},
    {id:"p2",label:`Paper ${two} · Calculator`,minutes:core?90:120,marks:core?80:100,weight:"50%",summary:`${tier} content. A scientific calculator is required.`},
  ] : [
    {id:"p1",label:`Paper ${one} · Multiple choice`,minutes:45,marks:40,weight:"30%",summary:`40 questions on ${core?"Core content":"Core and Supplement content"}.`},
    {id:"p2",label:`Paper ${two} · Theory`,minutes:75,marks:80,weight:"50%",summary:`Structured and short-answer questions on ${core?"Core content":"Core and Supplement content"}.`},
    {id:"practical",label:"Paper 5 or 6 · Practical assessment",marks:40,weight:"20%",summary:"One only: the hands-on Practical Test (75 minutes) or the written Alternative to Practical (60 minutes)."},
  ];
  const slug=s==="mathematics"?"mathematics":s;
  return {
    id:`${code}-${tier.toLowerCase()}`,name:`${scale} · ${tier}`,code,
    summary:`For exams ${period}: ${tier} entry, grades ${grade}. Take Papers ${one} and ${two}${math?".":", plus one practical assessment."}`,
    assessments,topics:topics[s].split("|").map((title,i)=>({number:String(i+1),title,assessedIn:["p1","p2"]})),
    topicNote:math?"Either paper can draw on the tier’s syllabus. The Extended route includes Core content.":"Topics can be tested across both written papers for the chosen tier. Practical questions can use relevant syllabus contexts.",
    requirements:math?[{label:"Tier and equipment",text:"Your centre chooses one tier. There is no coursework. Calculator and non-calculator rules differ by paper."}]:[{label:"Practical route",text:"Your centre enters you for either Paper 5 or Paper 6, not both. Laboratory work develops the skills tested in either exam; there is no coursework mark."}],
    sources:[{label:"Cambridge qualification page",href:`${B}/programmes-and-qualifications/cambridge-igcse-${slug}${scale==="9–1"?"-9-1":""}-${code}/`},{label:`Official syllabus ${code} (${period})`,href:`${B}/Images/${asset}-syllabus.pdf`}],
  };
}
const specs:Record<CambridgeSubject,[string,string,string][]> = {
 biology:[["0970","9–1","697234-2026-2028"],["0610","A*–G","697203-2026-2028"]],
 chemistry:[["0971","9–1","697236-2026-2028"],["0620","A*–G","697205-2026-2028"]],
 physics:[["0972","9–1","697240-2026-2028"],["0625","A*–G","697209-2026-2028"]],
 mathematics:[["0980","9–1","663105-2025-2027"],["0580","A*–G","662466-2025-2027"]],
};
export const cambridgeOverviews:Record<string,CourseOverviewVariant[]> = Object.fromEntries(Object.entries(specs).map(([s,variants])=>[`igcse/${s}/cambridge`,variants.flatMap(([code,scale,asset])=>[variant(s as CambridgeSubject,code,scale,asset,false),variant(s as CambridgeSubject,code,scale,asset,true)])]));
cambridgeOverviews["igcse/english-first-language/cambridge"] = ([["0990","9–1","718785","635234"],["0500","A*–G","718783","635230"]] as const).flatMap(([code,scale,asset,legacy])=>[false,true].map(coursework=>{
  const writing=coursework?"portfolio":"p2";
  return {id:`${code}-${writing}`,name:`${scale} · ${coursework?"Coursework":"Exam route"}`,code,summary:`For exams 2027–29. Everyone takes Paper 1 (Reading), then ${coursework?"submits the coursework portfolio in place of Paper 2.":"takes Paper 2 (Directed Writing and Composition)."}`,
    assessments:[
      {id:"p1",label:"Paper 1 · Reading",minutes:120,marks:80,weight:"50%",summary:"Four compulsory questions across three reading texts, including structured questions and extended writing."},
      coursework?{id:writing,label:"Component 3 · Portfolio",marks:80,weight:"50%",summary:"Three assignments: a response to a text, descriptive writing and narrative writing. Marked by the centre and moderated by Cambridge."}:{id:writing,label:"Paper 2 · Directed Writing and Composition",minutes:120,marks:80,weight:"50%",summary:"Directed writing using source material, followed by a choice of descriptive or narrative composition."},
    ],
    topics:[
      {title:"Reading",assessedIn:["p1",writing],subtopics:["Explicit and implied meaning","Analysis and evaluation","Selecting evidence for a purpose"],note:coursework?"The first portfolio assignment combines reading and writing.":"Paper 2’s directed writing also draws on reading."},
      {title:"Writing",assessedIn:["p1",writing],subtopics:["Developing and organising ideas","Register and vocabulary","Spelling, punctuation and grammar","Descriptive and narrative composition"]},
    ],
    requirements:[{label:"One writing route",text:"Your centre enters you for Paper 2 or the portfolio, never both."},{label:"Optional speaking and listening",text:"An approximately 10–12 minute speaking and listening test carries a separate endorsement, not marks toward the overall IGCSE grade."},...(coursework?[{label:"Portfolio submissions",text:"Submit three pieces of roughly 500–800 words each plus the first draft of one piece."}]:[])],
    sources:[{label:"Cambridge qualification page",href:`${B}/programmes-and-qualifications/cambridge-igcse-${scale==="9–1"?"9-1-first-language-english":"english-first-language"}-${code}/`},{label:"2027–29 official syllabus",href:`${B}/Images/${asset}-2027-2029-syllabus.pdf`},{label:"Earlier 2024–26 official syllabus",href:`${B}/Images/${legacy}-2024-2026-syllabus.pdf`}],
  };
}));

function oLevelSources(slug:string, code:string,asset:string){
 return [{label:"Cambridge qualification page",href:`${B}/programmes-and-qualifications/cambridge-o-level-${slug}-${code}/`},{label:"Cambridge official syllabus",href:`${B}/Images/${asset}-syllabus.pdf`}];
}
function oPaper(id:string,label:string,minutes:number,marks:number,weight:string,summary:string):OverviewAssessment {
 return {id,label,minutes,marks,weight,summary};
}
function oTopics(names:string):OverviewTopic[] {
 return names.split("|").map((title,i)=>({number:String(i+1),title,assessedIn:["p1","p2"]}));
}
for(const [subject,title,code,asset,topicList] of [
 ["biology","Biology","5090","697330-2026-2028","Cells|Classification|Movement across cell membranes|Biological molecules|Enzymes|Plant nutrition|Transport in flowering plants|Human nutrition|Human gas exchange|Respiration|Transport in humans|Disease and immunity|Excretion|Coordination and control|Coordination and response in plants|Development and continuity of life|Inheritance|Biotechnology and genetic modification|Relationships with other organisms and the environment"],
 ["chemistry","Chemistry","5070","697326-2026-2028",topics.chemistry],
 ["physics","Physics","5054","697324-2026-2028",topics.physics],
]){
 cambridgeOverviews[`o-level/${subject}/cambridge`]=[{
  id:code,name:title,code,summary:"For exams 2026–28. Take two written theory papers and one practical assessment; there are no tiers.",
  assessments:[oPaper("p1","Paper 1 · Multiple choice",60,40,"30%","40 four-option multiple-choice questions."),oPaper("p2","Paper 2 · Theory",105,80,"50%","Short-answer and structured questions."),{id:"practical",label:"Paper 3 or 4 · Practical assessment",marks:40,weight:"20%",summary:"One only: the hands-on Practical Test (90 minutes) or the written Alternative to Practical (60 minutes)."}],
  topics:oTopics(topicList),topicNote:"The two written content papers may draw on all topics. The practical assessment tests experimental skills in subject contexts.",
  requirements:[{label:"One practical route",text:"Your centre enters you for either the practical test or the written alternative, not both. The written alternative still assesses experimental skills."}],
  sources:oLevelSources(subject,code,asset),
 }];
}
cambridgeOverviews["o-level/mathematics-syllabus-d/cambridge"]=[{
 id:"4024",name:"Mathematics (Syllabus D)",code:"4024",summary:"For exams 2025–27. Take both written papers; each counts for half of the final grade.",
 assessments:[oPaper("p1","Paper 1 · Non-calculator",120,100,"50%","Answer all questions without a calculator."),oPaper("p2","Paper 2 · Calculator",120,100,"50%","Answer all questions. Bring a scientific calculator.")],
 topics:oTopics(topics.mathematics),topicNote:"Either paper can draw on the whole syllabus.",requirements:[{label:"Assessment route",text:"Both exams are compulsory. There is no coursework."}],sources:oLevelSources("mathematics-d","4024","662480-2025-2027"),
}];
cambridgeOverviews["o-level/english-language/cambridge"]=[{
 id:"1123",name:"English Language",code:"1123",summary:"For exams 2027–28. Take both written papers, equally weighted.",
 assessments:[oPaper("p1","Paper 1 · Reading",120,50,"50%","Comprehension and use of language, then summary and short response."),oPaper("p2","Paper 2 · Writing",120,50,"50%","Directed writing based on reading material, then a composition.")],
 topics:[{title:"Reading",assessedIn:["p1","p2"],subtopics:["Explicit and implied meaning","Writers’ language choices","Selecting and summarising information"]},{title:"Writing",assessedIn:["p1","p2"],subtopics:["Developing and organising ideas","Writing for audience and purpose","Vocabulary and technical accuracy"]}],
 requirements:[{label:"Assessment route",text:"There is no separate coursework or speaking component."}],sources:oLevelSources("english-language","1123","721416-2027-2028"),
}];
