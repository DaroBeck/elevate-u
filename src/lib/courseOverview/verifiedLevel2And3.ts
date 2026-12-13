import type { CourseOverviewVariant, OverviewAssessment, OverviewLink, OverviewTopic } from "./model";

const aqa = "https://www.aqa.org.uk/subjects/mathematics/aqa-certificate/mathematics-8365";
const aqaPdf = "https://cdn.sanity.io/files/p28bar15/green/8d9f2cf8d59a544142d1f4597ac83d58570f4973.pdf";
const ocr = "https://www.ocr.org.uk/qualifications/fsmq/additional-mathematics/";
const ocrPdf = "https://www.ocr.org.uk/Images/457916-specification-from-2018-.pdf";
const wjec = "https://www.wjec.co.uk/qualifications/criminology-level-3/";
const wjecCertificate = "https://www.wjec.co.uk/media/idud4xvm/wjec-applied-certificate-in-criminology-spec.pdf";
const wjecDiploma = "https://www.wjec.co.uk/media/mwbpppfn/wjec-applied-diploma-in-criminology-spec.pdf";

export const aqaLevel2FurtherMathematics: CourseOverviewVariant[] = [{
  id:"aqa-8365",
  name:"AQA Level 2 Certificate in Further Mathematics",
  code:"8365",
  summary:"This linear qualification extends GCSE Mathematics, including introductory calculus and matrix transformations. Both papers draw on the full specification.",
  assessments:[
    {id:"paper-1",label:"Paper 1 · Non-calculator",code:"8365/1",minutes:105,marks:80,weight:"50%",summary:"Any specification area may appear. Work through a mix of short questions and more demanding multi-step problems without a calculator."},
    {id:"paper-2",label:"Paper 2 · Calculator",code:"8365/2",minutes:105,marks:80,weight:"50%",summary:"Any specification area may appear. A calculator is allowed; question demand increases through the paper."},
  ],
  topics:[
    ["Number",["Surds and exact values","Counting with the product rule"]],
    ["Algebra",["Quadratics and inequalities","Functions and sequences","Algebraic manipulation and proof"]],
    ["Coordinate geometry (two dimensions)",["Straight lines","Coordinate geometry of circles"]],
    ["Calculus",["Differentiation","Tangents and normals","Stationary points and their nature"]],
    ["Matrix transformations",["Matrix multiplication","Representing and combining plane transformations"]],
    ["Geometry",["Angle and circle properties","Trigonometry and geometric reasoning"]],
  ].map(([title,subtopics],i)=>({number:String(i+1),title:title as string,subtopics:subtopics as string[],assessedIn:["paper-1","paper-2"]})),
  topicNote:"These are the six specification areas; listed subtopics are examples, not the whole specification. There is no fixed Paper 1/Paper 2 topic split.",
  requirements:[
    {label:"Qualification entry",text:"Sit both papers in the same exam series. Both are externally assessed, with no coursework component."},
    {label:"Grading",text:"The award uses grades 9 to 5, with an allowed grade 4 for students below grade 5 who meet its threshold."},
  ],
  sources:[
    {label:"AQA assessment overview and content list",href:aqa+"/specification/specification-at-a-glance"},
    {label:"AQA specification v1.4 · assessment structure",href:aqaPdf+"#page=5"},
    {label:"AQA specification v1.4 · qualification entry and grading",href:aqaPdf+"#page=17"},
  ],
}];

export const ocrLevel3FsmqAdditionalMathematics: CourseOverviewVariant[] = [{
  id:"ocr-6993",
  name:"Cambridge OCR Level 3 FSMQ: Additional Mathematics",
  code:"6993",
  summary:"A single calculator paper builds on GCSE Mathematics and connects algebra, geometry, calculus and numerical methods in applied and pure contexts.",
  assessments:[
    {id:"paper-1",label:"Paper 1 · Calculator",code:"6993/01",minutes:120,marks:100,weight:"100%",summary:"Answer every question. Shorter and extended responses combine techniques, reasoning and problem solving across the specification."},
  ],
  topics:[
    ["Algebra",["Algebraic manipulation","Equations and inequalities","Recurrence relationships"]],
    ["Enumeration",["Binomial expansion","Permutations and combinations"]],
    ["Coordinate geometry",["Lines and circles","Graphs and linear programming"]],
    ["Pythagoras and trigonometry",["Trigonometric ratios, identities and equations","Modelling"]],
    ["Calculus",["Differentiation and integration","Applications to motion"]],
    ["Numerical methods",["Approximating roots, gradients and areas","Numerical methods in context"]],
    ["Exponentials and logarithms",["Exponential and logarithmic functions","Linearising relationships","Solving equations"]],
  ].map(([title,subtopics],i)=>({number:String(i+1),title:title as string,subtopics:subtopics as string[],assessedIn:["paper-1"]})),
  topicNote:"All seven areas may be assessed together. The examples shown are not an exhaustive list of syllabus statements.",
  requirements:[
    {label:"Calculator and formula sheet",text:"A permitted scientific or graphical calculator can be used. OCR includes a formula sheet at the front of the paper. Show the working needed to justify your answers."},
    {label:"Award",text:"The qualification is assessed by this one written paper and awards grades A to E."},
  ],
  sources:[
    {label:"Cambridge OCR qualification page",href:ocr},
    {label:"OCR specification v2.0 (June 2026) · seven topics and assessment",href:ocrPdf+"#page=8"},
    {label:"OCR specification · question format and calculator rules",href:ocrPdf+"#page=20"},
  ],
}];

const wjecUnits:Omit<OverviewAssessment,"weight">[]=[
  {id:"unit-1",label:"Unit 1 · Changing Awareness of Crime",code:"4543U1 (English) / 4543N1 (Welsh)",marks:100,summary:"Internally assessed controlled assignment. Apply your understanding of crime awareness and campaigns for change."},
  {id:"unit-2",label:"Unit 2 · Criminological Theories",code:"4543UA or 4543UB (English) / 4543NA or 4543NB (Welsh)",minutes:90,marks:75,summary:"External scenario-based examination testing theories of criminal behaviour and their implications for policy."},
  {id:"unit-3",label:"Unit 3 · Crime Scene to Courtroom",code:"4543U3 (English) / 4543N3 (Welsh)",marks:100,summary:"Internally assessed controlled assignment. Assess the investigation and trial process, and draw conclusions from information about criminal cases."},
  {id:"unit-4",label:"Unit 4 · Crime and Punishment",code:"4543UC or 4543UD (English) / 4543NC or 4543ND (Welsh)",minutes:90,marks:75,summary:"External examination with short and extended responses, applying knowledge of criminal justice and social control."},
];
const wjecTopics:OverviewTopic[]=[
  {number:"1",title:"Changing Awareness of Crime",subtopics:["How types of crime are recognised, reported and represented","Comparing campaigns and planning a campaign for change"],assessedIn:["unit-1"]},
  {number:"2",title:"Criminological Theories",subtopics:["Explanations of criminal and deviant behaviour","Evaluating theories and how they influence policy"],assessedIn:["unit-2"]},
  {number:"3",title:"Crime Scene to Courtroom",subtopics:["How investigators collect and use evidence","Prosecution and trial processes","Evaluating information and verdicts"],assessedIn:["unit-3"]},
  {number:"4",title:"Crime and Punishment",subtopics:["Criminal justice in England and Wales","Social control and punishment","Effectiveness of agencies"],assessedIn:["unit-4"]},
];
function criminology(diploma:boolean):CourseOverviewVariant{
  const variant=diploma?"Diploma":"Certificate";
  const size=diploma?4:2;
  const code=diploma?"4543QD (English) / 4543CD (Welsh)":"4543QC (English) / 4543CC (Welsh)";
  const pdf=diploma?wjecDiploma:wjecCertificate;
  const sources:OverviewLink[]=[
    {label:"WJEC official criminology qualification",href:wjec},
    {label:"Applied "+variant+" specification (October 2026) · structure and assessment",href:pdf+"#page="+(diploma?7:6)},
    {label:"Applied "+variant+" specification · raw and uniform marks",href:pdf+"#page="+(diploma?16:14)},
  ];
  return {
    id:diploma?"wjec-criminology-diploma":"wjec-criminology-certificate",
    name:"WJEC Level 3 Applied "+variant+" in Criminology",code,
    summary:diploma?"Four mandatory units combine controlled assignments with examinations on criminological theories, investigations and the criminal justice system.":"Two mandatory units introduce awareness of crime and criminological theories through a controlled assignment and an external examination.",
    assessments:wjecUnits.slice(0,size).map(unit=>({...unit,weight:diploma?"25%":"50%"})),
    topics:wjecTopics.slice(0,size),
    topicNote:"The table shows the principal assessment for each unit. Papers can expect you to apply relevant knowledge from other units.",
    requirements:[
      {label:"Unit weighting",text:"The table shows raw marks. After assessment, each unit has a maximum of 100 uniform marks (UMS)."},
      {label:"Controlled assessment",text:"The approved assignments have centre-supervised conditions. Your centre should confirm the assignment brief and time controls."},
      {label:"Aggregation and award",text:"Complete all "+size+" units. Your centre must enter the relevant qualification cash-in code. Different unit and total UMS rules apply; see the official grading table."},
    ],
    sources,
  };
}
export const wjecLevel3Criminology: CourseOverviewVariant[]=[criminology(false),criminology(true)];
