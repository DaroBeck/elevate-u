import type { CourseOverviewVariant, OverviewAssessment, OverviewTopic } from "./model";
const base="https://www.eduqas.co.uk/";
const docs=(page:string,path:string)=>[{label:"Eduqas qualification page",href:base+"qualifications/"+page+"/"},{label:"Eduqas specification PDF",href:base+"media/"+path}];
const a=(id:string,label:string,minutes:number,weight:string,summary:string,marks?:number):OverviewAssessment=>({id,label,minutes,weight,summary,marks});
const ts=(names:string,id:string)=>names.split("|").map(title=>({title,assessedIn:[id]} satisfies OverviewTopic));
const options=(label:string,intro:string,names:string)=>({label,intro,choices:names.split("|").map((title,i)=>({code:String(i+1),title}))});
const field={label:"Fieldwork",text:"Take part in fieldwork in at least two contrasting settings. The school confirms completion. The enquiry and fieldwork skills are assessed in a written exam, not submitted coursework."};
const rsSource=docs("religious-studies-gcse","w42hvhgp/eduqas-gcse-rs-spec-full-from-2016-e-1609.pdf");
const lang:CourseOverviewVariant={
 id:"eng",name:"English Language",code:"C700QS",summary:"Two untiered written components and a separately reported Spoken Language endorsement.",
 assessments:[a("p1","Component 1 · 20th-century reading and creative prose",105,"40%","Read an unseen 20th-century prose extract and complete one creative writing task from four choices.",80),a("p2","Component 2 · Non-fiction reading and transactional writing",120,"60%","Read two unseen non-fiction texts, from the 19th and 21st centuries, and complete both writing tasks.",80)],
 topics:[...ts("Unseen 20th-century prose|Creative prose writing","p1"),...ts("19th- and 21st-century non-fiction|Transactional and persuasive writing","p2")],
 requirements:[{label:"Spoken Language",text:"Give a presentation or speech and respond to questions. The result is separately reported and does not count toward the written-exam grade."}],
 sources:docs("english-language-gcse","10ea1en0/eduqas-gcse-english-language-from-2015-e.pdf"),
};
const lit:CourseOverviewVariant={
 id:"lit",name:"English Literature",code:"C720QS",summary:"Two closed-book written exams. Your school selects texts from the prescribed lists; the replacement poetry anthology is assessed from summer 2027.",
 assessments:[a("p1","Component 1 · Shakespeare and poetry",120,"40%","One extract and one essay on a studied Shakespeare play, then two anthology poetry questions, one involving comparison.",80),a("p2","Component 2 · Prose, drama and unseen poetry",150,"60%","A modern text, a 19th-century novel and unseen poetry. Each section contributes 20% to the qualification.",120)],
 topics:[...ts("Shakespeare|Poetry anthology and comparison","p1"),...ts("Post-1914 prose or drama|19th-century prose|Unseen 20th- and 21st-century poetry","p2")],
 options:[
  options("Shakespeare","Study one for Component 1.","Romeo and Juliet|Macbeth|Othello|Much Ado About Nothing|Twelfth Night|The Merchant of Venice"),
  options("Post-1914 prose and drama","Study one for Component 2.","Lord of the Flies|Anita and Me|Boys Don’t Cry|The Woman in Black|Oranges Are Not the Only Fruit|The Curious Incident of the Dog in the Night-Time (play)|Leave Taking|An Inspector Calls|The History Boys|Blood Brothers"),
  options("19th-century novel","Study one for Component 2.","A Christmas Carol|Silas Marner|Pride and Prejudice|The War of the Worlds|Jane Eyre|The Strange Case of Dr Jekyll and Mr Hyde"),
 ],
 requirements:[{label:"Closed-book and anthology rules",text:"Do not bring copies of the texts or anthology into the examinations. Check your series: the new anthology replaces the previous one from summer 2027."}],
 sources:docs("english-literature-gcse","x2zpzwgt/eduqas-gcse-english-lit-spec.pdf"),
};
const geoA:CourseOverviewVariant={
 id:"geo-a",name:"Geography A",code:"C111QS",summary:"Three written exams. The first two include core themes and a choice of one optional theme each.",
 assessments:[a("p1","Component 1 · Changing physical and human landscapes",90,"35%","Core themes 1 and 2, then choose one from themes 3 and 4.",88),a("p2","Component 2 · Environmental and development issues",90,"35%","Core themes 5 and 6, then choose one from themes 7 and 8.",88),a("p3","Component 3 · Applied fieldwork enquiry",90,"30%","Three parts, with structured data-response questions and extended answers.",76)],
 topics:[...ts("Landscapes and physical processes|Rural–urban links|Tectonic landscapes and hazards (option)|Coastal hazards and management (option)","p1"),...ts("Weather, climate and ecosystems|Development and resources|Social development issues (option)|Environmental challenges (option)","p2"),...ts("Fieldwork methods, data and enquiry","p3")],
 options:[options("Component 1 optional themes","Choose one.","Tectonic landscapes and hazards|Coastal hazards and management"),options("Component 2 optional themes","Choose one.","Social development issues|Environmental challenges")],
 requirements:[field],sources:docs("geography-gcse-a","j0zo4wbh/eduqas-gcse-geography-a-spec-from-2016-e-24-01-20.pdf"),
};
const geoB:CourseOverviewVariant={
 id:"geo-b",name:"Geography B",code:"C112QS",summary:"Three written exams. Study all three themes; there is no optional theme choice.",
 assessments:[a("p1","Component 1 · Investigating geographical issues",105,"40%","Three structured questions, one per theme, each ending in an extended response.",100),a("p2","Component 2 · Problem-solving geography",90,"30%","Use data on an issue, evaluate possible solutions and justify a decision.",76),a("p3","Component 3 · Applied fieldwork enquiry",90,"30%","Three parts covering enquiry and fieldwork methods, data responses and extended writing.",76)],
 topics:[...["Changing places and economies","Changing environments","Environmental challenges"].map(title=>({title,assessedIn:["p1","p2"]})),...ts("Fieldwork and practical enquiry","p3")],
 requirements:[field],sources:docs("geography-gcse-b","g5vgbjw1/eduqas-gcse-geography-b-spec-from-2016-e-301126.pdf"),
};
const rs:CourseOverviewVariant[]=[
 {id:"rs-a",name:"Route A",code:"C120P1–C120P5",summary:"Three written components, with philosophy and ethics, Christianity and one selected world faith.",
  assessments:[a("p1","Component 1 · Philosophy and ethics in the modern world",120,"50%","Answer questions on four compulsory themes.",126),a("p2","Component 2 · Christianity",60,"25%","Christian beliefs, teachings and practices.",66),a("p3","Component 3 · A world faith",60,"25%","Beliefs, teachings and practices of one selected religious tradition.",60)],
  topics:[...ts("Relationships|Life and death|Good and evil|Human rights","p1"),...ts("Christian beliefs, teachings and practices","p2"),...ts("Beliefs, teachings and practices of the selected faith","p3")],
  options:[options("World faith","Study one for Component 3.","Buddhism|Hinduism|Islam|Judaism|Sikhism")],requirements:[{label:"Assessment",text:"All three components are written exams. There is no coursework."}],sources:rsSource,
 },
 {id:"rs-b",name:"Route B",code:"C120PB",summary:"Three written components: two in Catholic theology and one in Judaism.",
  assessments:[a("p1","Component 1 · Foundational Catholic Theology",90,"37.5%","Origins and meaning; good and evil.",96),a("p2","Component 2 · Applied Catholic Theology",90,"37.5%","Life and death; sin and forgiveness.",96),a("p3","Component 3 · Judaism",60,"25%","Jewish beliefs, teachings and practices.",60)],
  topics:[...ts("Origins and meaning|Good and evil","p1"),...ts("Life and death|Sin and forgiveness","p2"),...ts("Jewish beliefs, teachings and practices","p3")],
  requirements:[{label:"Compulsory world faith",text:"Route B requires Judaism. The world faith choice on Route A does not apply. No coursework."}],sources:rsSource,
 },
];
export const eduqasWave3:Record<string,CourseOverviewVariant[]> = {
 "gcse/english-language/eduqas":[lang],
 "gcse/english-literature/eduqas":[lit],
 "gcse/geography/eduqas-a":[geoA],
 "gcse/geography/eduqas-b":[geoB],
 "gcse/religious-studies/eduqas":rs,
};

eduqasWave3["gcse/business/eduqas"]=[{
 id:"business",name:"Business",code:"C510QS",summary:"Two untiered written exams. Both may assess the full course.",
 assessments:[a("p1","Component 1 · Business Dynamics",120,"62.5%","Short and structured questions, including stimulus material.",100),a("p2","Component 2 · Business Considerations",90,"37.5%","Two data-response sets worth 30 marks each.",60)],
 topics:["Business activity","Influences on business","Business operations","Finance","Marketing","Human resources"].map(title=>({title,assessedIn:["p1","p2"]})),
 requirements:[{label:"Assessment",text:"Both written components are compulsory. There is no coursework."}],
 sources:docs("business-gcse","qiobeu0d/eduqas-gcse-business-spec-from-2017.pdf"),
}];
eduqasWave3["gcse/computer-science/eduqas"]=[{
 id:"computing",name:"Computer Science",code:"C500QS",summary:"One written theory exam and one on-screen programming exam.",
 assessments:[a("p1","Component 1 · Understanding Computer Science",105,"50%","Computer systems, data and algorithms, programming concepts, security and wider impacts.",100),a("p2","Component 2 · Computer programming",120,"50%","Work with a supplied prototype and supporting files in Python 3; answer additional questions in a word-processed document.",80)],
 topics:[...ts("Hardware and operating systems|Logic and data representation|Communication and data management|Programming principles and algorithms|Security and authentication|Impacts of digital technology","p1"),...ts("Systems analysis and problem solving|Program design and implementation|Python 3 data types and structures|Testing and evaluation","p2")],
 requirements:[{label:"Pre-release scenario",text:"Your centre receives a scenario before the on-screen exam. You complete the assessment tasks individually on exam day."}],
 sources:docs("computer-science-gcse","tf3bvmxe/eduqas-gcse-computer-science-specification-10-02-2020.pdf"),
}];
