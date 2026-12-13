import type {CourseOverviewVariant,OverviewAssessment} from "./model";

const medCurrentPage="https://www.wjec.co.uk/qualifications/level-3-alternative-academic-qualification-applied-qualification-in-medical-science-extended-certificate/";
const medLegacyPage="https://www.wjec.co.uk/qualifications/medical-science-level-3/";
const medPdf={
  cert:"https://www.wjec.co.uk/media/adebxkrl/level-3-aaq-in-medical-science-certificate.pdf",
  ext:"https://www.wjec.co.uk/media/lfmb1cgv/level-3-aaq-in-medical-science-extended-certification.pdf",
  legacyCert:"https://www.wjec.co.uk/media/pocixxug/wjec-applied-certificate-in-medical-science-spec-from-2016-e-05-10-22.pdf",
  legacyDip:"https://www.wjec.co.uk/media/kbwp3f2u/wjec-applied-diploma-in-medical-science-spec-from-2016-e-05-10-22.pdf",
};
const medNames=["Human health and disease","Physiological measurement techniques","Medical Science research methods","Medicines and treatment of disease","Clinical laboratory techniques","Medical case study"];
const medDetails=[
  "Written exam. Use the pre-release article in Section A; respond to new stimuli in Section B.",
  "Centre-assessed assignment on physiological measurements, interpreting results and evaluating methods.",
  "Centre-assessed research assignment on planning, recording and interpreting findings.",
  "Centre-assessed assignment examining medicines and treatment in context.",
  "WJEC sets and marks an externally assessed laboratory assignment.",
  "External written exam drawing together knowledge from earlier units in three medical case studies.",
];
const medCodes=[
  "4403UA/4403UB (English) · 4403NA/4403NB (Welsh)",
  "4403U2 / 4403N2","4403U3 / 4403N3","4403U4 / 4403N4","4403U5 / 4403N5",
  "4403UC/4403UD (English) · 4403NC/4403ND (Welsh)",
];
function medical(legacy:boolean,full:boolean):CourseOverviewVariant{
  const size=full?6:3;
  const newLabel=full?"Extended Certificate":"Certificate";
  const oldLabel=full?"Applied Diploma":"Applied Certificate";
  const name=legacy?oldLabel+" (legacy, from 2016)": "AAQ "+newLabel+" (from 2025)";
  const code=legacy?(full?"4463QD":"4463QC"):(full?"4403QX":"4403QC");
  const weights=full?(legacy?[25,12.5,12.5,25,12.5,12.5]:[25,12.5,12.5,20,15,15]):[50,25,25];
  const marks=legacy?[90,80,92,100,80,75]:[90,80,80,80,75,90];
  // Legacy assignment timings are defined in their own assessment packs, not copied from the revised AAQ.
  const minutes=legacy?[120,undefined,undefined,undefined,undefined,90]:[120,390,300,480,420,120];
  const pdf=legacy?(full?medPdf.legacyDip:medPdf.legacyCert):(full?medPdf.ext:medPdf.cert);
  return {
    id:"wjec-"+code.toLowerCase(),name,code,
    summary:legacy
      ?"This legacy route used "+size+" mandatory units. Summer 2026 was its final full award; examination resits in summer 2027 are subject to demand."
      :"The revised qualification is taught from September 2025 and has "+size+" mandatory units. First certification is "+(full?"2027.":"2026."),
    assessments:medNames.slice(0,size).map((label,i)=>({
      id:"unit-"+(i+1),label:"Unit "+(i+1)+" · "+label,code:legacy?"4463U"+(i+1):medCodes[i],
      marks:marks[i],minutes:minutes[i],weight:weights[i]+"%",
      summary:medDetails[i]+(!legacy&&i===2?" A further 10 days are allowed for data collection.":"")+
        (legacy&&i===0?" The exam also draws on Units 2 and 3.":""),
    })),
    topics:medNames.slice(0,size).map((title,i)=>({
      number:String(i+1),title,assessedIn:[
        "unit-"+(i+1),
        ...(legacy&&(i===1||i===2)?["unit-1"]:[]),
        ...(full&&i<5?["unit-6"]:[]),
      ],
    })),
    topicNote:full?"The Unit 6 case-study exam is synoptic: it connects material from Units 1 to 5.":undefined,
    requirements:[
      {label:"Controlled assignments",text:"Your centre supplies the assessment materials and supervises work under the board’s conditions. The Unit 1 exam uses prerelease material."},
      {label:"Entry and award",text:"Complete all "+size+" units for this qualification. "+(legacy?"Check the board’s final-series and resit notice with your centre.":"Certificate and Extended Certificate have different codes and unit weightings.")},
    ],
    sources:[
      {label:legacy?"WJEC legacy award and resit information":"WJEC revised AAQ qualification and materials",href:legacy?medLegacyPage:medCurrentPage},
      {label:"Specification · assessment structure",href:pdf+"#page=7"},
      {label:legacy?"Legacy specification · raw marks and unit weightings":"AAQ specification · qualification code and first certification",href:pdf+"#page="+(legacy?(full?16:13):2)},
    ],
  };
}

const appliedPage="https://www.ocr.org.uk/qualifications/cambridge-advanced-nationals/applied-science-level-3-h051-h151/qualification-at-a-glance/";
const appliedPdf="https://www.ocr.org.uk/Images/697579-specification-cambridge-advanced-national-in-applied-science.pdf";
const appliedUnits=[
  {id:"f180",label:"Fundamentals of science",code:"F180",marks:70,minutes:90,summary:"Written exam covering biology, chemistry, physics and six specified practicals; the practicals section is worth 10 marks.",topics:["Cell structure and microscopy","Bioenergetics and biological molecules","Biodiversity and ecosystems","Core chemistry and physics","Specified practicals"]},
  {id:"f181",label:"Science in society",code:"F181",marks:50,minutes:75,summary:"Written exam. One section relates to pre-release material and one uses unfamiliar contexts.",topics:["Applying scientific ideas to evidence and issues in society"]},
  {id:"f182",label:"Investigating science",code:"F182",marks:28,summary:"Practical assignment: 28 available criteria. OCR sets the task; the centre judges the work and OCR moderates it.",topics:["Planning practical investigations","Collecting, presenting and evaluating evidence"]},
  {id:"f183",label:"Analytical techniques in chemistry",code:"F183",marks:22,summary:"Optional practical assignment: 22 available criteria.",topics:["Selecting and applying chemical analysis techniques"]},
  {id:"f184",label:"Environmental studies",code:"F184",marks:22,summary:"Optional practical assignment: 22 available criteria.",topics:["Analysing environmental factors and evidence"]},
  {id:"f185",label:"Forensic biology",code:"F185",marks:22,summary:"Optional practical assignment: 22 available criteria.",topics:["Using biological evidence in forensic contexts"]},
  {id:"f186",label:"Medical physics",code:"F186",marks:22,summary:"Optional practical assignment: 22 available criteria.",topics:["Applying physics to medical contexts"]},
];
function applied(options:number[]):CourseOverviewVariant{
  const extension=options.length>0;
  const units=(extension?[0,1,2,...options]:[0,2]).map(i=>appliedUnits[i]);
  const weights=extension?["23⅓%","16⅔%","23⅓%","18⅓%","18⅓%"]:["50%","50%"];
  return {
    id:extension?"ocr-h151-"+options.map(i=>appliedUnits[i].code.toLowerCase()).join("-"):"ocr-h051",
    name:extension?"Extended Certificate · "+options.map(i=>appliedUnits[i].code).join(" + "):"Certificate",
    code:extension?"H151":"H051",
    summary:extension
      ?"The Extended Certificate takes three mandatory units and any two of four optional practical assignments. The course is 40% exams and 60% non-exam assessment."
      :"The Certificate takes two mandatory units: one written exam and one moderated practical assignment. First teaching is 2025.",
    assessments:units.map((unit,i):OverviewAssessment=>({id:unit.id,code:unit.code,label:unit.code+" · "+unit.label,marks:unit.marks,minutes:unit.minutes,summary:unit.summary,weight:weights[i]})),
    topics:units.map(unit=>({number:unit.code,title:unit.label,assessedIn:[unit.id],subtopics:unit.topics})),
    ...(extension?{options:[{label:"Take two optional units",intro:"The first three units are compulsory. Take two of these four optional practical assignments.",choices:appliedUnits.slice(3).map(unit=>({code:unit.code,title:unit.label}))}]}:{}),
    requirements:[
      {label:"Marks and criteria",text:"The exam figures are raw marks. The assignment figures count criteria achieved. OCR converts them to uniform marks before combining units."},
      {label:"Equipment, materials and assignments",text:"A scientific calculator and ruler are required in the exams."+(extension?" F181 has pre-release material.":"")+" Use the OCR-set assignment for your teaching cohort."},
    ],
    sources:[
      {label:"OCR official qualification and assessment overview",href:appliedPage},
      {label:"OCR October 2026 specification · exams and assignments",href:appliedPdf+"#page=134"},
      {label:"OCR October 2026 specification · raw and uniform marks",href:appliedPdf+"#page=140"},
    ],
  };
}
const pairs:number[][]=[[3,4],[3,5],[3,6],[4,5],[4,6],[5,6]];
export const vocationalScienceOverviews:Record<string,CourseOverviewVariant[]>={
  "level-3/medical-science/wjec":[medical(false,false),medical(false,true),medical(true,false),medical(true,true)],
  "level-3/applied-science/ocr":[applied([]),...pairs.map(applied)],
};
