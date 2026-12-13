import type {CourseOverviewVariant,OverviewAssessment} from "./model";

const currentPage="https://www.wjec.co.uk/qualifications/level-3-alternative-academic-qualification-in-food-science-and-nutrition/";
const legacyPage="https://www.wjec.co.uk/ed/qualifications/food-science-and-nutrition-level-3/";
const spec={
  cert:"https://www.wjec.co.uk/media/rjyddppv/wjec-aaq-food-science-and-nutrition-specification-e.pdf",
  ext:"https://www.wjec.co.uk/media/q4vj4eah/wjec-aaq-food-science-and-nutrition-specification-extended-cert.pdf",
  oldCert:"https://www.wjec.co.uk/media/gf2pi3mi/level-3-certificate-in-food-science-and-nutrition.pdf",
  oldDip:"https://www.wjec.co.uk/media/onufur2v/wjec-applied-dip-in-food-science-nutrition-spec-from-2015-e-13-07-21-2.pdf",
};
const currentUnits=[
  {id:"unit-1",label:"Nutritional needs across the life stages",code:"4523UA/UB (English) · 4523NA/NB (Welsh)",minutes:90,marks:80,summary:"Written exam: objective, short and extended answers, including applied situations."},
  {id:"unit-2",label:"Developing practical food production skills",code:"4523U2 / 4523N2",minutes:570,marks:100,summary:"Centre-assessed non-exam assessment based on the annual WJEC assignment brief."},
  {id:"unit-3",label:"Principles of food hygiene and food safety in food production",code:"4523UC/UD (English) · 4523NC/ND (Welsh)",minutes:90,marks:80,summary:"Written exam on food hygiene and safety in production, including applied situations."},
  {id:"unit-4",label:"Experimenting to solve food production problems",code:"4523U4 / 4523N4",minutes:720,marks:100,summary:"Optional non-exam assessment: investigate a food production problem using the board’s annual brief."},
  {id:"unit-5",label:"Current issues in food science and nutrition",code:"4523U5 / 4523N5",minutes:720,marks:100,summary:"Optional non-exam assessment based on the board’s annual brief."},
];
const oldUnits=[
  {id:"unit-1-exam",label:"Meeting nutritional needs of specific groups · examination",code:"4563UB / 4563NB",minutes:90,marks:90,summary:"Written exam with an additional 15 minutes of reading time. Includes short and extended answers and a case study."},
  {id:"unit-1-nea",label:"Meeting nutritional needs of specific groups · assignment",code:"4563UA / 4563NA",summary:"Centre-assessed controlled assignment carried out under WJEC’s conditions."},
  {id:"unit-2",label:"Ensuring food is safe to eat",code:"4563U2 / 4563N2",minutes:480,summary:"Externally assessed timed assignment under supervision. The eight hours may span multiple sessions under board controls."},
  {id:"unit-3",label:"Experimenting to solve food production problems",code:"4563U3 / 4563N3",summary:"Optional internally assessed controlled assignment."},
  {id:"unit-4",label:"Current issues in food science and nutrition",code:"4563U4 / 4563N4",summary:"Optional internally assessed controlled assignment."},
];
function makeFood(legacy:boolean,option?:3|4):CourseOverviewVariant{
  const extended=option!==undefined;
  const units=legacy?oldUnits:currentUnits;
  const indices=extended?[0,1,2,option]:[0,1];
  const relevant=indices.map(i=>units[i]);
  const code=legacy?(extended?"4563QD / 4563CD":"4563QC / 4563CC"):(extended?"4523QX / 4523CX":"4523QC / 4523CC");
  const name=legacy?(extended?"Legacy Applied Diploma":"Legacy Applied Certificate"):(extended?"AAQ Extended Certificate":"AAQ Certificate");
  const pdf=legacy?(extended?spec.oldDip:spec.oldCert):(extended?spec.ext:spec.cert);
  const assessments:OverviewAssessment[]=relevant.map(unit=>({...unit,weight:extended?"25%":"50%"}));
  const choices=units.slice(3).map((unit,i)=>({code:"Unit "+(i+(legacy?3:4)),title:unit.label}));
  const topics=legacy?[
    {number:"1",title:"Meeting nutritional needs of specific groups",assessedIn:["unit-1-exam","unit-1-nea"]},
    ...relevant.slice(2).map(unit=>({number:unit.id.slice(-1),title:unit.label,assessedIn:[unit.id]})),
  ]:relevant.map(unit=>({number:unit.id.slice(-1),title:unit.label,assessedIn:[unit.id]}));
  return {
    id:"wjec-"+code.split(" ")[0].toLowerCase()+(extended?"-option-"+(option+(legacy?0:1)):""),
    name:name+(extended?" · "+units[option].label:""),code,
    summary:legacy
      ?"The outgoing Applied qualification has its final award in summer 2027. This route has different unit numbering and assessments from the replacement AAQ."
      :"The new Alternative Academic Qualification is taught from September 2026. First certification is "+(extended?"2028.":"2027."),
    assessments,topics,
    ...(extended?{options:[{label:"One optional unit",intro:legacy?"Take Unit 3 or Unit 4 alongside the two mandatory units. Unit 1 has two assessments.":"Take Unit 4 or Unit 5 alongside the three mandatory units.",choices}]}:{}),
    requirements:[
      {label:"Controlled assessment",text:"Your centre supplies the relevant task and confirms the conditions. "+(legacy?"The Unit 1 written exam has 15 minutes of reading time in addition to 90 minutes of writing.":"The practical assignments use WJEC’s annual briefs.")},
      {label:"Qualification entry",text:"Your centre must enter the applicable cash-in code after the required units are complete."},
    ],
    sources:[
      {label:legacy?"Official outgoing qualification and final award":"Official AAQ qualification and resources",href:legacy?legacyPage:currentPage},
      {label:"WJEC specification · assessment structure",href:pdf+"#page="+(legacy?8:10)},
      ...(legacy&&extended?[{label:"Legacy Diploma UMS and grading rules",href:pdf+"#page=15"}]:[]),
    ],
  };
}

export const vocationalFoodOverviews:Record<string,CourseOverviewVariant[]>={
  "level-3/food-science-and-nutrition/wjec":[makeFood(false),makeFood(false,3),makeFood(false,4),makeFood(true),makeFood(true,3),makeFood(true,4)],
};
