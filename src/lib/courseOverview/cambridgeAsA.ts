import type { CourseOverviewVariant } from "./model";
const base="https://www.cambridgeinternational.org/";
const source=(slug:string,code:string,period:string,asset:string)=>[{label:"Cambridge qualification page",href:base+`programmes-and-qualifications/cambridge-international-as-and-a-level-${slug}-${code}/`},{label:`Cambridge specification (${period})`,href:base+`Images/${asset}-syllabus.pdf`}];
const sci=[
 ["biology","Biology","9700","664560-2025-2027",11,"Cell structure|Biological molecules|Enzymes|Cell membranes and transport|Mitotic cell cycle|Nucleic acids and protein synthesis|Transport in plants|Transport in mammals|Gas exchange|Infectious diseases|Immunity|Energy and respiration|Photosynthesis|Homeostasis|Control and coordination|Inheritance|Selection and evolution|Classification, biodiversity and conservation|Genetic technology"],
 ["chemistry","Chemistry","9701","664563-2025-2027",22,"Atomic structure|Atoms, molecules and stoichiometry|Chemical bonding|States of matter|Chemical energetics|Electrochemistry|Equilibria|Reaction kinetics|The periodic table and periodicity|Group 2|Group 17|Nitrogen and sulfur|AS organic chemistry introduction|Hydrocarbons|Halogen compounds|Hydroxy compounds|Carbonyl compounds|Carboxylic acids and derivatives|Nitrogen compounds|Polymerisation|Organic synthesis|Analytical techniques|A Level energetics|A Level electrochemistry|A Level equilibria|A Level kinetics|A Level Group 2|Transition elements|A Level organic chemistry introduction|A Level hydrocarbons|A Level halogen compounds|A Level hydroxy compounds|A Level carbonyl compounds|A Level carboxylic acids and derivatives|A Level nitrogen compounds|A Level polymerisation|A Level organic synthesis|A Level analytical techniques"],
 ["physics","Physics","9702","664565-2025-2027",11,"Physical quantities and units|Kinematics|Dynamics|Forces, density and pressure|Work, energy and power|Deformation of solids|Waves|Superposition|Electricity|DC circuits|Particle physics|Motion in a circle|Gravitational fields|Temperature|Ideal gases|Thermodynamics|Oscillations|Electric fields|Capacitance|Magnetic fields|Alternating currents|Quantum physics|Nuclear physics|Medical physics|Astronomy and cosmology"],
] as const;
export const cambridgeAsA:Record<string,CourseOverviewVariant[]>={};
for(const [slug,name,code,asset,split,topics] of sci)for(const as of [true,false]){
 const parts=[
  ["Multiple choice",75,40,"31%","15.5%","40 questions on AS subject content."],
  ["AS structured questions",75,60,"46%","23%","Structured questions on AS subject content."],
  ["Advanced practical skills",120,40,"23%","11.5%","Timetabled hands-on practical assessment."],
  ["A Level structured questions",120,100,"","38.5%","Structured questions on the A Level content; AS knowledge is assumed."],
  ["Planning, analysis and evaluation",75,30,"","11.5%","Written assessment of practical planning and data. No apparatus is used."],
 ] as const;
 cambridgeAsA[`${as?"as-level":"a-level"}/${slug}/cambridge`]=[{id:as?"as":"a",name,code,summary:as?"For exams 2025–27. Take Papers 1–3 in the same series.":"For exams 2025–27. Take all five papers at once or carry eligible AS marks for Papers 1–3 forward and sit Papers 4–5 later.",
  assessments:parts.slice(0,as?3:5).map(([label,minutes,marks,sw,aw,summary],i)=>({id:"p"+(i+1),label:`Paper ${i+1} · ${label}`,minutes,marks,weight:as?sw:aw,summary})),
  topics:topics.split("|").slice(0,as?split:undefined).map((title,i)=>({number:String(i+1),title,assessedIn:i<split?["p1","p2"]:["p4"],...(!as&&i<split?{note:"AS knowledge can be assumed in Paper 4."}:{})})),
  topicNote:"Topic labels show the principal written content paper. Practical assessments test skills in syllabus contexts.",
  requirements:[{label:"Practical assessment",text:as?"Paper 3 is an externally marked practical exam. There is no coursework.":"Paper 3 is a practical exam. Paper 5 tests investigation skills in writing. There is no coursework."}],sources:source(slug,code,"2025–27",asset),
 }];
}
const maths=[
 ["Pure Mathematics 1",110,75,60,30,"Quadratics|Functions|Coordinate geometry|Circular measure|Trigonometry|Series|Differentiation|Integration"],
 ["Pure Mathematics 2",75,50,40,0,"Algebra|Logarithmic and exponential functions|Trigonometry|Differentiation|Integration|Numerical solution of equations"],
 ["Pure Mathematics 3",110,75,0,30,"Algebra|Logarithmic and exponential functions|Trigonometry|Differentiation|Integration|Numerical solution of equations|Vectors|Differential equations|Complex numbers"],
 ["Mechanics",75,50,40,20,"Forces and equilibrium|Straight-line kinematics|Momentum|Newton’s laws of motion|Energy, work and power"],
 ["Probability and Statistics 1",75,50,40,20,"Data representation|Permutations and combinations|Probability|Discrete random variables|Normal distribution"],
 ["Probability and Statistics 2",75,50,0,20,"Poisson distribution|Linear combinations of random variables|Continuous random variables|Sampling and estimation|Hypothesis tests"],
] as const;
const further=[
 ["Further Pure Mathematics 1",120,75,60,30,"Polynomial roots|Rational functions and graphs|Summation of series|Matrices|Polar coordinates|Vectors|Proof by induction"],
 ["Further Pure Mathematics 2",120,75,0,30,"Hyperbolic functions|Matrices|Differentiation|Integration|Complex numbers|Differential equations"],
 ["Further Mechanics",90,50,40,20,"Projectile motion|Rigid body equilibrium|Circular motion|Hooke’s law|Motion under a variable force|Momentum"],
 ["Further Probability and Statistics",90,50,40,20,"Continuous random variables|Inference with normal and t distributions|Chi-squared tests|Non-parametric tests|Probability generating functions"],
] as const;
function mathematics(isFurther:boolean,as:boolean,name:string,papers:number[],path:string):CourseOverviewVariant{
 const code=isFurther?"9231":"9709", book=isFurther?further:maths;
 return {id:papers.join(""),name,code,summary:"For exams 2026–27. "+path,
  assessments:papers.map(n=>{const [label,minutes,marks,asWeight,aWeight]=book[n-1];return {id:"p"+n,label:`Paper ${n} · ${label}`,minutes,marks,weight:`${as?asWeight:aWeight}%`,summary:"Structured questions. Answer all questions."}}),
  topics:papers.map(n=>({title:book[n-1][0],assessedIn:["p"+n],subtopics:book[n-1][5].split("|")})),
  topicNote:"The list shows the principal topic coverage. Earlier mathematical work may be assumed where the syllabus specifies.",
  requirements:[{label:"Calculators",text:"Bring a standard scientific calculator. Graphical or symbolic-algebra calculators are not allowed."},{label:"Coursework",text:"All components are externally assessed written examinations. No coursework."}],
  sources:source(isFurther?"mathematics-further":"mathematics",code,"2026–27",isFurther?"697357-2026-2027":"697427-2026-2027"),
 };
}
cambridgeAsA["as-level/mathematics/cambridge"]=[
 mathematics(false,true,"Pure Mathematics only",[1,2],"Paper 1 plus Paper 2 is an AS-only pathway and cannot lead to staged A Level entry."),
 mathematics(false,true,"Pure Maths and Mechanics",[1,4],"Take Papers 1 and 4. To stage into the full mechanics route, complete Papers 3 and 5 later."),
 mathematics(false,true,"Pure Maths and Statistics",[1,5],"Take Papers 1 and 5. To stage into A Level, later take Paper 3 plus either Paper 4 or Paper 6."),
];
cambridgeAsA["a-level/mathematics/cambridge"]=[
 mathematics(false,false,"Mechanics and Statistics",[1,3,4,5],"Take all four papers together or stage as Papers 1+4 then 3+5, or 1+5 then 3+4."),
 mathematics(false,false,"Statistics",[1,3,5,6],"Take all four papers together or stage as Papers 1+5 then 3+6. Paper 6 assumes Paper 5 knowledge."),
];
cambridgeAsA["as-level/further-mathematics/cambridge"]=[
 mathematics(true,true,"Further Mechanics",[1,3],"Take Papers 1 and 3. Further Mechanics builds on the Mathematics mechanics component."),
 mathematics(true,true,"Further Probability and Statistics",[1,4],"Take Papers 1 and 4. Further Statistics builds on the Mathematics statistics components."),
];
cambridgeAsA["a-level/further-mathematics/cambridge"]=[
 mathematics(true,false,"Further Mathematics",[1,2,3,4],"All four papers are compulsory. Take them together, or start with AS Papers 1+3 or 1+4 and take the remaining two under the carry-forward rules."),
];
