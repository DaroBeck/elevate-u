import type { CourseOverviewVariant } from "./model";
const base="https://qualifications.pearson.com";
const folder=base+"/content/dam/pdf/International%20Advanced%20Level/";
const pages=base+"/en/qualifications/edexcel-international-advanced-levels/";
const spec=(page:string,url:string)=>[{label:"Pearson qualification page",href:pages+page},{label:"Pearson official specification",href:folder+url}];
const science=[
 ["biology","Biology","BI","Biology/2018/Specification-and-Sample-Assessment/International-A-Level-Biology-Spec.pdf",[
  ["Molecules, Diet, Transport and Health","Molecules, transport and health|Membranes and proteins|DNA and gene expression"],
  ["Cells, Development, Biodiversity and Conservation","Cells, reproduction and development|Plant structure, biodiversity and conservation"],
  ["Practical Skills in Biology I","Planning investigations|Handling and presenting data|Evaluation"],
  ["Energy, Environment, Microbiology and Immunity","Energy transfer, ecosystems and the environment|Microbes, immunity and forensics"],
  ["Respiration, Internal Environment, Coordination and Gene Technology","Respiration, muscles and homeostasis|Coordination, response and gene technology"],
  ["Practical Skills in Biology II","Planning and evaluating investigations|Applying practical skills to unfamiliar biology contexts"],
 ]],
 ["chemistry","Chemistry","CH","Chemistry/2018/Specification-and-Sample-Assessment/International-A-Level-Chemistry-Spec.pdf",[
  ["Structure, Bonding and Introduction to Organic Chemistry","Formulae, reactions and moles|Atomic structure, periodicity and bonding|Alkanes and alkenes"],
  ["Energetics, Group Chemistry, Halogenoalkanes and Alcohols","Energetics and intermolecular forces|Redox and groups 1, 2 and 7|Introductory kinetics and equilibria|Alcohols, halogenoalkanes and spectra"],
  ["Practical Skills in Chemistry I","Planning investigations|Processing data|Evaluating practical methods"],
  ["Rates, Equilibria and Further Organic Chemistry","Rates, entropy and energetics|Chemical and acid-base equilibria|Carbonyl compounds, acids and chirality"],
  ["Transition Metals and Organic Nitrogen Chemistry","Redox equilibria and transition elements|Arenes, amines and amides|Amino acids, proteins and synthesis"],
  ["Practical Skills in Chemistry II","Investigation planning|Data interpretation and evaluation|Applying earlier skills to unfamiliar chemistry"],
 ]],
 ["physics","Physics","PH","Physics/2018/Specification%20and%20Sample%20Assessment/9781446957783_IAL_Physics_Iss3.pdf",[
  ["Mechanics and Materials","Mechanics|Materials"],
  ["Waves and Electricity","Waves and the particle nature of light|Electric circuits"],
  ["Practical Skills in Physics I","Planning and measurements|Handling data|Practical evaluation"],
  ["Further Mechanics, Fields and Particles","Further mechanics|Electric and magnetic fields|Nuclear and particle physics"],
  ["Thermodynamics, Radiation, Oscillations and Cosmology","Thermodynamics and nuclear decay|Oscillations|Astrophysics and cosmology"],
  ["Practical Skills in Physics II","Planning, data interpretation and evaluation|Practical skills in unfamiliar physics contexts"],
 ]],
] as const;
export const pearsonIalWave3:Record<string,CourseOverviewVariant[]>={};
for(const [slug,name,key,url,units] of science)for(const as of [true,false]){
 const code=(as?"X":"Y")+key+"11";
 pearsonIalWave3[`${as?"as":"a"}-level/${slug}/edexcel-ial`]=[{id:code,name:`Pearson ${as?"IAS":"IAL"} ${name}`,code,summary:`Current 2018 specification. ${as?"Take Units 1–3 for International AS.":"Take Units 1–6 for the full International A Level."}`,
 assessments:units.slice(0,as?3:6).map(([label],i)=>{
  const skills=i===2||i===5;
  return {id:"u"+(i+1),label:`Unit ${i+1} · ${label}`,code:`W${key}1${i+1}/01`,minutes:skills?80:i>=3?105:90,marks:skills?50:i>=3?90:80,weight:skills?(as?"20%":"10%"):(as?"40%":"20%"),summary:skills?"Written assessment of experimental planning, data interpretation and evaluation, not submitted coursework.":"Externally assessed written exam on the unit’s content."};
 }),
 topics:units.slice(0,as?3:6).map(([title,s],i)=>({title,number:String(i+1),subtopics:s.split("|"),assessedIn:["u"+(i+1)]})),
 requirements:[{label:"Practical assessment",text:"Develop experimental skills during the course. The practical skills units are assessed as written examinations, not coursework submissions."},...(!as&&slug==="biology"?[{label:"Pre-release article",text:"One of the Unit 5 questions is based on a scientific article Pearson supplies before the sitting."}]:[])],
 sources:spec(slug+"-2018.html",url),
 }];
}
const units = {
 P1:["WMA11","Pure Mathematics 1","Algebra and functions|Coordinate geometry|Trigonometry|Differentiation|Integration"],
 P2:["WMA12","Pure Mathematics 2","Proof|Algebra and functions|Coordinate geometry|Sequences and series|Trigonometry|Exponentials and logarithms|Differentiation and integration"],
 P3:["WMA13","Pure Mathematics 3","Algebra and functions|Trigonometry|Exponentials and logarithms|Differentiation and integration|Numerical methods"],
 P4:["WMA14","Pure Mathematics 4","Proof|Algebra and functions|Coordinate geometry|Binomial expansion|Differentiation and integration|Vectors"],
 FP1:["WFM01","Further Pure Mathematics 1","Complex numbers and quadratic roots|Numerical equations|Coordinate systems|Matrices and transformations|Series and proof"],
 FP2:["WFM02","Further Pure Mathematics 2","Inequalities, series and further complex numbers|First- and second-order differential equations|Maclaurin and Taylor series|Polar coordinates"],
 FP3:["WFM03","Further Pure Mathematics 3","Hyperbolic functions|Further coordinates|Differentiation and integration|Vectors|Further matrices"],
 M1:["WME01","Mechanics 1","Modelling and vectors|Straight-line kinematics|Particle dynamics and statics|Moments"],
 M2:["WME02","Mechanics 2","Plane motion|Centres of mass|Work and energy|Collisions|Rigid-body statics"],
 M3:["WME03","Mechanics 3","Further kinematics and dynamics|Springs and elastic strings|Circular motion|Rigid-body statics"],
 S1:["WST01","Statistics 1","Modelling and data|Probability|Correlation and regression|Discrete random variables|Normal distribution"],
 S2:["WST02","Statistics 2","Binomial and Poisson distributions|Continuous random variables|Samples and distributions|Hypothesis tests"],
 S3:["WST03","Statistics 3","Combinations of variables|Sampling and estimation|Confidence intervals and tests|Goodness of fit and contingency tables|Regression and correlation"],
 D1:["WDM11","Decision Mathematics 1","Algorithms|Graph algorithms and optimisation|Critical paths|Linear programming"],
} as const;
type Unit=keyof typeof units;
const furtherOptions:Unit[]=["FP2","FP3","M1","M2","M3","S1","S2","S3","D1"];
for(const further of [false,true])for(const as of [true,false]){
 const slug=further?"further-mathematics":"mathematics", code=(as?"X":"Y")+(further?"FM":"MA")+"01";
 const required:Unit[]=further?["FP1"]:as?["P1","P2"]:["P1","P2","P3","P4"];
 const optional:Unit[]=further?furtherOptions:as?["M1","S1","D1"]:["M1","M2","S1","S2","D1"];
 const all=[...required,...optional], rule=further?(as?"Take FP1 and any two different listed option units.":"Take FP1, at least one of FP2 and FP3, and enough distinct options to make six units."):as?"Take P1 and P2 plus one of M1, S1 or D1.":"Take P1–P4 and one allowed pair: M1 + S1, M1 + D1, M1 + M2, S1 + D1 or S1 + S2.";
 pearsonIalWave3[`${as?"as":"a"}-level/${slug}/edexcel-ial`]=[{id:code,name:as?"International AS":"International A Level",code,summary:rule,
 assessments:all.map(id=>{const [unitCode,label]=units[id];return {id,label:`${id} · ${label}`,code:unitCode+"/01",minutes:90,marks:75,weight:(as?"33⅓%":"16⅔%")+(required.includes(id)?"":" if counted"),summary:required.includes(id)?"Compulsory written unit.":"Option only: counts if selected in an allowed combination."}}),
 topics:all.map(id=>({title:units[id][1],assessedIn:[id],subtopics:units[id][2].split("|")})),
 options:[{label:"Option units",intro:rule,choices:optional.map(id=>({code:id,title:units[id][1]}))}],
 requirements:[{label:"Entry, calculator and UMS",text:"Each written unit is worth 75 raw marks and 100 uniform marks (UMS). Calculators are allowed and formula or statistical tables are supplied as applicable."},{label:"Separate awards",text:"Unit results that contribute to one qualification cannot also contribute to a different qualification. Full Maths and Further Maths together require 12 distinct unit contributions."}],
 sources:spec("mathematics-2018.html","Mathematics/2018/Specification-and-Sample-Assessment/international-a-level-maths-spec.pdf"),
 }];
}
