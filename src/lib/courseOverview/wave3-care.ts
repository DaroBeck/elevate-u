import type { CourseOverviewVariant, OverviewAssessment } from "./model";
const wj2="https://www.healthandcarelearning.wales/media/xk3ilewg/l2-hsc-pc-specification-e-010923.pdf";
const wj3="https://www.healthandcarelearning.wales/media/rvub22om/l3-hsc-pc-ext-dip-spec-e-020425.pdf";
const technical="https://www.wjec.co.uk/media/oizbvmiq/wjec_l1-2-vocaward-health-and-social-care_spec-e-11-09-22-1.pdf";
const ocr="https://www.ocr.org.uk/Images/711831-specification-cambridge-nationals-health-and-social-care-j835-assessment-from-2025.pdf";

const walesL2:CourseOverviewVariant={
 id:"wjec-5972",name:"Health and Social Care: Principles and Contexts",code:"5972Q0 / 5972C0",
 summary:"The Wales Level 2 qualification includes one examination and two supervised assignments within its second unit.",
 assessments:[
  {id:"unit-1",label:"Unit 1 · Health and well-being across the life stages",code:"5972UA/UB · 5972NA/NB",minutes:90,marks:80,weight:"40%",summary:"External paper or on-screen examination. All questions are compulsory. Converts to 100 UMS."},
  {id:"unit-2",label:"Unit 2 · Person-centred care and outcome-focused provision",code:"5972U2 / 5972N2",minutes:600,marks:120,weight:"60%",summary:"Two internally assessed assignments. One uses a choice of case study; the other uses your experience of engaging with the sector. Converts to 150 UMS."},
 ],
 topics:[
  {title:"Promoting health and well-being across life stages",assessedIn:["unit-1"]},
  {title:"Person-centred care and delivering positive outcomes",assessedIn:["unit-2"]},
 ],
 requirements:[{label:"Sector engagement",text:"Experience of the sector informs the second Unit 2 assignment. Ask your centre how they organise this."}],
 sources:[{label:"Official qualification and resources",href:"https://www.healthandcarelearning.wales/qualifications/level-2-health-and-social-care-principles-and-contexts/"},{label:"Official 5972 specification · assessments and weights",href:wj2+"#page=9"}],
};
const wjTechnical:CourseOverviewVariant={
 id:"wjec-e309qa",name:"Level 1/2 Vocational Award (Technical Award)",code:"E309QA",
 summary:"This Level 1/2 award is a separate qualification from the Wales Level 2 Principles and Contexts course.",
 assessments:[
  {id:"unit-1",label:"Unit 1 · Health, well-being and development across the lifespan",code:"E309UA / E309UB",minutes:80,marks:80,weight:"40%",summary:"Written examination using applied situations and stimulus material."},
  {id:"unit-2",label:"Unit 2 · Outcome-focused and person-centred practice",code:"E309U2",minutes:960,marks:120,weight:"60%",summary:"Two controlled assignments. One uses a case study, the other a scenario. Both have several tasks."},
 ],
 topics:[
  {title:"Health and development through the life stages",assessedIn:["unit-1","unit-2"]},
  {title:"Person-centred practice, safeguarding and current challenges",assessedIn:["unit-2"]},
 ],
 requirements:[{label:"Terminal assessment",text:"The external assessment must be taken in the certification series. Check the WJEC rules for your centre’s eligibility and qualification entry."}],
 sources:[{label:"WJEC course information",href:"https://www.wjec.co.uk/ed/qualifications/level-12-vocational-award-in-health-and-social-care/"},{label:"E309QA specification v2 · assessment summary",href:technical+"#page=7"}],
};
const hscL3Units=[
 {label:"Principles of care and safe practice",code:"4973U1",minutes:1200,marks:100,ums:100,summary:"Centre-assessed case-study tasks about safe practice and person-centred care."},
 {label:"Growth and development across the lifespan",code:"4973UA / 4973UB",minutes:105,marks:100,ums:200,summary:"External paper or on-screen examination on factors affecting development. All questions are compulsory."},
 {label:"Promoting individuals’ rights across the lifespan",code:"4973U3",minutes:1200,marks:80,ums:100,summary:"Centre-assessed evidence in podcast, presentation or video form on supporting a chosen group’s rights and well-being."},
 {label:"How common conditions affect the body",code:"4973U4",minutes:900,marks:60,ums:100,summary:"Centre-assessed tasks based on supplied stimulus material."},
 {label:"Supporting people at risk to achieve desired outcomes",code:"4973U5",minutes:900,marks:100,ums:200,summary:"Two non-exam tasks based on supplied stimulus material."},
 {label:"Working in health and social care",code:"4973U6",minutes:1080,marks:120,ums:100,summary:"Centre-assessed work informed by sector engagement and a placement."},
 {label:"Anatomy and physiology for health and social care",code:"4973UE / 4973UF",minutes:120,marks:100,ums:200,summary:"External written or on-screen examination. All questions are compulsory."},
 {label:"Supporting adults’ health and well-being in Wales",code:"4973U8",minutes:900,marks:60,ums:100,summary:"Two centre-assessed tasks using supplied material."},
 {label:"Investigating contemporary health and social care issues in Wales",code:"4973U9",minutes:1200,marks:82,ums:100,summary:"A centre-assessed secondary research project into a chosen issue."},
];
function hsc3(name:string, code:string, units:number[], optional?:string):CourseOverviewVariant {
 const total=units.reduce((n,i)=>n+hscL3Units[i-1].ums,0);
 const weight=(ums:number)=>total===1200?(ums===100?"8⅓%":"16⅔%"):total===600?(ums===100?"16⅔%":"33⅓%"):(ums*100/total)+"%";
 const assessments=units.map((i):OverviewAssessment=>{
  const {ums,...unit}=hscL3Units[i-1];
  return {...unit,id:"unit-"+i,label:"Unit "+i+" · "+unit.label,weight:weight(ums),summary:unit.summary+" Maximum "+ums+" uniform marks (UMS)."};
 });
 return {
  id:"wjec-"+code.toLowerCase()+(optional?"-"+units.slice(3).join("-"):""),name:name+(optional?" · "+optional:""),code,
  summary:optional?"The Foundation Diploma takes Units 1–3 and at least 180 additional guided learning hours from the optional units. This view shows one choice of qualifying units."
   :name+" in the Wales Level 3 Principles and Contexts qualification suite. All units in this view are mandatory for the award.",
  assessments,
  topics:units.map(i=>({number:String(i),title:hscL3Units[i-1].label,assessedIn:["unit-"+i]})),
  requirements:[
   {label:"Raw marks and weights",text:"Raw marks are converted to uniform marks (UMS). Each listed percentage is the unit’s share of the "+total+" UMS available for this award."},
   ...(name==="Diploma"||name==="Extended Diploma"?[{label:"Sector engagement",text:"A minimum of 100 hours of sector engagement, including at least 60 hours of work placement, is required."}]:[]),
   ...(optional?[{label:"Foundation Diploma options",text:"Unit 5 carries 180 guided learning hours on its own. Units 4 and 6 each carry 90 and Unit 8 carries 120. Confirm the right pathway with your centre."}]:[]),
  ],
  sources:[{label:"Official Health and Care Learning Wales qualification register",href:"https://www.healthandcarelearning.wales/qualifications/"},{label:"WJEC specification · route structure",href:wj3+"#page=8"},{label:"WJEC specification · duration and raw marks",href:wj3+"#page=10"},{label:"WJEC specification · unit UMS and grading",href:wj3+"#page=81"}],
 };
}
function ocrHsc(creative:boolean):CourseOverviewVariant{
 const id=creative?"r034":"r035";
 const opt=creative?"Creative and therapeutic activities":"Health promotion campaigns";
 return {
  id:"ocr-j835-"+id,name:"Cambridge National · "+opt,code:"J835",
  summary:"The OCR Technical Award has one examination and two moderated assignments. This pathway includes "+opt.toLowerCase()+".",
  assessments:[
   {id:"r032",label:"Principles of care in health and social care settings",code:"R032",minutes:75,marks:70,weight:"40%",summary:"External written exam with six compulsory questions. Maximum 80 uniform marks."},
   {id:"r033",label:"Supporting individuals through life events",code:"R033",marks:60,weight:"30%",summary:"OCR-set assignment with two practical tasks, marked by the centre and moderated by OCR."},
   {id,label:opt,code:id.toUpperCase(),marks:60,weight:"30%",summary:"Optional OCR-set assignment with four practical tasks, marked by the centre and moderated by OCR."},
  ],
  topics:[{title:"Principles of care",assessedIn:["r032"]},{title:"Support during life events",assessedIn:["r033"]},{title:opt,assessedIn:[id]}],
  options:[{label:"Take one optional assignment",intro:"The examination and R033 are both compulsory.",choices:[{code:"R034",title:"Creative and therapeutic activities"},{code:"R035",title:"Health promotion campaigns"}]}],
  requirements:[{label:"Terminal rule",text:"Take R032 in your final assessment series. The two assignments can be submitted in that series or earlier."}],
  sources:[{label:"Official OCR qualification",href:"https://www.ocr.org.uk/qualifications/cambridge-nationals/health-and-social-care-level-1-2-j835/"},{label:"OCR v7 October 2026 · assessment structure",href:ocr+"#page=51"}],
 };
}
export const careOverviews:Record<string,CourseOverviewVariant[]>={
 "level-2/health-and-social-care/wjec":[walesL2],
 "level-2/health-and-social-care-technical-award/wjec":[wjTechnical],
 "level-2/health-and-social-care/ocr":[ocrHsc(true),ocrHsc(false)],
 "level-3/health-and-social-care/wjec":[
   hsc3("Certificate","4973QC",[1,2,3]),
   hsc3("Foundation Diploma","4973QF",[1,2,3,5],"Unit 5"),
   hsc3("Foundation Diploma","4973QF",[1,2,3,4,6],"Units 4 and 6"),
   hsc3("Foundation Diploma","4973QF",[1,2,3,4,8],"Units 4 and 8"),
   hsc3("Foundation Diploma","4973QF",[1,2,3,6,8],"Units 6 and 8"),
   hsc3("Diploma","4983QD",[1,2,3,4,5,6]),
   hsc3("Extended Diploma","4973QE",[1,2,3,4,5,6,7,8,9]),
 ],
};
