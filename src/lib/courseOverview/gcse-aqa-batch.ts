import type { CourseOverviewVariant, OverviewAssessment, OverviewTopic } from "./model";

const p=(id:string,label:string,minutes:number,marks:number,weight:string,summary:string,code?:string):OverviewAssessment=>({id,label,minutes,marks,weight,summary,...(code?{code}:{})});
const t=(number:string,title:string,assessedIn:string[]):OverviewTopic=>({number,title,assessedIn});
const overview=(code:string,path:string,summary:string,assessments:OverviewAssessment[],topics:OverviewTopic[],requirements:CourseOverviewVariant["requirements"],extra:[string,string][]=[]):CourseOverviewVariant=>{
  const spec="https://www.aqa.org.uk/subjects/"+path+"/specification/";
  return {id:"aqa-"+code,name:"AQA GCSE "+({8300:"Mathematics",8462:"Chemistry",8463:"Physics",8464:"Combined Science: Trilogy",8465:"Combined Science: Synergy",8700:"English Language",8702:"English Literature",8525:"Computer Science",8145:"History",8035:"Geography"} as Record<string,string>)[code],code,summary,assessments,topics,requirements,sources:[{label:"AQA specification at a glance",href:spec+"specification-at-a-glance"},...extra.map(([label,tail])=>({label,href:spec+tail}))]};
};
const tier={label:"Tier",text:"Foundation and Higher papers are available. Take all papers at your entered tier in the same series."};
const practical=(n:number)=>({label:"Required practicals",text:`Complete all ${n} activities. Questions connected to practical work count for at least 15% of the qualification’s marks across the written exams; there is no separate practical paper.`});
const sciExtras:[string,string][]=[["AQA required practical activities","practical-assessment"],["AQA assessment scheme","scheme-of-assessment"]];
const topics=(names:string[],split:number,one="paper-1",two="paper-2")=>names.map((title,i)=>t(String(i+1),title,[i<split?one:two]));
const maths=["Number","Algebra","Ratio, proportion and rates of change","Geometry and measures","Probability","Statistics"];
const chem=["Atomic structure and the periodic table","Bonding, structure and the properties of matter","Quantitative chemistry","Chemical changes","Energy changes","The rate and extent of chemical change","Organic chemistry","Chemical analysis","Chemistry of the atmosphere","Using resources"];
const phys=["Energy","Electricity","Particle model of matter","Atomic structure","Forces","Waves","Magnetism and electromagnetism","Space physics"];
const bio=["Cell biology","Organisation","Infection and response","Bioenergetics","Homeostasis and response","Inheritance, variation and evolution","Ecology"];
const synergy=["Building blocks","Transport over larger distances","Interactions with the environment","Explaining change","Building blocks for understanding","Interactions over small and large distances","Movement and interactions","Guiding Spaceship Earth towards a sustainable future"];
const allMath=["paper-1","paper-2","paper-3"];
export const courseOverviewsAqaGcse:Record<string,CourseOverviewVariant[]> = {
"gcse/mathematics/aqa":[overview("8300","mathematics/gcse/mathematics-8300","Three equally weighted exams. Each can assess any content from your tier.",[
p("paper-1","Paper 1: Non-calculator",90,80,"33⅓%","Calculator not allowed; questions range from short answers to multi-step problems.","8300/1F or 1H"),
p("paper-2","Paper 2: Calculator",90,80,"33⅓%","Calculator allowed; any specification area may be assessed.","8300/2F or 2H"),
p("paper-3","Paper 3: Calculator",90,80,"33⅓%","Calculator allowed; any specification area may be assessed.","8300/3F or 3H"),
],maths.map((title,i)=>t(String(i+1),title,allMath)),[{label:"Tiers and grades",text:"Foundation targets grades 1–5 and Higher targets grades 4–9. Sit all three papers at the same tier in the same exam series."}],[["AQA Mathematics subject content","subject-content"]])],
"gcse/chemistry/aqa":[overview("8462","chemistry/gcse/chemistry-8462","Two equally weighted written exams covering ten main topic areas.",[
p("paper-1","Paper 1",105,100,"50%","Topics 1–5: atomic structure to energy changes.","8462/1F or 1H"),
p("paper-2","Paper 2",105,100,"50%","Topics 6–10. Questions may also draw on fundamental concepts from topics 1–3.","8462/2F or 2H"),
],topics(chem,5),[tier,practical(8),{label:"Key ideas",text:"The overarching ideas in section 4.11 underpin the subject; they are not an additional paper."}],sciExtras)],
"gcse/physics/aqa":[overview("8463","physics/gcse/physics-8463","Two equally weighted exams. Space physics is part of separate GCSE Physics.",[
p("paper-1","Paper 1",105,100,"50%","Topics 1–4: energy, electricity, particle model and atomic structure.","8463/1F or 1H"),
p("paper-2","Paper 2",105,100,"50%","Topics 5–8. May also draw on energy transfers and conservation from Energy and Electricity.","8463/2F or 2H"),
],topics(phys,4),[tier,practical(10)],[...sciExtras,["AQA mathematical and physics equation requirements","mathematical-requirements"]])],
"gcse/combined-science/aqa":[overview("8464","science/gcse/science-8464","Double award with six equally weighted exams: two each in Biology, Chemistry and Physics.",[
p("biology-1","Biology Paper 1",75,70,"16.7%","Biology topics 1–4: cells to bioenergetics."),
p("biology-2","Biology Paper 2",75,70,"16.7%","Biology topics 5–7: homeostasis, inheritance and ecology."),
p("chemistry-1","Chemistry Paper 1",75,70,"16.7%","Chemistry topics 8–12: atomic structure to energy changes."),
p("chemistry-2","Chemistry Paper 2",75,70,"16.7%","Chemistry topics 13–17. May draw on fundamental ideas from atomic structure, bonding and quantitative chemistry."),
p("physics-1","Physics Paper 1",75,70,"16.7%","Physics topics 18–21: energy, electricity, the particle model and atomic structure."),
p("physics-2","Physics Paper 2",75,70,"16.7%","Physics topics 22–24: forces, waves and electromagnetism."),
],[...bio,...chem,...phys.slice(0,7)].map((title,i)=>t(String(i+1),title,[[4,7,12,17,21,24].findIndex(end=>i<end)].map(p=>["biology-1","biology-2","chemistry-1","chemistry-2","physics-1","physics-2"][p]))),[tier,practical(21)],sciExtras),
overview("8465","science/gcse/science-8465","Double award with integrated science topics and four equally weighted exams.",[
p("paper-1","Paper 1: Life and environmental sciences",105,100,"25%","Topics 4.1–4.4, with greater emphasis on knowledge and application."),
p("paper-2","Paper 2: Life and environmental sciences",105,100,"25%","Topics 4.1–4.4, with most of the analysis, evaluation and required-practical work for these topics."),
p("paper-3","Paper 3: Physical sciences",105,100,"25%","Topics 4.5–4.8, with greater emphasis on knowledge and application."),
p("paper-4","Paper 4: Physical sciences",105,100,"25%","Topics 4.5–4.8, with most of the analysis, evaluation and required-practical work for these topics."),
],synergy.map((title,i)=>t("4."+String(i+1),title,i<4?["paper-1","paper-2"]:["paper-3","paper-4"])),[tier,practical(21),{label:"Key ideas",text:"Section 4.9 draws together ideas across the course; it is not an additional paper."}],sciExtras)],
};

courseOverviewsAqaGcse["gcse/english-language/aqa"]=[overview("8700","english/gcse/english-8700","Two equally weighted written exams, plus a compulsory separately reported Spoken Language endorsement. All exam reading texts are unseen.",[
p("paper-1","Paper 1: Creative reading and writing",105,80,"50%","Read one unseen fiction extract (40 marks) and write a description or narrative (40 marks).","8700/1"),
p("paper-2","Paper 2: Writers’ viewpoints and perspectives",105,80,"50%","Read two linked unseen sources, one non-fiction and one literary non-fiction (40 marks), then write to present a viewpoint (40 marks).","8700/2"),
],[t("1.1","Reading fiction",["paper-1"]),t("1.2","Description or narrative",["paper-1"]),t("2.1","Reading and comparing non-fiction viewpoints",["paper-2"]),t("2.2","Writing to present a viewpoint",["paper-2"])],[{label:"Spoken Language endorsement",text:"Give a presentation, respond to questions and feedback, and use spoken Standard English. Your teacher assesses it. The result is reported separately and contributes 0% of the GCSE grade."},{label:"Writing marks on each paper",text:"24 marks assess content and organisation; 16 marks assess technical accuracy."}],[["AQA assessment and Spoken Language criteria","scheme-of-assessment"]])];

courseOverviewsAqaGcse["gcse/english-literature/aqa"]=[overview("8702","english/gcse/english-8702","Two compulsory closed-book exams. Your school chooses set texts and a poetry cluster; unseen poetry is examined as well.",[
p("paper-1","Paper 1: Shakespeare and the 19th-century novel",105,64,"40%","Answer one question on your studied Shakespeare play and one on your studied novel, using each supplied extract and the wider text.","8702/1"),
p("paper-2","Paper 2: Modern texts and poetry",135,96,"60%","Write about your studied modern text, compare anthology poems, answer on one unseen poem and then compare it with a second unseen poem.","8702/2"),
],[t("1A","Shakespeare",["paper-1"]),t("1B","19th-century novel",["paper-1"]),t("2A","Modern prose or drama",["paper-2"]),t("2B","Anthology poetry",["paper-2"]),t("2C","Unseen poetry",["paper-2"])],[{label:"Closed book",text:"Do not bring your set texts or anthology into the exam. AQA supplies any extracts and named poems required by the paper."}],[["AQA set texts and poetry options","subject-content"]])];

const csTitles=["Fundamentals of algorithms","Programming","Fundamentals of data representation","Computer systems","Fundamentals of computer networks","Cyber security","Relational databases and SQL","Ethical, legal and environmental impacts of digital technology and privacy"];
courseOverviewsAqaGcse["gcse/computer-science/aqa"]=[overview("8525","computer-science/gcse/computer-science-8525","Two equally weighted written exams: one focused on algorithms and programming, the other on computing concepts and SQL.",[
p("paper-1","Paper 1: Computational thinking and programming skills",120,90,"50%","Trace code, solve problems, design algorithms and write, test or refine programs."),
p("paper-2","Paper 2: Computing concepts",105,90,"50%","Apply theoretical understanding of computing and SQL programming skills.","8525/2"),
],csTitles.map((title,i)=>t("3."+String(i+1),title,[i<2?"paper-1":"paper-2"])),[],[["AQA detailed programming and computing content","subject-content"]])];

const geo=overview("8035","geography/gcse/geography-8035","Three exams cover physical geography, human geography and applying geographical skills to issues and fieldwork.",[
p("paper-1","Paper 1: Living with the physical environment",90,88,"35%","Natural hazards, the living world and physical UK landscapes. Answer two landscape questions.","8035/1"),
p("paper-2","Paper 2: Challenges in the human environment",90,88,"35%","Urban issues, changing economies and resources. Answer the compulsory resources question and one resource option.","8035/2"),
p("paper-3","Paper 3: Geographical applications",90,76,"30%","Issue evaluation and fieldwork, using the advance resource booklet and knowledge of your own geographical enquiries.","8035/3"),
],[
t("3.1.1","The challenge of natural hazards",["paper-1"]),t("3.1.2","The living world",["paper-1"]),t("3.1.3","Physical landscapes in the UK",["paper-1"]),
t("3.2.1","Urban issues and challenges",["paper-2"]),t("3.2.2","The changing economic world",["paper-2"]),t("3.2.3","The challenge of resource management",["paper-2"]),
t("3.3.1","Issue evaluation",["paper-3"]),t("3.3.2","Fieldwork",["paper-3"]),t("3.4","Geographical skills",["paper-1","paper-2","paper-3"]),
],[{label:"Fieldwork",text:"Complete two enquiries in contrasting environments, each collecting primary data. Together they cover physical and human geography, and at least one addresses how these interact."},{label:"Pre-release material",text:"AQA makes the resource booklet available 12 weeks before Paper 3."}],[["AQA fieldwork and issue evaluation requirements","subject-content/geographical-applications"]]);
courseOverviewsAqaGcse["gcse/geography/aqa"]=[geo];

const gcseHistory=overview("8145","history/gcse/history-8145","Two written papers. Your school selects one option in each of the four sections, not every topic below.",[
p("paper-1","Paper 1: Understanding the modern world",120,84,"50%","One period study and one wider world depth study. Each section has 40 content marks, plus 4 spelling, punctuation and grammar marks for the paper."),
p("paper-2","Paper 2: Shaping the nation",120,84,"50%","One British thematic study and one British depth study including the historic environment. Each section has 40 content marks, plus 4 spelling, punctuation and grammar marks for the paper."),
],[t("1A","Period study",["paper-1"]),t("1B","Wider world depth study",["paper-1"]),t("2A","British thematic study",["paper-2"]),t("2B","British depth study and historic environment",["paper-2"])],[{label:"Exam entries",text:"Your school declares one option for each section. Both papers are taken in the same series. The historic environment belongs to the British depth study; check the site specified for your exam year."}],[["AQA detailed History content","subject-content"]]);
const hOpts=(label:string,intro:string,rows:[string,string][])=>({label,intro,choices:rows.map(([code,title])=>({code,title}))});
gcseHistory.options=[
hOpts("Paper 1A · Period studies","Choose one with your school.",[["AA","America: expansion and consolidation, 1840–1895"],["AB","Germany: democracy and dictatorship, 1890–1945"],["AC","Russia: Tsardom and communism, 1894–1945"],["AD","America: opportunity and inequality, 1920–1973"]]),
hOpts("Paper 1B · Wider world depth studies","Choose one with your school.",[["BA","Conflict and tension: First World War, 1894–1918"],["BB","Conflict and tension: the inter-war years, 1918–1939"],["BC","Conflict and tension between East and West, 1945–1972"],["BD","Conflict and tension in Asia, 1950–1975"],["BE","Conflict and tension in the Gulf and Afghanistan, 1990–2009"]]),
hOpts("Paper 2A · British thematic studies","Choose one with your school.",[["AA","Britain: health and the people, c.1000 to the present"],["AB","Britain: power and the people, c.1170 to the present"],["AC","Britain: migration, empires and the people, c.790 to the present"]]),
hOpts("Paper 2B · British depth studies","Choose one with your school.",[["BA","Norman England, c.1066–c.1100"],["BB","Medieval England: Edward I, 1272–1307"],["BC","Elizabethan England, c.1568–1603"],["BD","Restoration England, 1660–1685"]]),
];
courseOverviewsAqaGcse["gcse/history/aqa"]=[gcseHistory];
