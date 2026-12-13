import type {CourseOverviewVariant} from "./model";

const wjCurrent="https://www.wjec.co.uk/qualifications/level-3-applied-certificateextended-certificate-in-business/";
const wjLegacy="https://www.wjec.co.uk/qualifications/business-level-3-this-qualification-has-been-withdrawn/";
const wjPdfs=[
 "https://www.wjec.co.uk/media/aqqdr2h4/wjec-l3-applied-business-certificate-spec-v3.pdf",
 "https://www.wjec.co.uk/media/cm5fz42e/wjec-l3-applied-business-ext-certificate-spec-v4.pdf",
 "https://www.wjec.co.uk/media/nwagbfye/wjec-applied-cert-business-spec-nov-2020-e.pdf",
 "https://www.wjec.co.uk/media/wfgklw5w/wjec-applied-dip-business-spec-nov-2020-e-v5-21-04-23.pdf",
];
const wjUnits=[
 {id:"unit-1",label:"Business Skills and Functions",code:"4783U1 / 4783N1",minutes:100,marks:80,summary:"External exam on business skills, functional areas and applied scenarios."},
 {id:"unit-2",label:"Business Creation",code:"4783U2 / 4783N2",minutes:600,marks:120,summary:"Controlled assessment using the board’s brief to prepare a business proposal."},
 {id:"unit-3",label:"Business Strategy",code:"4783U3 / 4783N3",minutes:100,marks:80,summary:"External exam applying strategy and decision-making to business scenarios."},
 {id:"unit-4",label:"Business Investigation",code:"4783U4 / 4783N4",minutes:720,marks:120,summary:"Controlled assessment using the board’s brief to carry out a business investigation."},
];
const oldUnits=[
 {id:"unit-1",label:"The Organisation: Survival and Prosperity",code:"4513UB / 4513NB",minutes:120,marks:100,summary:"External examination. All questions are compulsory and use applied business contexts."},
 {id:"unit-2",label:"Active Marketing",code:"4513U2 / 4513N2",summary:"Internally marked controlled assessment based on a WJEC model assignment."},
 {id:"unit-3",label:"Organisational Strategies and Decision Making",code:"4513UD / 4513ND",minutes:120,marks:100,summary:"External examination on strategies and organisational decisions in context."},
 {id:"unit-5",label:"Markets and Customers",code:"4513U5 / 4513N5",summary:"Internally marked controlled assessment based on a WJEC model assignment."},
];
function wjecBusiness(legacy:boolean,extended:boolean):CourseOverviewVariant{
 const code=legacy?(extended?"4513QD / 4513CD":"4513QC / 4513CC"):(extended?"4783QX / 4783CX":"4783QC / 4783CC");
 const name=legacy?(extended?"Legacy Applied Diploma":"Legacy Applied Certificate"):(extended?"Applied Extended Certificate":"Applied Certificate");
 const units=(legacy?oldUnits:wjUnits).slice(0,extended?4:2);
 const weights=legacy?(extended?[25,25,25,25]:[50,50]):extended?[20,30,20,30]:[40,60];
 const index=(legacy?2:0)+(extended?1:0);
 return {
  id:"wjec-"+code.split(" ")[0].toLowerCase(),name,code,
  summary:legacy?"The 4513 specification had its final normal award in summer 2025, with a final resit opportunity in June 2026 subject to demand. It is distinct from the current 4783 awards.":"The 4783 specification started teaching in September 2023. WJEC offers it to centres in Wales and Northern Ireland.",
  assessments:units.map((u,i)=>({...u,weight:weights[i]+"%"})),
  topics:units.map(u=>({number:u.id.slice(-1),title:u.label,assessedIn:[u.id]})),
  requirements:[
   {label:"Entry",text:"All listed units are mandatory for this award. "+(legacy&&extended?"The original Unit 4 has been withdrawn; take Unit 5 instead.":"Use the correct cash-in code for your qualification size.")},
  ],
  sources:[
   {label:legacy?"Official withdrawal notice":"Official WJEC qualification and entry codes",href:legacy?wjLegacy:wjCurrent},
   {label:"Official specification · qualification structure and assessment",href:wjPdfs[index]+"#page="+[6,8,7,7][index]},
   ...(legacy?[{label:"WJEC entry guide · final assessment and resit window",href:"https://www.wjec.co.uk/media/egglngwn/entry-procedures-and-coding-information-november.pdf#page=191"}]:[]),
  ],
 };
}
const aqaPage="https://www.aqa.org.uk/subjects/business/applied-general/business-1830/specification";
const aqaPdf="https://cdn.sanity.io/files/p28bar15/green/3aec623e3479179932eeab26f866d0bc220b6af7.pdf";
const aqaUnits=[
 {id:"unit-1",label:"Financial planning and analysis",minutes:90,marks:60,summary:"Externally set and marked written examination."},
 {id:"unit-2",label:"Business dynamics",summary:"Internally assessed work, with external moderation."},
 {id:"unit-3",label:"Entrepreneurial opportunities",summary:"AQA sets and marks an assignment that draws together learning across the Certificate."},
 {id:"unit-4",label:"Managing and leading people",minutes:90,marks:60,summary:"Externally set and marked written examination."},
 {id:"unit-5",label:"Developing a business proposal",summary:"Internally assessed work that integrates learning from other Extended Certificate units."},
 {id:"unit-6",label:"e-Business implementation",summary:"Optional internally assessed unit, moderated by AQA."},
 {id:"unit-7",label:"Managing an event",summary:"Optional internally assessed unit, moderated by AQA."},
 {id:"unit-8",label:"Marketing communications",summary:"Optional internally assessed unit, moderated by AQA."},
];
function aqaBusiness(option?:5|6|7):CourseOverviewVariant{
 const extended=option!==undefined;
 const units=extended?[...aqaUnits.slice(0,5),aqaUnits[option]]:aqaUnits.slice(0,3);
 return {
  id:extended?"aqa-1832-"+aqaUnits[option].id:"aqa-1831",
  name:extended?"Extended Certificate · "+aqaUnits[option].label:"Certificate",
  code:extended?"1832":"1831",
  summary:"This is the outgoing AQA Applied General Business qualification. The final normal exams were in summer 2026; AQA scheduled resit opportunities in January and June 2027.",
  assessments:units.map(u=>({...u,weight:extended?"16⅔%":"33⅓%"})),
  topics:units.map(u=>({number:u.id.slice(-1),title:u.label,assessedIn:[u.id]})),
  ...(extended?{options:[{label:"Choose one optional unit",intro:"Units 1–5 are mandatory.",choices:aqaUnits.slice(5).map(u=>({code:"Unit "+u.id.slice(-1),title:u.label}))}]}:{}),
  requirements:[{label:"Marks and final grade",text:"Each unit contributes 100 uniform marks. Written exams have a raw mark total of 60; assignments are graded by criteria."}],
  sources:[
   {label:"AQA official specifications at a glance",href:aqaPage},
   {label:"AQA specification v4.6 · award structure",href:aqaPdf+"#page="+(extended?8:6)},
   {label:"AQA notice · final exams and resits",href:"https://www.aqa.org.uk/news/our-plans-for-applied-general-business"},
  ],
 };
}
export const vocationalBusinessOverviews:Record<string,CourseOverviewVariant[]>={
 "level-3/business/wjec":[wjecBusiness(false,false),wjecBusiness(false,true),wjecBusiness(true,false),wjecBusiness(true,true)],
 "level-3/applied-general-business/aqa":[aqaBusiness(),aqaBusiness(5),aqaBusiness(6),aqaBusiness(7)],
};
