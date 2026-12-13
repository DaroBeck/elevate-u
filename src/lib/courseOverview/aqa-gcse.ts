import type { CourseOverviewVariant as V, OverviewAssessment as P, OverviewOption as O } from "./model";
function h(subject:string,code:string){
 const base="https://www.aqa.org.uk/subjects/"+subject+"/gcse/"+subject+"-"+code+"/specification/";
 return [{label:"AQA specification at a glance",href:base+"specification-at-a-glance"},{label:"AQA detailed subject content",href:base+"subject-content"}];
}
const opts=(label:string,intro:string,data:[string,string][]):{label:string;intro:string;choices:O[]}=>({label,intro,choices:data.map(([code,title])=>({code,title}))});
const p=(id:string,label:string,minutes:number|undefined,marks:number,weight:string,summary:string):P=>({id,label,minutes,marks,weight,summary});
const rsIds=["component-1","component-2"];
const themed=(rows:[string,string][],id="component-2")=>rows.map(([number,title])=>({number,title,assessedIn:[id]}));
const religions=["Buddhism","Christianity","Catholic Christianity","Hinduism","Islam","Judaism","Sikhism"];
const themeA:[string,string][]=[["A","Relationships and families"],["B","Religion and life"],["C","The existence of God and revelation"],["D","Religion, peace and conflict"],["E","Religion, crime and punishment"],["F","Religion, human rights and social justice"],["G","St Mark’s Gospel: the life of Jesus"],["H","St Mark’s Gospel as a source of religious, moral and spiritual truths"]];
const themeB:[string,string][]=[["A","Religion, relationships and families"],["B","Religion, peace and conflict"],["C","Religion, human rights and social justice"],["D","St Mark’s Gospel: the life of Jesus"],["E","St Mark’s Gospel as a source of spiritual truth"]];
const rs:V[]=[{
 id:"aqa-8062",name:"AQA GCSE Religious Studies A",code:"8062",summary:"Two equally weighted written exams. Your centre chooses whether to include textual studies.",
 assessments:[
  p(rsIds[0],"Component 1: The study of religions",105,102,"50%","Study beliefs, teachings and practices from two religions. 96 content marks plus 6 for spelling, punctuation and grammar."),
  p(rsIds[1],"Component 2: Thematic studies",105,99,"50%","Four themes in total. 96 content marks plus 3 for spelling, punctuation and grammar."),
 ],
 topics:[{title:"Beliefs, teachings and practices",assessedIn:[rsIds[0]]},...themed(themeA)],
 options:[
  opts("Component 1 · Religions","Study two. Christianity and Catholic Christianity cannot be taken together. The textual route requires one of them.",religions.map((s,i)=>[String(i+1),s])),
  opts("Component 2 · Thematic studies","Non-textual route: choose four from A–F. Textual route: choose two from A–F and both G and H.",themeA),
 ],
 requirements:[{label:"Choose the correct route",text:"The textual route includes either Christianity or Catholic Christianity plus one of the other five religions. If you do not take textual studies, select any two permitted religions and four themes from A–F."}],
 sources:h("religious-studies","8062"),
},{
 id:"aqa-8063",name:"AQA GCSE Religious Studies B",code:"8063",summary:"Two equally weighted written exams. Catholic Christianity is compulsory; the second paper studies Islam or Judaism alongside two themes.",
 assessments:[
 p(rsIds[0],"Component 1: Catholic Christianity",105,99,"50%","Questions cover four of the six listed topics; answer all four. 96 content marks plus 3 for spelling, punctuation and grammar."),
 p(rsIds[1],"Component 2: Perspectives on faith",105,102,"50%","Study Islam or Judaism and two themes. 96 content marks plus 6 for spelling, punctuation and grammar."),
 ],
 topics:[...["Creation","Incarnation","The Triune God","Redemption","Church","Eschatology"].map(title=>({title,assessedIn:[rsIds[0]]})),...themed(themeB)],
 options:[opts("Component 2 · Religion","Choose one",[["Islam","Islam"],["Judaism","Judaism"]]),opts("Component 2 · Themes","Choose two of A–C on the non-textual route, or both D and E on the textual route.",themeB)],
 requirements:[{label:"Choose the correct route",text:"Component 1 is shared. On Component 2, the religion choice is independent of whether your centre enters you for textual studies."}],
 sources:h("religious-studies","8063"),
},{
 id:"aqa-8061",name:"AQA GCSE Religious Studies Short Course",code:"8061",summary:"One written exam covers two religions and two compulsory ethical themes. This is the short-course qualification, not Specification A or B.",
 assessments:[p("paper-1","Beliefs, teachings and ethical studies",105,102,"100%","Section A: beliefs and teachings of two religions. Section B: both themes. 96 content marks plus 6 for spelling, punctuation and grammar.")],
 topics:themed([["A","Relationships and families"],["B","Religion, peace and conflict"]],"paper-1"),
 options:[opts("Section A · Religions","Choose two.",["Christianity","Islam","Judaism","Buddhism"].map(s=>[s,s]))],
 requirements:[],sources:h("religious-studies","8061"),
}];
function language(slug:string,title:string,code:string):V[]{
 return [false,true].map(hi=>{
   const tier=hi?"Higher":"Foundation";
   const ids=["listening","speaking","reading","writing"];
   return {
    id:"aqa-"+code+(hi?"-higher":"-foundation"),name:"AQA GCSE "+title+" · "+tier,code,
    summary:"First assessed in 2026. Four equally weighted skills: listening, speaking, reading and writing.",
    assessments:[
      p("listening","Paper 1: Listening",hi?45:35,hi?50:40,"25%","Listening comprehension in English or non-verbally, then dictation in "+title+"."),
      p("speaking","Paper 2: Speaking",undefined,50,"25%","Role-play (10 marks), reading aloud and short conversation (15 marks), and photo card discussion (25 marks). "+(hi?"10–12":"7–9")+" minutes after 15 minutes’ supervised preparation."),
      p("reading","Paper 3: Reading",hi?60:45,50,"25%","Reading comprehension (40 marks) and translation from "+title+" into English (10 marks)."),
      p("writing","Paper 4: Writing",hi?75:70,50,"25%",hi?"English-to-target-language translation, then writing tasks of approximately 90 and 150 words.":"Photo sentences, an approximately 50-word task, short grammar tasks, translation, and an approximately 90-word task."),
    ],
    topics:[
      {number:"1",title:"People and lifestyle",assessedIn:ids},
      {number:"2",title:"Popular culture",assessedIn:ids},
      {number:"3",title:"Communication and the world around us",assessedIn:ids},
    ],
    requirements:[{label:"Tier entry",text:"Take all four papers at the same tier in the same exam series."}],
    sources:h(slug,code),
   };
 });
}
export const aqaWave3Gcse:Record<string,V[]>={
 "gcse/religious-studies/aqa":rs,
 "gcse/french/aqa":language("french","French","8652"),
 "gcse/german/aqa":language("german","German","8662"),
 "gcse/spanish/aqa":language("spanish","Spanish","8692"),
};
