import type {CourseOverviewVariant} from "./model";

const wjecNew = "https://www.wjec.co.uk/media/tttbbons/wjec-level-2-additional-mathematics-specification-e.pdf";
const wjecOld = "https://www.wjec.co.uk/media/imwdehs4/wjec-level-2-certificate-in-additional-mathematics-specification-2010-040121-e.pdf";
const wjecNewPage = "https://www.wjec.co.uk/en/qualifications/level-2-additional-mathematics-teaching-from-2026/";
const wjecOldPage = "https://www.wjec.co.uk/en/qualifications/additional-mathematics-level-2-legacy/";
const wjecTopics = ["Algebra","Calculus","Geometry and Trigonometry","Statistics","Mechanics","Discrete and Decision Mathematics"];
const wjecNewVariants:CourseOverviewVariant[]=wjecTopics.slice(2).map((option,index)=>{
  const chosen=index+3;
  return {
    id:"wjec-5322-"+chosen,
    name:"From 2026 · "+option+" option",
    code:"5322Q0 (English) / 5322C0 (Welsh)",
    summary:"The Made-for-Wales specification has two mandatory units and one optional unit. This pathway takes Unit "+chosen+" alongside Algebra and Calculus.",
    assessments:[1,2,chosen].map(unit=>({
      id:"unit-"+unit,label:"Unit "+unit+" · "+wjecTopics[unit-1],code:"5322U"+unit+" / 5322N"+unit,minutes:50,marks:40,weight:"33⅓%",
      summary:unit===1?"Written non-calculator examination.": "Written calculator examination.",
    })),
    topics:[1,2,chosen].map(unit=>({number:String(unit),title:wjecTopics[unit-1],assessedIn:["unit-"+unit]})),
    options:[{label:"One optional unit",intro:"Your centre enters one optional unit alongside both mandatory units.",choices:wjecTopics.slice(2).map((title,i)=>({code:"Unit "+(i+3),title}))}],
    requirements:[
      {label:"First examinations",text:"Unit 1 first runs in January 2027. The other five units and the first full award are available in summer 2027. After that, both compulsory units run in January and summer; optional units run in summer."},
      {label:"Entry",text:"This is an untiered qualification regulated by Qualifications Wales and not available to centres in England. Learners completing fewer than three units can receive unit certificates."},
    ],
    sources:[{label:"WJEC Made-for-Wales course and assessment materials",href:wjecNewPage},{label:"Approved specification · assessment structure",href:wjecNew+"#page=5"},{label:"Official entry codes and certification",href:wjecNew+"#page=37"}]
  };
});
const wjecLegacy:CourseOverviewVariant={
  id:"wjec-9550-legacy",name:"Legacy · Level 2 Certificate in Additional Mathematics",code:"9550 01 (English) / 9550 W1 (Welsh)",
  summary:"The former specification is a single untiered calculator paper. WJEC lists summer 2026 as its final full assessment, with a summer 2027 resit planned subject to demand for candidates entered previously.",
  assessments:[{id:"paper",label:"Additional Mathematics",minutes:150,marks:100,weight:"100%",summary:"Calculator allowed. Answer all questions; there are no option units."}],
  topics:["Algebra","Coordinate geometry","Mensuration","Calculus","Trigonometry"].map(title=>({title,assessedIn:["paper"]})),
  requirements:[{label:"Legacy award",text:"The legacy specification uses Pass, Merit and Distinction. Check WJEC’s legacy qualification page for any resit availability and your centre’s entry rules."}],
  sources:[{label:"WJEC legacy qualification and final assessment",href:wjecOldPage},{label:"Legacy certificate specification · assessment summary",href:wjecOld+"#page=2"}]
};

const aqaPage="https://www.aqa.org.uk/subjects/mathematics/level-three/mathematics-1350/specification/specification-at-a-glance";
const aqaPdf="https://cdn.sanity.io/files/p28bar15/green/ba225f767099a5e12a63b5e602fee422c6a9a107.pdf";
const aqaOptions=[
  {id:"a",label:"Statistical Techniques",topics:["Normal distribution","Probability and estimation","Correlation and regression"]},
  {id:"b",label:"Critical Path and Risk Analysis",topics:["Critical path and risk analysis","Expectation","Cost-benefit analysis"]},
  {id:"c",label:"Graphical Techniques",topics:["Graphical methods","Rates of change","Exponential functions"]},
];
const aqaVariants:CourseOverviewVariant[]=aqaOptions.map((opt,index)=>{
  const code=opt.id.toUpperCase();
  return {
    id:"aqa-1350"+opt.id,name:"Mathematical Studies · "+opt.label,code:"1350"+code,
    summary:"A linear Core Maths course. Take the common Paper 1 and one Paper 2 option; this route uses Paper 2"+code+".",
    assessments:[
      {id:"paper-1",label:"Paper 1 · Compulsory",code:"1350/1",minutes:90,marks:60,weight:"50%",summary:"Analyse data, use maths for personal finance and estimate quantities with justified assumptions."},
      {id:"paper-2",label:"Paper 2"+code+" · "+opt.label,code:"1350/2"+code,minutes:90,marks:60,weight:"50%",summary:"Apply common Paper 1 techniques and critically assess data or models alongside this option’s specialist content."},
    ],
    topics:[
      ...["Analysis of data","Personal finance","Estimation"].map((title,i)=>({number:"3."+(i+1),title,assessedIn:["paper-1","paper-2"],note:"Paper 2 can draw on the common Paper 1 content."})),
      {number:"3.4",title:"Critical analysis of supplied data and models",assessedIn:["paper-2"]},
      ...opt.topics.map((title,i)=>({number:"3."+(index*3+i+5),title,assessedIn:["paper-2"]})),
    ],
    options:[{label:"Paper 2 options",intro:"Register for one option. Once registered, there are no optional questions in either exam.",choices:aqaOptions.map(o=>({code:"2"+o.id.toUpperCase(),title:o.label}))}],
    requirements:[{label:"Exam materials",text:"Both papers use preliminary material supplied in advance, with a fresh copy in the exam. A scientific or graphical calculator and formula sheet are permitted."+ (index===0?" Statistical tables are supplied on Paper 2A.":"")}],
    sources:[{label:"AQA assessment structure and options",href:aqaPage},{label:"AQA specification v1.3 · Paper 1 and options",href:aqaPdf+"#page=9"},{label:"AQA v1.3 · component weights",href:aqaPdf+"#page=28"}],
  };
});

const ocrBase="https://www.ocr.org.uk/qualifications/core-maths/";
function ocrVariant(b:boolean):CourseOverviewVariant{
  const letter=b?"B":"A", code=b?"H869":"H868", option=b?"Statistical Problem Solving":"Critical Maths";
  const page=ocrBase+letter.toLowerCase()+"-mei-level-3-certificate-"+code.toLowerCase()+"/specification-at-a-glance/";
  const pdf="https://www.ocr.org.uk/Images/"+(b?"173574":"173575")+"-specification-accredited-core-maths-"+letter.toLowerCase()+"-mei-"+code.toLowerCase()+".pdf";
  return {
    id:"ocr-"+code.toLowerCase(),name:"Core Maths "+letter+" (MEI)",code,
    summary:"Take two written papers. The second paper focuses on "+(b?"statistical problem solving with a large data set.":"evaluating and communicating quantitative reasoning."),
    assessments:[
      {id:"paper-1",label:"Introduction to Quantitative Reasoning",code:code+"/01",minutes:120,marks:72,weight:"50%",summary:"A common paper for Core Maths A and B, using practical modelling, statistics and financial mathematics."},
      {id:"paper-2",label:option,code:code+"/02",minutes:120,marks:60,weight:"50%",summary:b?"Apply statistical techniques to authentic quantitative problems and use technology where appropriate.":"Evaluate quantitative statements and communicate reasoned answers to unfamiliar problems."},
    ],
    topics:[
      ...["Modelling and problem-solving","Statistics","Financial mathematics","Exponentials","Graphs and gradients","Geometry and measures","Risk"].map(title=>({title,assessedIn:["paper-1","paper-2"]})),
      {title:option,assessedIn:["paper-2"],subtopics:b?["Large real-world data sets","Statistical problem-solving cycle","Spreadsheets and data analysis"]:["Evaluating claims and models","Estimation","Clear communication of reasoning"]},
    ],
    requirements:[{label:"Prerelease material",text:"Both papers use material released in advance. It relates to some, not all, of the questions."+ (b?" For Component 02, the released large data set can be used throughout the course.":"")}],
    sources:[{label:"Cambridge OCR official assessment and content overview",href:page},{label:"Cambridge OCR specification v3.1 (January 2026)",href:pdf},{label:"Cambridge OCR guidance on pre-release and assessment",href:"https://support.ocr.org.uk/hc/en-gb/articles/9912571767698-Assessment"}],
  };
}
const ocrA=ocrVariant(false),ocrB=ocrVariant(true);

const pePdf="https://qualifications.pearson.com/content/dam/pdf/mathematics-in-context/2014/specification-and-sample-assessments/specification-l3-certificate-in-mathematics-in-context.pdf";
const pePage="https://qualifications.pearson.com/en/qualifications/edexcel-mathematics-in-context/mathematics-in-context.html";
const pearsonCore:CourseOverviewVariant={
  id:"pearson-7mc0",name:"Pearson Edexcel Mathematics in Context",code:"7MC0",
  summary:"This Core Maths certificate uses two written papers and real-world source material, with both papers taken in the same May/June series.",
  assessments:[
    {id:"paper-1",label:"Paper 1 · Comprehension",code:"7MC0/01",minutes:100,marks:60,weight:"40%",summary:"Read and interpret information in two source-booklet contexts, one in each section."},
    {id:"paper-2",label:"Paper 2 · Applications",code:"7MC0/02",minutes:100,marks:80,weight:"60%",summary:"Solve problems in one context carried across from Paper 1 and three tasks with separate themes."},
  ],
  topics:["Applications of statistics","Probability","Linear programming","Sequences and growth"].map(title=>({title,assessedIn:["paper-1","paper-2"]})),
  requirements:[{label:"Source booklet and equipment",text:"Centres can get the Paper 1 source booklet in advance; the exam provides a clean copy. A calculator is allowed for both papers and a formula sheet is provided."}],
  sources:[{label:"Pearson qualification page",href:pePage},{label:"Pearson specification Issue 5 (July 2026) · Papers 1 and 2",href:pePdf+"#page=5"}],
};

export const vocationalMathsOverviews:Record<string,CourseOverviewVariant[]>={
  "level-2/additional-maths/wjec":[...wjecNewVariants,wjecLegacy],
  "level-3/core-maths/aqa":aqaVariants,
  "level-3/core-maths/ocr":[ocrA,ocrB],
  "level-3/core-maths-b-mei/ocr":[ocrB],
  "level-3/core-maths/edexcel":[pearsonCore],
};
