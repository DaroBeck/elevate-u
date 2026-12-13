import type { CourseOverviewVariant, OverviewAssessment, OverviewTopic } from "./model";
const ocr = "https://www.ocr.org.uk/";
const pearson = "https://qualifications.pearson.com/";
const ocrLinks = (path: string, spec: string) => [
  { label: "Cambridge OCR assessment overview", href: ocr + "qualifications/" + path + "/specification-at-a-glance/" },
  { label: "Official specification PDF", href: ocr + "Images/" + spec + ".pdf" },
];
const paper = (id: string, label: string, code: string, minutes: number, marks: number, weight: string, summary: string): OverviewAssessment =>
  ({id, label, code, minutes, marks, weight, summary});
const topic = (title: string, assessedIn: string[], subtopics?: string[], number?: string): OverviewTopic =>
  ({title, assessedIn, subtopics, number});
const pick = (choices: string[], start=1) => choices.map((title,i)=>({title,code:String(i+start)}));
const classicUpdate = {label:"OCR specification and set-text cycle updates",href:ocr+"administration/support-and-tools/subject-updates/latin-classical-greek-spec-updates-760211/"};

const ancient: CourseOverviewVariant = {
  id:"j198", name:"OCR GCSE Ancient History", code:"J198",
  summary:"Two equally weighted papers, with a compulsory period study and a choice of depth study on each.",
  assessments:[
    paper("greece","Greece and Persia","J198/01",120,105,"50%","The Persian Empire period study and one chosen Greek depth study. Includes 5 spelling, punctuation and grammar marks."),
    paper("rome","Rome and its neighbours","J198/02",120,105,"50%","Rome’s kings and early Republic plus one chosen depth study. Includes 5 spelling, punctuation and grammar marks."),
  ],
  topics:[
    topic("The Persian Empire, 559–465 BC",["greece"],["Cyrus the Great","Cambyses II","Darius I","Xerxes I"]),
    topic("Greek depth study",["greece"]),
    topic("Rome: foundation, kings and early Republic, 753–440 BC",["rome"]),
    topic("Roman depth study",["rome"]),
  ],
  options:[
    {label:"Greece and Persia · depth study",intro:"Study one alongside the Persian Empire.",choices:pick(["From Tyranny to Democracy, 546–483 BC","Athens in the Age of Pericles, 462–429 BC","Alexander the Great, 356–323 BC"])},
    {label:"Rome and its neighbours · depth study",intro:"Study one alongside early Rome.",choices:pick(["Hannibal and the Second Punic War, 218–201 BC","Cleopatra: Rome and Egypt, 69–30 BC","Britannia: from conquest to province, AD 43–c.84"])},
  ],
  requirements:[{label:"Sources and evidence",text:"Use ancient evidence, including the prescribed sources for your chosen depth studies. Both papers are written exams, with no coursework."}],
  sources:ocrLinks("gcse/ancient-history-j198-from-2017","313533-specification-accredited-gcse-ancient-history-j198"),
};
const classical: CourseOverviewVariant = {
  id:"j199", name:"OCR GCSE Classical Civilisation", code:"J199",
  summary:"Two equally weighted written papers. Choose one theme and one literature-and-culture component.",
  assessments:[
    paper("theme","Thematic study","J199/11 or 12",90,90,"50%","Compare Greece and Rome using literary and visual or material evidence."),
    paper("lit","Literature and culture","J199/21, 22 or 23",90,90,"50%","Study a cultural topic in depth alongside its related literature."),
  ],
  topics:[
    topic("Myth and religion",["theme"],["Gods and heroes","Temples and worship","Festivals","Myths and the underworld"],"11"),
    topic("Women in the ancient world",["theme"],["Representations of women","Daily life and religious roles","Women in Greek and Roman society"],"12"),
    topic("The Homeric world",["lit"],["The Mycenaean world","Homer’s Odyssey"],"21"),
    topic("Roman city life",["lit"],["Housing and public life","Entertainment","Roman writers"],"22"),
    topic("War and warfare",["lit"],["Greek and Roman military practice","War in ancient literature"],"23"),
  ],
  options:[
    {label:"Group 1",intro:"Choose one thematic study.",choices:pick(["Myth and religion","Women in the ancient world"],11)},
    {label:"Group 2",intro:"Choose one literature and culture study.",choices:pick(["The Homeric world","Roman city life","War and warfare"],21)},
  ],
  requirements:[{label:"Assessment route",text:"Any one choice from each group forms the full course. No translation exam or coursework is required; the prescribed texts are studied in translation."}],
  sources:ocrLinks("gcse/classical-civilisation-j199-from-2017","315240-specification-accredited-gcse-classical-civilisation-j199"),
};
function gcseLanguage(greek: boolean, old=false): CourseOverviewVariant {
  const title=greek?"Classical Greek":"Latin";
  const code=greek?"J292":"J282";
  const qualificationPath=greek?"gcse/classical-greek-j292-from-2016":"gcse/latin-j282-from-2016";
  const texts=["Prose literature A","Prose literature B","Verse literature A","Verse literature B","Literature and culture"];
  return {
    id:greek?(old?"greek-through-2027":"greek-from-2028"):"latin-j282",
    name:`OCR GCSE ${title}${greek?(old?" · assessment through 2027":" · revised language paper from 2028"):""}`,code,
    summary:"Three written examinations: one compulsory language paper and two selected papers.",
    assessments:[
      paper("lang","Language",code+"/01",90,100,"50%","Translate and interpret unseen language. Use the defined vocabulary and prescribed grammar for the correct exam specification."),
      ...texts.map((name,i)=>paper("opt"+i,name,code+"/0"+(i+2),60,50,"25% if chosen",i<4?"Study the prescribed literature for your examination session.":"Study two cultural themes through prescribed and additional ancient sources.")),
    ],
    topics:[
      topic("Vocabulary, syntax and morphology",["lang"]),
      topic("Unseen comprehension and translation",["lang"]),
      ...texts.map((t,i)=>topic(t,["opt"+i])),
    ],
    options:[{label:"Optional papers",intro:"Choose any two of these five components. Check the set text cycle for your exam year.",choices:pick(texts,2)}],
    requirements:[
      {label:"Set texts",text:"The specification lists the choices by examination cycle. The prose and verse papers each cover around 110–120 lines of prescribed text."},
      ...(greek?[{label:"Choose your edition",text:old?"Students taking exams through summer 2027 use the older defined vocabulary and grammar materials.":"The updated language requirements apply to first assessment in summer 2028. Use OCR’s updated vocabulary and grammar lists."}]:[]),
    ],
    sources:[...ocrLinks(qualificationPath,greek?(old?"758985-old-classical-greek-specification-final-assessment-summer-2027":"220700-specification-accredited-gcse-classical-greek-j292"):"220702-specification-accredited-gcse-latin-j282"),classicUpdate],
  };
}

const citizenOcr: CourseOverviewVariant = {
  id:"j270",name:"OCR GCSE Citizenship Studies",code:"J270",
  summary:"Three written papers, one of which assesses a citizenship action you have carried out.",
  assessments:[
    paper("p1","Citizenship in perspective","J270/01",50,50,"25%","Sections 1–3: rights and law, government, and the UK in the wider world."),
    paper("p2","Citizenship in action","J270/02",105,100,"50%","Sections 1, 2 and 4, including evidence and evaluation of your practical citizenship action."),
    paper("p3","Our rights, our society, our world","J270/03",60,50,"25%","Sections 1 and 3, with a focus on rights, diversity and the UK's wider relationships."),
  ],
  topics:[
    topic("Rights, the law and the legal system in England and Wales",["p1","p2","p3"],["Rights and responsibilities","Legal system"],"1"),
    topic("Democracy and government",["p1","p2"],["Voting and elections","Government and the constitution","Economy and finance","Media, participation and politics beyond the UK"],"2"),
    topic("The UK and the wider world",["p1","p3"],["Identities and diversity","International relationships"],"3"),
    topic("Citizenship action",["p2"],["Research a real concern","Plan, carry out and evaluate action"],"4"),
  ],
  requirements:[{label:"Practical action",text:"Complete a real citizenship activity and retain evidence. The action is assessed through Paper 2 rather than a separately graded coursework submission."}],
  sources:ocrLinks("gcse/citizenship-studies-j270-from-2016","234735-specification-accredited-gcse-citizenship-studies-j270"),
};
const citizenPearson: CourseOverviewVariant = {
  id:"1cs0",name:"Pearson Edexcel GCSE Citizenship Studies",code:"1CS0",
  summary:"Two equally weighted written exams. Carry out a real citizenship action as part of the course.",
  assessments:[
    paper("p1","Paper 1","1CS0/01",105,80,"50%","Themes A–C, including extended responses that connect material across them."),
    paper("p2","Paper 2","1CS0/02",105,80,"50%","Themes D and E, with a synoptic question that links power and influence to one of Themes A–C."),
  ],
  topics:[
    topic("Living together in the UK",["p1","p2"],["Identity, diversity and migration","Community and rights"],"A"),
    topic("Democracy at work in the UK",["p1","p2"],["Elections and representation","Parliament and government"],"B"),
    topic("Law and justice",["p1","p2"],["Civil and criminal law","Courts, crime and justice"],"C"),
    topic("Power and influence",["p2"],["Citizen participation and campaigns","Media and global institutions"],"D"),
    topic("Taking citizenship action",["p2"],["Investigate an issue","Plan, take and evaluate action"],"E"),
  ],
  topicNote:"Paper 2 can link Theme D to one of Themes A–C; those three themes are principally assessed on Paper 1.",
  requirements:[{label:"Active citizenship",text:"Investigate a real issue and take action. Questions on research, contributions and impact form part of Paper 2; there is no separately graded coursework."}],
  sources:[
    {label:"Pearson subject page",href:pearson+"en/qualifications/edexcel-gcses/citizenship-studies-2016.html"},
    {label:"Official specification PDF",href:pearson+"content/dam/pdf/GCSE/Citizenship%20Studies/2016/Specification%20and%20sample%20assessments/specification-gcse-l1-l2-in-citizenship.pdf"},
  ],
};
const psychNames=["Development","Memory","Psychological problems","The brain and neuropsychology","Social influence"];
const psychOptional=["Criminal psychology","The self","Perception","Sleep and dreaming","Language, thought and communication"];
const psychology: CourseOverviewVariant = {
  id:"1ps0",name:"Pearson Edexcel GCSE Psychology",code:"1PS0",
  summary:"Two written papers. Paper 1 has five compulsory subject topics; Paper 2 combines research methods and two chosen topics.",
  assessments:[
    paper("p1","Paper 1 · Compulsory topics","1PS0/01",105,98,"55%","Answer all sections, including the five compulsory topics and questions that can draw on knowledge of investigations."),
    paper("p2","Paper 2 · Research methods and options","1PS0/02",80,79,"45%","Answer all of the research methods section and two of the optional topic sections."),
  ],
  topics:[
    ...psychNames.map((name,i)=>topic(name,["p1"],undefined,String(i+1))),
    ...psychOptional.map((name,i)=>topic(name,["p2"],undefined,String(i+6))),
    topic("Research methods",["p1","p2"],["Study design, variables and sampling","Ethics and evaluation","Quantitative and qualitative data"],"11"),
  ],
  options:[{label:"Paper 2 optional topics",intro:"Study and answer questions on two of these five topics.",choices:pick(psychOptional,6)}],
  requirements:[{label:"Research methods",text:"Research methods are compulsory and can be tested using the contexts of the five Paper 1 topics. There is no coursework assessment."}],
  sources:[
    {label:"Pearson subject page",href:pearson+"en/qualifications/edexcel-gcses/psychology-2017.html"},
    {label:"Official specification PDF",href:pearson+"content/dam/pdf/GCSE/Psychology/2017/Specification%20and%20sample%20assessments/gcse-psychology-specification.pdf"},
  ],
};

export const ukClassicsCitizenship: Record<string,CourseOverviewVariant[]> = {
  "gcse/ancient-history/ocr":[ancient], "gcse/classical-civilisation/ocr":[classical],
  "gcse/classical-greek/ocr":[gcseLanguage(true,true),gcseLanguage(true)],
  "gcse/latin/ocr":[gcseLanguage(false)],
  "gcse/citizenship-studies/ocr":[citizenOcr], "gcse/citizenship-studies/edexcel":[citizenPearson],
  "gcse/psychology/edexcel":[psychology],
};

function sixthClassics(greek: boolean, as: boolean): CourseOverviewVariant {
  const title=greek?"Classical Greek":"Latin";
  const code=greek?(as?"H044":"H444"):(as?"H043":"H443");
  const slug=greek?"classical-greek-h044-h444-from-2016":"latin-h043-h443-from-2016";
  const spec=greek?(as?"220705-specification-accredited-as-level-gce-classical-greek-h044":"220709-specification-accredited-a-level-gce-classical-greek-h444")
    :(as?"220719-specification-accredited-as-level-gce-latin-h043":"220734-specification-accredited-a-level-gce-latin-h443");
  return {
    id:code.toLowerCase(),name:`OCR ${as?"AS":"A Level"} ${title}`,code,
    summary:as?"Two written papers, covering language and set literature. This is the standalone AS qualification.":"Four compulsory papers: unseen translation, composition or comprehension, prose literature and verse literature.",
    assessments:as?[
      paper("lang","Language",code+"/01",90,80,"50%","Work with unseen language using the defined vocabulary and prescribed grammar."),
      paper("lit","Literature",code+"/02",120,80,"50%","Translate and analyse passages from one prose and one verse set text and explain their wider context."),
    ]:[
      paper("lang","Unseen translation",code+"/01",105,100,"33%","Translate unseen prose and verse into English and scan the specified verse lines."),
      paper("compose","Prose composition or comprehension",code+"/02",75,50,"17%","Either translate an English prose passage into the classical language or answer comprehension, translation and grammar questions on unseen prose."),
      paper("prose","Prose literature",code+"/03",120,75,"25%","Study one prose text from each of groups 1 and 2, with additional reading in translation."),
      paper("verse","Verse literature",code+"/04",120,75,"25%","Study one verse text from each of groups 3 and 4, with additional reading in translation."),
    ],
    topics:as?[
      topic("Defined vocabulary, syntax and accidence",["lang"]),
      topic("Reading and translation of unseen language",["lang"]),
      topic("Prose set text and contextual reading",["lit"]),
      topic("Verse set text and contextual reading",["lit"]),
    ]:[
      topic("Unprepared prose and verse and metre",["lang"]),
      topic("Syntax, accidence and production of prose",["lang","compose"]),
      topic("Prose set texts: groups 1 and 2",["prose"]),
      topic("Verse set texts: groups 3 and 4",["verse"]),
    ],
    options:as?undefined:[{label:"Paper 2 route",intro:"Answer one assessment route within Paper 2, not two separate papers.",choices:pick(["Prose composition","Comprehension, translation and grammar"])}],
    requirements:[
      {label:"Session-specific texts",text:as?"Study one prose and one verse selection from the correct published list. OCR has extended the fifth-cycle set texts through the final June 2028 AS assessment.":"Study four texts from the correct published choices, one per group. OCR has extended the fifth cycle to 2027–2029; use the specification for the relevant year."},
      {label:"Assessment",text:"There is no coursework. Exam papers use the language and literature requirements for the specific qualification and sitting."},
    ],
    sources:[...ocrLinks("as-and-a-level/"+slug,spec),classicUpdate],
  };
}
ukClassicsCitizenship["as-level/latin/ocr"]=[sixthClassics(false,true)];
ukClassicsCitizenship["a-level/latin/ocr"]=[sixthClassics(false,false)];
ukClassicsCitizenship["as-level/classical-greek/ocr"]=[sixthClassics(true,true)];
ukClassicsCitizenship["a-level/classical-greek/ocr"]=[sixthClassics(true,false)];
