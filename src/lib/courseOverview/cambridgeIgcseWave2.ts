import type { CourseOverviewVariant, OverviewAssessment } from "./model";
const b="https://www.cambridgeinternational.org/";
const paper=(id:string,label:string,minutes:number|undefined,marks:number,weight:string,summary:string):OverviewAssessment=>({id,label,minutes,marks,weight,summary});
const topic=(s:string,z:(i:number)=>string[])=>s.split("|").map((title,i)=>({number:String(i+1),title,assessedIn:z(i)}));
const grade=(i:number)=>i?"9–1":"A*–G";
const spec=(code:string,period:string,asset:string)=>[{label:`Cambridge official ${code} syllabus (${period})`,href:b+`Images/${asset}-syllabus.pdf`}];
const both=()=>["p1","p2"];
export const cambridgeIgcseWave2:Record<string,CourseOverviewVariant[]> = {
 "igcse/geography/cambridge":[["0460","718150-2027-2029"],["0976","718939-2027-2029"]].flatMap(([code,asset],i)=>[false,true].map(cw=>{
  const option=cw?"cw":"p4";
  return {id:`${code}-${option}`,name:`${grade(i)} · ${cw?"Coursework":"Written investigations"}`,code,summary:"For exams 2027–29. Take both geography exams and one fieldwork assessment route.",
   assessments:[
    paper("p1","Paper 1 · Physical Geography",105,75,"36%","Topics 1–5. Answer the compulsory question, then two of three."),
    paper("p2","Paper 2 · Human Geography",105,75,"36%","Topics 6–10. Answer the compulsory question, then two of three."),
    cw?paper(option,"Component 3 · Coursework",undefined,60,"28%","A teacher-set fieldwork assignment of 1,800–2,200 words, marked within the centre and moderated by Cambridge."):
       paper(option,"Paper 4 · Geographical Investigations",90,60,"28%","Two compulsory written investigation questions, using sources where supplied."),
   ],
   topics:[...topic("Changing river environments|Changing coastal environments|Changing ecosystems|Tectonic hazards|Climate change|Changing populations|Changing towns and cities|Development|Changing economies|Resource provision",j=>[j<5?"p1":"p2"]),{title:"Geographical enquiry and fieldwork",assessedIn:[option]}],
   requirements:[{label:"Fieldwork options",text:"Your centre chooses either coursework involving primary data collection or a written investigation assessment, not both."},{label:"Specific examples",text:"Prepare detailed examples of the kind required by the syllabus; your centre chooses suitable places or cases."}],sources:spec(code,"2027–29",asset),
  };
 })),
 "igcse/computer-science/cambridge":[["0478","697167-2026-2028","763431-2029-2031"],["0984","697248-2026-2028","763435-2029-2031"]].flatMap(([code,old,next],i)=>[false,true].map(future=>{
  const period=future?"2029–31":"2026–28";
  return {id:`${code}-${future?2029:2026}`,name:`${grade(i)} · ${period}`,code,summary:`For exams ${period}. Take both compulsory written papers.`,
   assessments:[
    paper("p1",future?"Paper 1 · Computer Systems and Logic":"Paper 1 · Computer Systems",105,75,"50%",future?"Short-answer and structured questions on topics 1–8.":"Compulsory short-answer and structured questions on topics 1–6."),
    paper("p2",future?"Paper 2 · Algorithms and Programming":"Paper 2 · Algorithms, Programming and Logic",105,75,"50%",future?"Short-answer and structured questions on topics 8–11. Assessed programming uses Python 3.10 or later.":"Topics 7–10, including a scenario-based problem."),
   ],
   topics:future?topic("Data representation and logic gates|Logic circuits and hardware|Data transmission and networking|Data integrity and cybersecurity|Software|Automated systems and robotics|Emerging technologies|Programming fundamentals|Algorithm design|Further programming and testing|Databases and SQL",j=>j===7?both():[j<7?"p1":"p2"]):topic("Data representation|Data transmission|Hardware|Software|The internet and its uses|Automated and emerging technologies|Algorithm design and problem-solving|Programming|Databases|Boolean logic",j=>[j<6?"p1":"p2"]),
   requirements:[{label:"Programming practice",text:future?"For the revised written assessments, use Python 3.10 or later where required. Practise writing and testing programs in class.":"Use the published pseudocode conventions and practise writing, testing and debugging programs. No coursework."}],
   sources:spec(code,period,future?next:old),
  };
 })),
 "igcse/economics/cambridge":[["0455","718148-2027-2029"],["0987","718202-2027-2029"]].map(([code,asset],i)=>({
  id:code,name:grade(i),code,summary:"For exams 2027–29. Both written papers are compulsory and cover the complete syllabus.",
  assessments:[paper("p1","Paper 1 · Multiple Choice",60,40,"30%","Answer all 40 questions."),paper("p2","Paper 2 · Structured Questions",120,80,"70%","Answer the compulsory source question, then three out of four in Section B.")],
  topics:topic("The basic economic problem|The allocation of resources|Microeconomic decision-makers|Government and the macroeconomy|Economic development|International trade and globalisation",both),
  requirements:[{label:"Question options",text:"Paper 2 gives a choice of questions within Section B, not permission to omit syllabus topics."}],sources:spec(code,"2027–29",asset),
 })),
 "igcse/business/cambridge":[["0264","718123-2027-2029"],["0774","718158-2027-2029"]].map(([code,asset],i)=>({
  id:code,name:grade(i),code,summary:"For exams 2027–29. This Business syllabus replaces Business Studies 0450/0986 after November 2026.",
  assessments:[paper("p1","Paper 1 · Short Answer and Data Response",90,80,"50%","Short answers and structured data responses."),paper("p2","Paper 2 · Case Study",90,80,"50%","Structured questions based on the supplied case study.")],
  topics:topic("Understanding business activity|People in business|Marketing|Operations management|Financial information and decisions|External influences on business activity",both),
  requirements:[{label:"Assessment route",text:"Both papers are compulsory; no coursework."}],sources:spec(code,"2027–29",asset),
 })),
};
