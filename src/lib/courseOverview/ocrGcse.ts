import type { CourseOverviewVariant, OverviewAssessment, OverviewTopic } from "./model";
const base="https://www.ocr.org.uk/qualifications/gcse/";
const source=(path:string)=>[{label:"OCR qualification and specification",href:base+path+"/"},{label:"OCR assessment and content overview",href:base+path+"/specification-at-a-glance/"}];
const a=(id:string,label:string,code:string,minutes:number,marks:number,weight:string,summary:string):OverviewAssessment=>({id,label,code,minutes,marks,weight,summary});
const t=(title:string,assessedIn:string[],number?:string,note?:string):OverviewTopic=>({title,assessedIn,number,note});
const sections = {
  B:["Cell-level systems","Scaling up","Organism-level systems","Community-level systems","Genes, inheritance and selection","Global challenges"],
  C:["Particles","Elements, compounds and mixtures","Chemical reactions","Predicting and identifying reactions and products","Monitoring and controlling reactions","Global challenges"],
  P:["Matter","Forces","Electricity","Magnetism and magnetic fields","Waves in matter","Radioactivity","Energy","Global challenges"],
};
const commonPractical={label:"Practical skills",text:"Practical skills are developed during the course and assessed in the written papers. There is no separately graded practical exam or coursework."};
const gateway=(key:keyof typeof sections,subject:string,code:string):CourseOverviewVariant[]=>[false,true].map(h=>{
 const tier=h?"Higher":"Foundation", x=h?3:1, y=x+1, cut=key==="P"?4:3, count=sections[key].length;
 return {id:tier.toLowerCase(),name:tier,code,summary:`Two written exams, both taken at ${tier}. The second paper assumes knowledge from the first paper’s main topics.`,
  assessments:[
   a("p1",`Paper ${x}`,`${code}/0${x}`,105,90,"50%",`${key}1–${key}${cut}, plus practical skills.`),
   a("p2",`Paper ${y}`,`${code}/0${y}`,105,90,"50%",`${key}${cut+1}–${key}${count}, plus practical skills. Earlier content is assumed.`),
  ],
  topics:[...sections[key].map((title,i)=>t(title,[i<cut?"p1":"p2"],key+(i+1),i<cut?"Knowledge can also be assumed on the second paper.":undefined)),t("Practical skills",["p1","p2"],key+(count+1))],
  requirements:[commonPractical,{label:"Tier",text:"Both papers must be taken at the same tier. Your centre enters you for either Foundation or Higher."}],
  sources:source(`gateway-science-suite-${subject}-a-${code.toLowerCase()}-from-2016`),
 };
});
const combined:CourseOverviewVariant[]=[false,true].map(h=>{
 const offset=h?6:0,tier=h?"Higher":"Foundation";
 const names={B:"Biology",C:"Chemistry",P:"Physics"};const physical=["Matter","Forces","Electricity","Waves and radioactivity","Energy","Global challenges"];
 return {id:tier.toLowerCase(),name:tier,code:"J250",summary:`Six exams at ${tier}: two Biology, two Chemistry and two Physics. Each paper is one sixth of the qualification.`,
   assessments:(["B","C","P"] as const).flatMap((k,i)=>[0,1].map(j=>{
    const n=2*i+j+1+offset;
    return a(k+(j+1),`Paper ${n} · ${names[k]}`,`J250/${String(n).padStart(2,"0")}`,70,60,"16⅔%",`${k}${j?4:1}–${k}${j?6:3} and practical skills. ${j?"The first set of topics is assumed.":""}`);
   })),
   topics:[...sections.B.map((x,i)=>t(x,[i<3?"B1":"B2"],"B"+(i+1))),...sections.C.map((x,i)=>t(x,[i<3?"C1":"C2"],"C"+(i+1))),...physical.map((x,i)=>t(x,[i<3?"P1":"P2"],"P"+(i+1))),t("Practical skills",["B1","B2","C1","C2","P1","P2"],"CS7")],
   requirements:[commonPractical,{label:"Tier and award",text:"Take all six papers on one tier. This is a combined award, not three separate GCSEs."}],sources:source("gateway-science-suite-combined-science-a-j250-from-2016"),
 };
});
const math:CourseOverviewVariant[]=[false,true].map(h=>{
 const offset=h?3:0,tier=h?"Higher":"Foundation";
 return {id:tier.toLowerCase(),name:tier,code:"J560",summary:`Three 90-minute written papers at ${tier}. The middle paper is non-calculator.`,
 assessments:[1,2,3].map(n=>a("p"+n,`Paper ${n+offset} · ${n===2?"Non-calculator":"Calculator"}`,`J560/0${n+offset}`,90,100,"33⅓%","Any topic at the tier can appear.")),
 topics:["Number and calculation","Ratio, proportion and rates of change","Algebra and graphs","Geometry and measures","Probability","Statistics"].map(x=>t(x,["p1","p2","p3"])),
 requirements:[{label:"Tier and calculator rules",text:"Take all three papers at one tier. A calculator is not permitted on Paper 2 (Foundation) or Paper 5 (Higher). No coursework."}],sources:source("mathematics-j560-from-2015")};
});
const cs:CourseOverviewVariant={id:"gcse",name:"Computer Science",code:"J277",summary:"Two written exams covering computer systems and computational thinking. Calculators are not allowed.",
 assessments:[a("p1","Component 1 · Computer systems","J277/01",90,80,"50%","Knowledge and understanding across the systems topics."),a("p2","Component 2 · Computational thinking","J277/02",90,80,"50%","Algorithms, programming and written problem solving. Where required, use OCR Exam Reference Language or a high-level programming language.")],
 topics:[...["Systems architecture","Memory and storage","Networks, connections and protocols","Network security","Systems software","Ethics, law, culture and environmental impacts"].map(x=>t(x,["p1"])),...["Algorithms","Programming fundamentals","Robust programs","Boolean logic","Programming languages and IDEs"].map(x=>t(x,["p2"]))],
 requirements:[{label:"Practical programming",text:"Students must have the chance to design, write, test and refine programs. The centre submits a programming skills statement; there is no separate coursework mark."}],sources:source("computer-science-j277-from-2020")};
const english:CourseOverviewVariant={id:"gcse",name:"English Language",code:"J351",summary:"Two written exams and a separately reported Spoken Language endorsement.",
 assessments:[a("p1","Component 1 · Communicating information and ideas","J351/01",120,80,"50%","Compare two unseen non-fiction extracts from different centuries, then write an original non-fiction piece."),a("p2","Component 2 · Exploring effects and impact","J351/02",120,80,"50%","Compare two unseen modern prose extracts, then complete an original creative writing task.")],
 topics:[t("Non-fiction reading and comparison",["p1"]),t("Writing non-fiction for purpose and audience",["p1"]),t("Reading and comparing literary prose",["p2"]),t("Creative writing",["p2"])],
 requirements:[{label:"Spoken Language",text:"Give a presentation and respond to questions or feedback. The endorsement is reported separately, not added to the written examination grade."}],sources:source("english-language-j351-from-2015")};
const lit:CourseOverviewVariant={id:"gcse",name:"English Literature",code:"J352",summary:"Two written exams. Your centre picks one modern text, one 19th-century novel, one poetry cluster and one Shakespeare play.",
 assessments:[a("p1","Component 1 · Modern and literary heritage texts","J352/01",120,80,"50%","One modern prose or drama text and one 19th-century novel."),a("p2","Component 2 · Poetry and Shakespeare","J352/02",120,80,"50%","One themed poetry cluster and one Shakespeare play.")],
 topics:[t("Modern prose or drama",["p1"]),t("19th-century novel",["p1"]),t("Themed anthology poetry",["p2"]),t("Shakespeare",["p2"])],
 options:[
 {label:"Modern prose or drama",intro:"Choose one for Component 1.",choices:["Anita and Me","Never Let Me Go","Animal Farm","An Inspector Calls","Leave Taking","DNA"].map(title=>({code:"01A",title}))},
 {label:"19th-century novel",intro:"Choose one for Component 1.",choices:["Great Expectations","A Christmas Carol","Pride and Prejudice","The War of the Worlds","The Strange Case of Dr Jekyll and Mr Hyde","Jane Eyre"].map(title=>({code:"01B",title}))},
 {label:"Poetry cluster",intro:"Choose one from Towards a World Unknown for Component 2.",choices:["Love and Relationships","Conflict","Youth and Age"].map(title=>({code:"02A",title}))},
 {label:"Shakespeare",intro:"Choose one for Component 2.",choices:["Romeo and Juliet","The Merchant of Venice","Macbeth","Much Ado About Nothing"].map(title=>({code:"02B",title}))},
 ],
 requirements:[{label:"Unseen material",text:"You also connect an extract from a studied text to an unseen text in each exam. There is no separate coursework component."}],sources:source("english-literature-j352-from-2015")};
export const ocrGcseOverviews: Record<string,CourseOverviewVariant[]>={
 "gcse/biology/ocr-a":gateway("B","biology","J247"),
 "gcse/chemistry/ocr-a":gateway("C","chemistry","J248"),
 "gcse/physics/ocr-a":gateway("P","physics","J249"),
 "gcse/combined-science/ocr-a":combined,
 "gcse/mathematics/ocr":math,
 "gcse/computer-science/ocr":[cs],
 "gcse/english-language/ocr":[english],
 "gcse/english-literature/ocr":[lit],
};
