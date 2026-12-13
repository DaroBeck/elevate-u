import { findIbNamedLanguage, officialIbSubjectList } from "../ibLanguageRoutes";
import type { CourseOverviewVariant, OverviewAssessment, OverviewTopic } from "./model";
const web="https://www.ibo.org/programmes/diploma-programme/curriculum/";
const root="https://www.ibo.org/";
const briefs=root+"contentassets/5895a05412144fe890312bad52b17044/";
const guides=root+"globalassets/new-structure/university-admission/pdfs/subject-guides/";
const update=root+"university-admission/latest-curriculum-updates/";
const familyInfo={
  "language-a-literature": ["Language A: Literature","language-and-literature/language-a-literature/",guides+"language-a-literature-guide.pdf"],
  "language-a-language-and-literature": ["Language A: Language and Literature","language-and-literature/language-a-language-and-literature/",guides+"language-a-language-and-literature-first-assessment-2026.pdf"],
  "language-b": ["Language B","language-acquisition/language-b/",briefs+"lang-b-2018-en.pdf"],
  "language-ab-initio": ["Language ab initio","language-acquisition/language-ab-initio/",briefs+"lang-ab-initio-2018-en.pdf"],
  "classical-languages": ["Classical Languages","language-acquisition/classical-languages/",root+"globalassets/new-structure/programmes/dp/pdfs/classical-language-sl-hl-en.pdf"],
} as const;
type Family=keyof typeof familyInfo;
function a(id:string,label:string,weight:string,summary:string,minutes?:number,marks?:number):OverviewAssessment{return {id,label,weight,summary,minutes,marks}}
function t(title:string,assessedIn:string[],subtopics?:string[],note?:string):OverviewTopic{return {title,assessedIn,subtopics,note}}
function lookupFamily(slug:string,level:"sl"|"hl"):Family|undefined {
 const lang=findIbNamedLanguage(slug);
 if(lang)return lang.levels.includes(level)?lang.sharedGuide:undefined;
 if(Object.hasOwn(familyInfo,slug) && !(level==="hl" && slug==="language-ab-initio"))return slug as Family;
}
export function getIbLanguageOverview(slug:string,level:string):CourseOverviewVariant[]|undefined {
 if(level!=="sl"&&level!=="hl")return;
 const family=lookupFamily(slug,level);
 if(!family)return;
 const hl=level==="hl", [name,page,guide]=familyInfo[family], named=findIbNamedLanguage(slug);
 const sources=[{label:"IB subject page",href:web+page},{label:"IB shared specification or subject brief",href:guide},...(named?[{label:"IB list of available languages and levels",href:officialIbSubjectList}]:[])];
 const base={id:level,name:named?.name??name,code:`IB DP · ${level.toUpperCase()}`,sources};
 if(family==="language-a-literature"||family==="language-a-language-and-literature"){
   const lang=family==="language-a-language-and-literature";
   const ids=["p1","p2","oral",...(hl?["essay"]:[])];
   return [{...base,
    summary:`Two written papers and an individual oral${hl?", plus the externally assessed HL essay":""}. ${lang?"Study both literary works and non-literary texts.":"Study literary works, including literature in translation."}`,
    assessments:[
      a("p1",lang?"Paper 1 · Guided textual analysis":"Paper 1 · Guided literary analysis","35%",`Analyse ${hl?"both unseen selections":"one of two unseen selections"}; ${lang?"the texts are non-literary.":"the passages are from different literary forms."}`,hl?135:75,hl?40:20),
      a("p2","Paper 2 · Comparative essay",hl?"25%":"35%","Choose one question and compare two studied literary works.",105,lang?25:undefined),
      ...(hl?[a("essay","HL essay","20%",lang?"Submit a 1,200–1,500 word essay on a literary work or a non-literary body of work.":"Submit a 1,200–1,500 word essay on one literary work studied.",undefined,20)]:[]),
      a("oral","Individual oral",hl?"20%":"30%",`Discuss a global issue using ${lang?"one literary work and one non-literary body of work":"one work written originally in the language and one studied in translation"}. Ten minutes of presentation, then five minutes of questions.`,15,40),
    ],
    topicNote:"The areas of exploration run through the course. Assessments test the specified text types and skills, not a fixed paper-by-theme split.",
    topics:[
      t("Readers, writers and texts",ids,["How meaning is made","Audience, purpose and interpretation"]),
      t("Time and space",ids,["Cultural and historical context","Texts across places and periods"]),
      t("Intertextuality",ids,["Connections between texts","Comparing different readings and perspectives"]),
    ],
    requirements:[{label:"Text selection",text:lang?`Study at least ${hl?"six":"four"} literary works alongside non-literary bodies of work. Your school selects the texts under IB rules.`:`Study ${hl?"13":"nine"} literary works under the IB selection requirements. Your school chooses the texts for your course.`},{label:"Internal assessment",text:"Your teacher assesses the oral and IB moderates it externally. School-supported self-taught literature has its own arrangements and is not covered by this overview."}],
   }];
 }
 if(family==="classical-languages"){
   return [{...base,
    summary:`Two written papers and a research dossier${hl?", plus an original composition in the classical language":""}.`,
    assessments:[
      a("p1","Paper 1 · Unseen text",hl?"30%":"35%",hl?"Comprehension, translation and guided analysis across two unseen extracts.":"Comprehension and translation based on one unseen extract.",hl?120:90),
      a("p2","Paper 2 · Prescribed core text",hl?"30%":"35%","Short responses to a prescribed extract and a longer answer to a prompt.",90),
      ...(hl?[a("composition","HL original composition","20%","Write original Latin or Classical Greek prose, informed by research, and submit a rationale (up to ten entries).")]:[]),
      a("dossier","Research dossier",hl?"20%":"30%","Present an annotated set of seven to nine primary sources, with a further source that introduces the inquiry."),
    ],
    topics:[
      t("Reading and understanding the classical language",["p1","p2"],["Translation and comprehension","Literary style and interpretation"]),
      t("Readers, writers and texts",["p2",...(hl?["composition"]:[])],["Prescribed core text","Differences between authors, forms and genres"]),
      t("Time, space and culture",["p2","dossier"],["Historical and cultural context","Comparing classical sources","Independent inquiry"]),
    ],
    requirements:[{label:"Prescribed material",text:"The guide sets prescribed core texts. Check the list for your language and exam session."},{label:"Dossier and composition",text:hl?"Complete the research dossier and submit your original composition with its rationale.":"Complete the research dossier; there is no HL composition at Standard Level."}],
   }];
 }
 const beginner=family==="language-ab-initio";
 const oral=beginner?"Speak about a visual stimulus and respond to your teacher’s questions.":hl?"Discuss an extract from a literary work studied and respond to wider questions.":"Use a visual stimulus and respond to your teacher’s questions.";
 return [{...base,
  summary:`Two external written/listening assessments and one internal oral. ${beginner?"This beginner course is available at SL only.":"This course is for students who already have some experience of the language."} This overview covers assessment through 2028; see the separate IB update for first assessment in 2029.`,
  assessments:[
    a("p1","Paper 1 · Writing","25%",beginner?"Complete two written tasks, each from a choice of three.":"Complete one written task from a choice of three.",beginner?60:hl?90:75,30),
    a("p2","Paper 2 · Listening and reading","50%","Separate listening and reading parts, each worth 25% of the final result.",hl?120:105,65),
    a("oral","Individual oral","25%",oral,undefined,30),
  ],
  topicNote:"The five themes provide contexts for reading, writing, listening and speaking. The IB does not allocate one theme to a particular paper.",
  topics:[
    t("Identities",["p1","p2","oral"],["Personal attributes","Health and wellbeing","Language and identity"]),
    t("Experiences",["p1","p2","oral"],["Daily life and leisure","Travel and life events","Culture and traditions"]),
    t("Human ingenuity",["p1","p2","oral"],["Media and communication","Technology","Creativity"]),
    t("Social organisation",["p1","p2","oral"],["Relationships","Education and work","Community"]),
    t("Sharing the planet",["p1","p2","oral"],["Environment","Global issues","Individual and collective choices"]),
  ],
  requirements:[{label:"Oral assessment",text:oral+" Your teacher marks the oral and the IB moderates it."},...(hl?[{label:"Literary study at Higher Level",text:"Study two works originally written in the language. The Higher Level oral starts from an extract from a work you have studied."}]:[])],
  sources:[...sources,{label:"IB curriculum update for first assessment in 2029",href:update+(beginner?"language-ab-initio-updates/":"language-b-updates/")}],
 }];
}
