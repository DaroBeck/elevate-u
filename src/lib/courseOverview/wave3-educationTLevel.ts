import type { CourseOverviewVariant, OverviewAssessment } from "./model";
const ncfe="https://www.ncfe.org.uk/media/ddyd0f2j/610-5748-4-qualification-specification-v2-0.pdf";
function education(early:boolean):CourseOverviewVariant{
 const name=early?"Early Years Educator":"Assisting Teaching";
 const selected:OverviewAssessment[]=early?[
   {id:"competency",label:"Assignment 1 part 1 · Competency observations",weight:"Pass requirement",summary:"10–12 hours across the industry placement. You must demonstrate all specified Early Years Educator competency criteria to pass the specialism."},
   {id:"observation",label:"Assignment 1 part 2 · Structured observation",marks:72,weight:"50% of specialism",summary:"3–6 hours, including a professional discussion where appropriate."},
   {id:"planning",label:"Assignment 2 · Plan activities around individual needs",minutes:240,marks:84,weight:"25% of specialism",summary:"Plan suitable educational activities for an individual context."},
   {id:"evaluation",label:"Assignment 3 · Observation, reflection and scenarios",minutes:240,marks:58,weight:"25% of specialism",summary:"Observe and reflect on children in a setting, then respond to scenario-based questions."},
 ]:[
   {id:"observation",label:"Assignment 1 · Structured placement observation",marks:87,weight:"50% of specialism",summary:"3–6 hours observing your skills on industry placement."},
   {id:"planning",label:"Assignment 2 · Planning activity",minutes:150,marks:32,weight:"25% of specialism",summary:"Plan and review an educational activity."},
   {id:"evaluation",label:"Assignment 3 · Case studies",minutes:240,marks:60,weight:"25% of specialism",summary:"Analyse and evaluate education case studies."},
 ];
 return {
  id:early?"ncfe-61057484-eye":"ncfe-61057484-at",name:"Generation 2 · "+name,code:"610/5748/4",
  summary:"The T Level combines a separately graded Core and one occupational specialism. The Generation 2 specifications apply to students starting from September 2025. This overview follows NCFE’s v2.0 specification dated 30 April 2026.",
  assessments:[
   {id:"core-exam",label:"Core examination",minutes:150,marks:140,weight:"60% of Core",summary:"One exam, with written communication included in the total. This is not the two-paper assessment used on the discontinued registration route."},
   {id:"employer-project",label:"Employer-set project",minutes:945,marks:90,weight:"40% of Core",summary:"Apply Core knowledge and skills to a specified education and early years scenario."},
   ...selected,
  ],
  topics:[
   {title:"Supporting education, safeguarding, health and safety, development, and partnership working",assessedIn:["core-exam"]},
   {title:"The wider education sector and professional practice",assessedIn:["employer-project"]},
   {title:name+": applied professional competence",assessedIn:selected.map(a=>a.id)},
  ],
  requirements:[
   {label:"Placement",text:"The "+name+" pathway requires a minimum of "+(early?"750":"315")+" hours of industry placement."},
   {label:"Two independent component grades",text:"NCFE grades the Core A*–E and the specialism Distinction/Merit/Pass. The overall programme grade is derived from both using the published matrix, not by adding all raw marks. The component sizes in that matrix are Core 40%, specialism 60%."},
  ],
  sources:[
   {label:"NCFE Generation 2 qualification and assessment resources",href:"https://www.ncfe.org.uk/qualification-search/qualification-detail/t-level-technical-qualification-in-education-and-early-years-level-3-delivered-b-1821"},
   {label:"NCFE v2.0 · Core examination and project",href:ncfe+"#page=19"},
   {label:"NCFE v2.0 · occupational specialism",href:ncfe+"#page="+(early?24:28)},
   {label:"NCFE v2.0 · final grade matrix",href:ncfe+"#page=36"},
  ],
 };
}
export const tLevelEducationOverviews:Record<string,CourseOverviewVariant[]>={"level-3/t-level-education-and-early-years/ncfe":[education(true),education(false)]};
