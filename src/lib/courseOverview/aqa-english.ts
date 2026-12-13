import type { CourseOverviewVariant as V, OverviewAssessment as A, OverviewTopic as T } from "./model";
const p=(id:string,label:string,minutes:number|undefined,marks:number,weight:string,summary:string):A=>({id,label,minutes,marks,weight,summary});
const t=(number:string,title:string,...assessedIn:string[]):T=>({number,title,assessedIn});
const opt=(label:string,choices:[string,string][])=>({label,intro:"Check which option your centre teaches.",choices:choices.map(([code,title])=>({code,title}))});
function v(level:"as-level"|"a-level",code:string,name:string,summary:string,assessments:A[],topics:T[],requirements:V["requirements"],options?:V["options"]):V{
 const base="https://www.aqa.org.uk/subjects/english/"+level+"/english-"+code+"/specification/";
 return {id:"aqa-"+code, code, name:"AQA "+(level==="as-level"?"AS ":"A Level ")+name,summary,assessments,topics,requirements,options,sources:[{label:"AQA specification at a glance",href:base+"specification-at-a-glance"},{label:"AQA detailed subject content and set texts",href:base+"subject-content"}]};
}
const methods={label:"Methods of language analysis",text:"Apply methods of language analysis in each assessment component; it is not a separate paper."};
export const aqaWave3English:Record<string,V[]> = {
"a-level/english-language/aqa":[v("a-level","7702","English Language","Two written exams analyse language across texts and social contexts. Coursework combines independent investigation with original writing.",[
 p("paper-1","Paper 1: Language, the individual and society",150,100,"40%","70 marks analysing and comparing two linked texts, one older and one contemporary. 30 marks for a chosen essay on children’s language development."),
 p("paper-2","Paper 2: Language diversity and change",150,100,"40%","30-mark essay on diversity or change; 40-mark analysis of two language discourse texts; 30-mark directed writing task."),
 p("nea","Language in action",undefined,100,"20%","2,000-word language investigation (excluding data) and 1,500 words for original writing and commentary together. Teacher marked and AQA moderated."),
],[t("3.1.1","Textual variations and representations","paper-1"),t("3.1.3","Children’s language development","paper-1"),t("3.2.1","Language diversity and change","paper-2"),t("3.2.3","Language discourses","paper-2"),t("3.2.4","Writing skills","paper-2"),t("3.3.1","Language investigation","nea"),t("3.3.2","Original writing","nea")],[methods])],
"as-level/english-language/aqa":[v("as-level","7701","English Language","Two written exams with no separate coursework component.",[
 p("paper-1","Paper 1: Language and the individual",90,70,"50%","Analyse two thematically linked texts (25 marks each) and compare them (20 marks)."),
 p("paper-2","Paper 2: Language varieties",90,70,"50%","Choose one language diversity essay (30 marks). Complete the directed writing task on attitudes to language (40 marks)."),
],[t("3.1.1","Textual variations and representations","paper-1"),t("3.2.1","Language diversity","paper-2"),t("3.2.3","Writing skills","paper-2")],[methods])],
"a-level/english-language-and-literature/aqa":[v("a-level","7707","English Language and Literature","Two written exams apply language analysis to literary and non-literary texts, plus an individual investigation.",[
 p("paper-1","Paper 1: Telling stories",180,100,"40%","Paris anthology (closed book, 40 marks); set prose (open book, 35 marks); set poetry (open book, 25 marks)."),
 p("paper-2","Paper 2: Exploring conflict",150,100,"40%","Open book throughout: re-creative writing (25 marks), commentary (30 marks), and set drama (45 marks)."),
 p("nea","Making connections",undefined,50,"20%","A 2,500–3,000-word investigation into a technique or theme in literary and non-literary discourse. Teacher marked and AQA moderated."),
],[t("3.1.2","Remembered places","paper-1"),t("3.1.3","Imagined worlds","paper-1"),t("3.1.4","Poetic voices","paper-1"),t("3.2.2","Writing about society","paper-2"),t("3.2.3","Critical commentary","paper-2"),t("3.2.4","Dramatic encounters","paper-2"),t("3.3","Making connections","nea")],[methods])],
"as-level/english-literature/aqa":[
 v("as-level","7711","English Literature A","Specification A: two equally weighted exams on the theme of love through the ages.",[
  p("paper-1","Paper 1: Shakespeare and poetry",90,50,"50%","Closed book. Shakespeare passage-based question and a question on a printed poem (25 marks each)."),
  p("paper-2","Paper 2: Prose",90,50,"50%","Open book. One compulsory unseen-prose response and one comparison of two prose texts (25 marks each)."),
 ],[t("3.1","Shakespeare and AQA love poetry anthology","paper-1"),t("3.1","Set prose and unseen prose","paper-2")],[]),
 v("as-level","7716","English Literature B","Specification B: study tragedy or comedy across drama, prose and poetry.",[
  p("paper-1","Paper 1: Literary genres: drama",90,50,"50%","Closed book. One Shakespeare passage-based question and one essay on your other drama text (25 marks each)."),
  p("paper-2","Paper 2: Literary genres: prose and poetry",90,50,"50%","Open book. One poetry essay and one prose essay (25 marks each)."),
 ],[t("3.1","Literary genres: drama","paper-1"),t("3.1","Literary genres: prose and poetry","paper-2")],[],[opt("Literary genre",[["A","Aspects of tragedy"],["B","Aspects of comedy"]])]),
],
"a-level/english-literature/aqa":[v("a-level","7717","English Literature B","Specification B: two genre-based written exams and independent coursework informed by the Critical Anthology.",[
 p("paper-1","Paper 1: Literary genres",150,75,"40%","Closed book. Shakespeare passage-based response, Shakespeare essay, and an essay linking two texts (25 marks each)."),
 p("paper-2","Paper 2: Texts and genres",180,75,"40%","Open book. Unseen passage, set-text essay and essay connecting two texts (25 marks each)."),
 p("nea","Theory and independence",undefined,50,"20%","Two essays of 1,250–1,500 words each, on different texts and aspects of the Critical Anthology. One may be re-creative with a commentary."),
],[t("3.1","Literary genres","paper-1"),t("3.2","Texts and genres","paper-2"),t("3.3","Theory and independence","nea")],[
 {label:"Text requirements",text:"Paper 1 includes Shakespeare and a second drama, and at least one of the three texts is pre-1900. Paper 2 includes post-2000 prose and poetry, and at least one of the three texts is pre-1900. Coursework covers one poetry and one prose text."},
 {label:"Optional set texts from 2027",text:"Kala is added to crime writing and Brotherless Night to political and social protest writing. Existing texts were not removed in this update."},
],[opt("Paper 1 · Genre",[["1A","Aspects of tragedy"],["1B","Aspects of comedy"]]),opt("Paper 2 · Genre",[["2A","Elements of crime writing"],["2B","Elements of political and social protest writing"]])])],
};
aqaWave3English["a-level/english-literature/aqa"][0].sources.push({label:"AQA updates to optional texts first assessed in 2027",href:"https://www.aqa.org.uk/news/new-optional-texts-alevel-english-lit-spec"});
