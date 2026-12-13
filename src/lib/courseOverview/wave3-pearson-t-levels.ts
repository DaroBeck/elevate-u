import type {CourseOverviewVariant} from "./model";
const base="https://qualifications.pearson.com/en/qualifications/t-levels/";
type DigitalConfig={slug:string;code:string;pdf:string;corePage:number;options:{key:string;title:string;minutes:number;marks:number;page:number}[];intro:string;legacy?:boolean;variableProject?:boolean};
const digitalConfigs:DigitalConfig[]=[
 {slug:"digital-software-development",code:"610/5801/4",pdf:"https://qualifications.pearson.com/content/dam/pdf/TLevels/digital-software-development/2025/specification-and-sample-assessment-materials/digital-dsd-specification.pdf",corePage:61,intro:"Software development",options:[{key:"software",title:"Digital Software Development",minutes:3030,marks:144,page:89}]},
 {slug:"digital-data-analytics",code:"610/5800/2",pdf:"https://qualifications.pearson.com/content/dam/pdf/TLevels/digital-data-analytics/2025/specification-and-sample-assessment-materials/digital-dda-specification.pdf",corePage:59,intro:"Data analytics",options:[{key:"analytics",title:"Data Analytics Technician",minutes:2850,marks:134,page:100}]},
 {slug:"digital-support-and-security",code:"610/5799/X",pdf:"https://qualifications.pearson.com/content/dam/pdf/TLevels/digital-support-and-security/2025/specification-and-sample-assessment-materials/digital-dss-specification.pdf",corePage:73,intro:"Digital support",variableProject:true,options:[
   {key:"infrastructure",title:"Digital Infrastructure",minutes:2250,marks:99,page:230},
   {key:"cabling",title:"Network Cabling",minutes:2250,marks:111,page:232},
   {key:"support",title:"Digital Support",minutes:2250,marks:99,page:233},
   {key:"cyber",title:"Cyber Security",minutes:2250,marks:99,page:234},
 ]},
 {slug:"digital-production-design-and-development",code:"603/5832/4",pdf:"https://qualifications.pearson.com/content/dam/pdf/TLevels/digital/2020/specification-and-sample-assessments/t-level-tq-in-digital-production-design-and-development-spec-2024.pdf",corePage:51,intro:"Digital production",legacy:true,options:[{key:"digital-production",title:"Digital Production, Design and Development",minutes:4020,marks:145,page:81}]},
];
function digital(c:DigitalConfig,o:DigitalConfig["options"][number]):CourseOverviewVariant{
 const programming=c.legacy||c.intro==="Software development";
 const p1=programming?["Problem solving","Introduction to programming","Emerging digital issues","Legislation and regulation"]:
  ["Problem solving","Introduction to "+c.intro.toLowerCase(),"Data"];
 const p2=programming?["Business context","Data","Digital environments","Security"]:
  ["Legislation and regulation","Business context","Emerging issues","Digital environments","Security"];
 const examsWeight=c.legacy?"33⅓% of Core":"30% of Core";
 return {
  id:"pearson-"+o.key,name:(c.legacy?"2024 legacy cohort · ":"")+o.title,code:c.code,
  summary:c.legacy?"Use this version only for the September 2024 legacy cohort. The newer Digital Software Development specification has different timings, marks and weights.":"Generation 2 qualification from September 2025, using Pearson’s August 2026 specification v1.1.",
  assessments:[
   {id:"paper-1",label:"Core Paper 1",minutes:c.legacy?150:135,marks:c.legacy?100:90,weight:examsWeight,summary:p1.join(", ")+"."},
   {id:"paper-2",label:"Core Paper 2",minutes:c.legacy?150:135,marks:c.legacy?100:90,weight:examsWeight,summary:p2.join(", ")+"."},
   {id:"esp",label:"Employer-set project",minutes:870,marks:c.variableProject?undefined:100,weight:c.legacy?"33⅓% of Core":"40% of Core",summary:"Pearson sets and marks an applied project under controlled conditions."+(c.variableProject?" The specification gives a raw mark range of 89–100.":"")},
   {id:"os",label:"Occupational specialism project",minutes:o.minutes,marks:o.marks,weight:"100% of specialism",summary:"A separate externally assessed project with several tasks and an electronic portfolio of evidence."},
  ],
  topics:[
   ...p1.map(title=>({title,assessedIn:["paper-1"]})),...p2.map(title=>({title,assessedIn:["paper-2"]})),
   {title:"Applied Core knowledge and skills",assessedIn:["esp"]},{title:o.title,assessedIn:["os"]},
  ],
  ...(c.options.length>1?{options:[{label:"Occupational specialisms",intro:"Your centre registers you for one pathway.",choices:c.options.map(v=>({code:v.title,title:v.marks+" marks, 37 hours 30 minutes"}))}]}:{}),
  requirements:[
   {label:"Component grades and placement",text:"Core and occupational specialism are graded separately and used to determine the overall T Level grade. You also need to complete an industry placement."},
   ...(!c.legacy?[{label:"Qualification weighting",text:"Core and occupational specialism each account for half the technical qualification. Paper 1 and Paper 2 each contribute 15% overall and the employer-set project contributes 20% overall."}]:[]),
  ],
  sources:[
   {label:"Pearson official qualification and materials",href:base+c.slug+".html"},
   {label:"Pearson specification · Core papers",href:c.pdf+"#page="+c.corePage},
   {label:"Pearson specification · occupational specialism assessment",href:c.pdf+"#page="+o.page},
  ],
 };
}

const healthPDF="https://qualifications.pearson.com/content/dam/pdf/TLevels/health/2026/specification-and-sample-assessment-materials/t-level-health-spec.pdf";
const pathways=[
 {id:"adults",name:"Supporting the Adult Nursing Team",minutes:280,marks:108,page:21},
 {id:"midwifery",name:"Supporting the Midwifery Team",minutes:250,marks:105,page:23},
 {id:"mental-health",name:"Supporting the Mental Health Team",minutes:250,marks:96,page:25},
 {id:"children",name:"Supporting the Care of Children and Young People",minutes:250,marks:102,page:27},
 {id:"therapy",name:"Supporting the Therapy Teams",minutes:250,marks:108,page:29},
];
function health(p:typeof pathways[number]):CourseOverviewVariant{
 return {
  id:"pearson-health-"+p.id,name:"From September 2026 · "+p.name,code:"610/7438/X",
  summary:"Pearson’s Generation 2 Health qualification uses two Core exams, an employer-set project, a shared Supporting Healthcare occupational assessment and one pathway project. The assessment structure here is for July 2026 specification v1.2.",
  assessments:[
   {id:"paper-1",label:"Core Paper 1 · Working in the health sector",minutes:150,marks:90,weight:"36% of Core",summary:"Three compulsory sections on the healthcare sector, safe practice, information, person-centred care, health and safeguarding."},
   {id:"paper-2",label:"Core Paper 2 · Science concepts in health",minutes:120,marks:70,weight:"24% of Core",summary:"Two compulsory sections on core and further science concepts in health."},
   {id:"esp",label:"Employer-set project",minutes:585,marks:126,weight:"40% of Core",summary:"Four supervised tasks producing an electronic portfolio of evidence."},
   {id:"os-core",label:"Occupational specialism · Supporting Healthcare",minutes:230,marks:138,weight:"65% of specialism",summary:"All students complete three tasks assessing shared healthcare competence."},
   {id:"os-pathway",label:"Occupational specialism · "+p.name,minutes:p.minutes,marks:p.marks,weight:"35% of specialism",summary:"Complete the three tasks for your chosen pathway under supervision."},
  ],
  topics:[
   {title:"Healthcare, safe practice and person-centred support",assessedIn:["paper-1"]},
   {title:"Core and further healthcare science",assessedIn:["paper-2"]},
   {title:"Applying core knowledge and skills in a healthcare context",assessedIn:["esp"]},
   {title:"Supporting Healthcare",assessedIn:["os-core"]},
   {title:p.name,assessedIn:["os-pathway"]},
  ],
  options:[{label:"One occupational specialism pathway",intro:"Supporting Healthcare is compulsory for all five pathways.",choices:pathways.map((v,i)=>({code:"Pathway "+(i+1),title:v.name}))}],
  requirements:[{label:"Two component grades",text:"Core and occupational specialism each account for half of the technical qualification. The overall T Level also requires an industry placement. The component grades are combined under the published T Level rules, not by directly adding the raw marks."}],
  sources:[
   {label:"Pearson official Health qualification, teaching from 2026",href:base+"health.html"},
   {label:"Pearson Health v1.2 · qualification structure and weights",href:healthPDF+"#page=11"},
   {label:"Pearson Health v1.2 · Core exams and project",href:healthPDF+"#page=12"},
   {label:"Pearson Health v1.2 · selected pathway assessment",href:healthPDF+"#page="+p.page},
  ],
 };
}
export const pearsonTLevelOverviews:Record<string,CourseOverviewVariant[]>={
 ...Object.fromEntries(digitalConfigs.map(c=>["level-3/t-level-"+c.slug+(c.legacy?"-legacy-cohort":"")+"/edexcel",c.options.map(o=>digital(c,o))])),
 "level-3/t-level-health/edexcel":pathways.map(health),
};
