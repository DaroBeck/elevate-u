import type { CourseOverviewVariant, OverviewAssessment, OverviewTopic } from "./model";
const B="https://qualifications.pearson.com";
const q=B+"/en/qualifications/";
const i=q+"edexcel-international-gcses/";
const g=q+"edexcel-gcses/";
const pdf=(subject:string,where:string,file:string,type="International%20GCSE")=>`${B}/content/dam/pdf/${type}/${subject}/${where}/${file}`;
const row=(id:string,label:string,code:string,minutes:number|undefined,marks:number,weight:string,summary:string):OverviewAssessment=>({id,label,code,minutes,marks,weight,summary});
const topic=(title:string,assessedIn:string[],subtopics?:string[]):OverviewTopic=>({title,assessedIn,subtopics});
const outline=(rows:string,ids:string[])=>rows.split("|").map(line=>{const [title,...subs]=line.split(";"); return topic(title,ids,subs.length?subs:undefined);});
const docs=(page:string,spec:string)=>[{label:"Pearson qualification page",href:page},{label:"Pearson specification PDF",href:spec}];
const noCourse={label:"Coursework",text:"There is no separately marked coursework component."};
const cash={label:"Modular entry",text:"Available at eligible centres outside the UK. Your centre enters the units and requests certification using the cash-in code. Units may be taken or resat separately."};
const chem="Principles of chemistry;States of matter;Elements, mixtures and compounds;Atomic structure and periodic table;Equations and chemical quantities;Ionic, covalent and metallic bonding;Electrolysis|Inorganic chemistry;Groups 1 and 7;Atmospheric gases;Reactivity and extraction of metals;Acids, bases, salts and titrations;Chemical tests|Physical chemistry;Energetics;Rates of reaction;Reversible reactions and equilibrium|Organic chemistry;Organic structures and crude oil;Alkanes and alkenes;Alcohols, carboxylic acids and esters;Synthetic polymers";
const physics="Forces and motion;Motion graphs;Forces, shape and momentum|Electricity;Mains electricity;Circuits, voltage and energy;Charge|Waves;Wave properties;Electromagnetic spectrum;Light and sound|Energy resources and transfers;Energy transfers;Work and power;Electricity generation|Solids, liquids and gases;Density and pressure;Changes of state;Ideal gases|Magnetism and electromagnetism;Magnetism;Electromagnets and induction|Radioactivity and particles;Radioactivity;Fission and fusion|Astrophysics;Motion in space;Stellar evolution;Cosmology";
function science(s:"chemistry"|"physics"):CourseOverviewVariant[] {
  const c=s==="chemistry", title=c?"Chemistry":"Physics", stem=c?"CH":"PH", suffix=c?"C":"P";
  const all=c?chem:physics;
  const unit1=c?"Principles of chemistry 1;States and mixtures;Atomic structure;Periodic table;Equations and calculations|Inorganic chemistry 1;Reactivity and metal extraction;Acids, alkalis, titrations and salts|Physical chemistry 1;Energetics|Organic chemistry 1;Organic structures and crude oil;Alkanes and alkenes":"Forces and motion;Motion graphs and dynamics|Electricity;Mains, circuits and charge|Energy resources and transfers;Work, power and electricity generation|Solids, liquids and gases 1;Density and pressure;Changes of state";
  const unit2=c?"Principles of chemistry 2;Periodic table and calculations recur;Bonding and electrolysis|Inorganic chemistry 2;Groups 1 and 7;Atmospheric gases and chemical tests|Physical chemistry 2;Rates and equilibrium|Organic chemistry 2;Alcohols, carboxylic acids, esters and polymers":"Waves;Wave properties, electromagnetic spectrum, light and sound|Solids, liquids and gases 2;Ideal gases|Magnetism and electromagnetism;Magnetism, electromagnets and induction|Radioactivity and particles;Radioactivity, fission and fusion|Astrophysics;Motion in space, stars and cosmology";
  const practice={label:"Practical skills",text:"Investigations in the specification develop experimental skills. Those skills are assessed in the written papers, not by a separate coursework or practical mark."};
  return [{
    id:"linear",name:"Linear",code:`4${stem}1`,summary:"Two untiered written papers taken together at the end of the course. Both allow an approved calculator.",
    assessments:[row("p1","Paper 1",`4${stem}1/1${suffix}`,120,110,"61.1%","Core specification statements across all topics."),row("p2","Paper 2",`4${stem}1/2${suffix}`,75,70,"38.9%",`All topics, including core and statements marked ${suffix} in bold.`)],
    topicNote:"The papers share the broad topics; only Paper 2 can assess the bold extension statements.",topics:outline(all,["p1","p2"]),requirements:[practice],
    sources:docs(i+`international-gcse-${s}-2017.html`,pdf(title,"2017/specification-and-sample-assessments",`international-gcse-${s}-2017-specification.pdf`)),
  },{
    id:"modular",name:"Modular",code:`4X${stem}1`,summary:"Two untiered written units with different topic coverage. Both allow an approved calculator.",
    assessments:[row("u1","Unit 1",`4W${stem}1/1${suffix}`,100,90,"50%","Core and extension statements in Unit 1."),row("u2","Unit 2",`4W${stem}2/1${suffix}`,100,90,"50%","Core and extension statements in Unit 2.")],
    topics:[...outline(unit1,["u1"]),...outline(unit2,["u2"])],requirements:[practice,cash],
    sources:docs(i+`${s}-2024-modular.html`,pdf(title,"2024/specification-and-sample-assessments",`international-gcse-${s}-modular-specification.pdf`)),
  }];
}

const internationalMaths="Numbers and the number system;Fractions, decimals, percentages, ratio, bounds, powers and roots|Equations, formulae and identities;Manipulation, identities, equations and inequalities|Sequences, functions and graphs;Patterns and graphs;Higher includes functions and differentiation|Geometry;Angles, measures, shapes, trigonometry and constructions|Vectors and transformations;Transformations;Higher includes vectors|Statistics and probability;Data displays, averages and probabilities";
const mathsVariant=(modular:boolean,higher:boolean):CourseOverviewVariant=>{
  const tier=higher?"Higher":"Foundation", t=higher?"H":"F", code=modular?`4XMA${t}`:"4MA1";
  return {id:`${modular?"modular":"linear"}-${t}`,name:`${modular?"Modular":"Linear"} · ${tier}`,code,summary:`Two calculator exams. ${modular?"Units are entered separately.":"Both papers are sat at the end of the course."}`,
    assessments:[1,2].map(n=>row("p"+n,(modular?"Unit ":"Paper ")+n,modular?`4WM${n}${t}/01`:`4MA1/${n}${t}`,120,100,"50%",modular?`Tests the material listed for Unit ${n} at ${tier}. ${n===2?"Unit 1 knowledge is assumed.":""}`:`May test the full ${tier} syllabus.`)),
    topics:modular?[...outline("Numbers and accuracy;Number skills and limits of accuracy|Algebra and graphs;Setup, sets, graphs and equations|Measure and geometry;Area, trigonometry, Pythagoras and compound measures|Probability;Probability methods"+(higher?"|Higher Unit 1 extensions;Surds and indices;Advanced quadratics;Sine and cosine rules;3D Pythagoras;Conditional probability;Histograms":""),["p1"]),...outline("Ratio and percentages;Proportion, percentages and standard form|Algebra and sequences;Inequalities, simultaneous equations, sequences and rearrangement|Geometry and transformations;Angles, symmetry, constructions, volumes, similarity and transformations|Statistics;Statistical measures"+(higher?"|Higher Unit 2 extensions;Repeated percentages, proof and proportionality;Arithmetic sequences, functions and differentiation;Circle theorems, similar areas/volumes and vectors;Cumulative frequency":""),["p2"])]:outline(internationalMaths,["p1","p2"]),
    requirements:[noCourse,...(modular?[cash]:[])],
    sources:docs(i+(modular?"mathematics-a-2024-modular.html":"international-gcse-mathematics-a-2016.html"),pdf("Mathematics%20A",modular?"2024/specification-and-sample-assessments":"2016/Specification%20and%20sample%20assessments",modular?"int-gcse-mathematics-spec-a-modular.pdf":"international-gcse-in-mathematics-spec-a.pdf"))};
};
const modernEnglish="Fiction reading;Analysis of a 19th-century unseen fiction extract|Imaginative writing;Choose one creative task|Non-fiction reading;Comparison and evaluation of two modern extracts|Transactional writing;Write for the specified purpose and audience";
const spoken={label:"Spoken Language endorsement",text:"A presentation and responses to questions, using spoken Standard English. The endorsement is reported separately and does not count toward the examination grade."};
const optionalSpoken={label:"Optional Spoken Language",text:"If your centre enters you for the speaking endorsement, it is reported separately and does not count toward the examination grade."};
const linEnglish=pdf("English%20Language%20A","2016/Specification%20and%20sample%20assessments","9781446954379-int-gcse-englang-a-iss6-02-02-2023.pdf");
const modEnglish=pdf("English%20Language%20A","2023/specification-and-sample-assessments","international-gcse-in-english-language-a-modular-specification.pdf");
const linLit=pdf("English%20Literature","2016/Specification%20and%20sample%20assessments","international-gcse-english-literature-specification.pdf");
const modLit=pdf("English%20Literature","2023/specification-and-sample-assessments","international-gcse-in-english-literature-modular-specification.pdf");
function englishInternational(lit:boolean,route:"exam"|"coursework"|"modular"):CourseOverviewVariant{
  const mod=route==="modular",coursework=route==="coursework",code=lit?(mod?"4XET1":"4ET1"):(mod?"4XEA1":"4EA1"), unitPrefix=lit?"4WET":"4WEA";
  return {id:route,name:mod?"Modular":coursework?"Linear · Coursework":"Linear · Exams",code,
    summary:coursework?"Take Paper 1 and submit two coursework assignments in place of Paper 2.":mod?"Both written units are compulsory; there is no coursework route.":"Take both written papers. This is the examined alternative to the linear coursework route.",
    assessments:[
      row("p1",`${mod?"Unit":"Paper"} 1 · ${lit?"Poetry and modern prose":"Non-fiction and transactional writing"}`,mod?unitPrefix+"1/01":code+"/01",lit?120:135,90,"60%",lit?"One unseen poem, a comparison of anthology poems and an essay on studied modern prose.":"Analysing and comparing non-fiction from the anthology and an unseen text, then transactional writing."),
      row("p2",coursework?"Component 3 · Coursework":`${mod?"Unit":"Paper"} 2 · ${lit?"Modern drama and literary heritage":"Poetry, prose and imaginative writing"}`,mod?unitPrefix+"2/01":code+(coursework?"/03":"/02"),coursework?undefined:90,60,"40%",lit?(coursework?"Two essays: one on modern drama and one on literary heritage.":"Two essays, one on each studied text. The prescribed unmarked editions are allowed."):(coursework?"One reading essay using poetry and prose, plus a commentary; one imaginative writing assignment.":"An essay on a prescribed anthology text, then imaginative writing.")),
    ],
    topics:[...outline(lit?"Unseen poetry|Anthology poetry comparison|Modern prose":"Non-fiction;Anthology and unseen texts;Comparison and analysis|Transactional writing",["p1"]),...outline(lit?"Modern drama|Literary heritage":"Anthology poetry and prose|Imaginative writing",["p2"])],
    requirements:[...(lit?[]:[optionalSpoken]),...(mod?[cash]:[])],
    sources:docs(i+(lit?(mod?"english-literature-2023-modular.html":"international-gcse-english-literature-2016.html"):(mod?"english-language-a-2023-modular.html":"international-gcse-english-language-a-2016.html")),lit?(mod?modLit:linLit):(mod?modEnglish:linEnglish))};
}
export const pearsonOverviews:Record<string,CourseOverviewVariant[]> = {
 "igcse/chemistry/edexcel":science("chemistry"),
 "igcse/physics/edexcel":science("physics"),
 "igcse/mathematics/edexcel-a":[mathsVariant(false,false),mathsVariant(false,true),mathsVariant(true,false),mathsVariant(true,true)],
 "igcse/english-first-language/edexcel":[englishInternational(false,"exam"),englishInternational(false,"coursework"),englishInternational(false,"modular")],
 "igcse/english-literature-in-english/edexcel":[englishInternational(true,"exam"),englishInternational(true,"coursework"),englishInternational(true,"modular")],
 "igcse/english-language-b/edexcel":[{
   id:"linear-b",name:"English Language B",code:"4EB1",summary:"One untiered written exam. There is not a two-paper or coursework route for this qualification.",
   assessments:[row("p1","Paper 1 · English Language B","4EB1/01",180,100,"100%","Unseen reading (40 marks), a transactional task using the source material (30), then a choice of discursive, narrative or descriptive writing (30).")],
   topics:outline("Comparison and analysis of unseen texts|Source-based transactional writing|Discursive, narrative or descriptive writing",["p1"]),requirements:[optionalSpoken],
   sources:docs(i+"international-gcse-english-language-b-2016.html",pdf("English%20Language%20B","2016/Specification%20and%20sample%20assessments","international-gcse-english-lang-b-specification.pdf")),
 }],
 "igcse/german/edexcel":[{
   id:"linear",name:"International GCSE German",code:"4GN1",summary:"Three untiered assessments in listening, reading and writing, and speaking.",
   assessments:[row("p1","Paper 1 · Listening","4GN1/01",30,40,"25%","Seven tasks based on recorded German."),row("p2","Paper 2 · Reading and writing","4GN1/02",105,80,"50%","Reading comprehension, two writing tasks and grammar."),row("p3","Paper 3 · Speaking","4GN1/03",undefined,40,"25%","About 8–10 minutes: a picture-based task and two further topic conversations.")],
   topicNote:"All five themes can appear across the assessment. Speaking excludes services, role models, childhood, weather and climate, and injury/illness/health issues.",
   topics:outline("Home and abroad;Places, travel, services and traditions|Education and employment;School, trips, careers and future plans|Personal life and relationships;Home, daily routines, friends and family|The world around us;Environment, weather, transport, media and technology|Social activities, fitness and health;Occasions, hobbies, sport, food and shopping",["p1","p2","p3"]),
   requirements:[noCourse,{label:"Speaking topics",text:"The two further conversations are on different Pearson-assigned topics."}],
   sources:docs(i+"international-gcse-german-2017.html",pdf("German","2017/specification-and-sample-assessments","International-GCSE-German-Specification.pdf")),
 }],
 "gcse/mathematics/edexcel":[false,true].map(higher=>{
   const t=higher?"H":"F";
   return {id:t,name:higher?"Higher":"Foundation",code:"1MA1",summary:"Three equally weighted 90-minute papers, all taken at the same tier.",
    assessments:[1,2,3].map(n=>row("p"+n,`Paper ${n} · ${n===1?"Non-calculator":"Calculator"}`,`1MA1/${n}${t}`,90,80,"⅓","Any content from the entered tier can be assessed.")),
    topics:outline("Number|Algebra|Ratio, proportion and rates of change|Geometry and measures|Probability|Statistics",["p1","p2","p3"]),requirements:[noCourse],
    sources:docs(g+"mathematics-2015.html",pdf("mathematics","2015/specification-and-sample-assesment","gcse-maths-2015-specification.pdf","GCSE")),
   };
 }),
 "gcse/english-language/edexcel":[false,true].map(v2=>{
   const code=v2?"1EN2":"1EN0";
   return {id:code,name:v2?"English Language 2.0":"English Language",code,summary:"Two written exams plus a separately reported Spoken Language endorsement.",
    assessments:v2?[row("p1","Paper 1 · Non-fiction texts",code+"/01",115,80,"50%","Linked 19th-century non-fiction extracts and transactional writing."),row("p2","Paper 2 · Contemporary texts",code+"/02",115,80,"50%","Linked modern fiction and literary non-fiction, then imaginative writing.")]:[
      row("p1","Paper 1 · Fiction and imaginative writing",code+"/01",105,64,"40%","Unseen 19th-century fiction, then one imaginative writing task."),row("p2","Paper 2 · Non-fiction and transactional writing",code+"/02",125,96,"60%","Two modern unseen non-fiction extracts, then a transactional writing task.")],
    topics:v2?[...outline("Non-fiction comparison|Transactional writing",["p1"]),...outline("Contemporary fiction and literary non-fiction|Imaginative writing",["p2"])]:[...outline(modernEnglish.split("|").slice(0,2).join("|"),["p1"]),...outline(modernEnglish.split("|").slice(2).join("|"),["p2"])],
    requirements:[spoken],sources:[{label:"Pearson qualification and specification",href:g+(v2?"english-language-2021.html":"english-language-2015.html")}],
   };
 }),
 "gcse/english-literature/edexcel":[{
   id:"linear",name:"GCSE English Literature",code:"1ET0",summary:"Two closed-book written papers; one Shakespeare play, a post-1914 text, a 19th-century novel and a poetry collection.",
   assessments:[row("p1","Paper 1 · Shakespeare and post-1914 literature","1ET0/01",105,80,"50%","Extract and whole-play work for Shakespeare; one essay on your chosen British novel or play."),row("p2","Paper 2 · 19th-century novel and poetry","1ET0/02",135,80,"50%","Your 19th-century novel, anthology poetry comparison and a comparison of two unseen poems.")],
   topics:[...outline("Shakespeare play|Post-1914 British novel or drama",["p1"]),...outline("19th-century novel|Anthology poetry|Unseen poetry",["p2"])],
   requirements:[noCourse,{label:"Text options",text:"Your centre selects one prescribed text for each of the three prose/drama sections and one poetry collection."}],
   sources:[{label:"Pearson qualification and specification",href:g+"english-literature-2015.html"}],
 }],
};
