import { nextTopic, topicsForPaper } from "./topicReadiness";
import type { Runway, mergeRunway } from "./examRunway";
import type { PastPaper } from "./pastPapers";
import { mistakeIsDue, officialPaperLink, studyLink, type Mistake, type StudySubject, type StudyVisit } from "./studyWorkspace";

export const quickMinutes=[10,25,45] as const;
export type QuickMinutes=typeof quickMinutes[number];
export type QuickPaper={path:string; paper:PastPaper};
type Suggestion={kind:"mistake"|"topic"|"questions";title:string;detail:string;href:string;source?:string;minutes:QuickMinutes};
export function quickPaperTier(p:PastPaper) {
  const tier=(p.variant?.match(/\b(Foundation|Higher|Core|Extended)\b/i)?.[1]
    ?? p.title.match(/\b(Foundation|Higher)\b/i)?.[1]
    ?? p.title.match(/\b(Core|Extended)(?:\s+tier)?[)]?$/i)?.[1])?.toLowerCase();
  return tier ?? ( /\/[123][FH]$/i.test(p.code??"") ? (p.code!.toUpperCase().endsWith("F")?"foundation":"higher") : "");
}
export function eligibleQuickPaper(p:PastPaper,minutes:number,tier?:string) {
  return Number.isInteger(p.durationMinutes)&&p.durationMinutes!>=10&&p.durationMinutes!<=minutes&&
    (!p.kind||p.kind==="past")&&!p.legacy&&!p.modified&&!p.assessmentType&&!p.questionPaperOutboundOnly&&
    !/coursework|externally set|specimen|sample|practice/i.test([p.variant,p.title,p.session,p.group].join(" "))&&
    (tier===undefined||!quickPaperTier(p)||quickPaperTier(p)===tier)&&
    Boolean(officialPaperLink(p.questionPaper)&&officialPaperLink(p.markScheme))&&
    /\.pdf(?:$|#)/i.test(p.questionPaper??"")&&/\.pdf(?:$|#)/i.test(p.markScheme??"");
}
export function leastRecent(subjects:readonly StudySubject[],visits:readonly StudyVisit[]) {
  const stamps=new Map<string,number>();
  for(const visit of visits)stamps.set(visit.subject.path,Math.max(visit.at,stamps.get(visit.subject.path)??0));
  return [...subjects].sort((a,b)=>(stamps.get(a.path)??0)-(stamps.get(b.path)??0));
}
export function quickPick(input:{
  subjects:readonly StudySubject[]; visits:readonly StudyVisit[]; mistakes:readonly Mistake[]; now:number; today:string; minutes:QuickMinutes;
  runway: ReturnType<typeof mergeRunway>; confidence:Runway["confidence"];
}):Suggestion|undefined {
  const {subjects,visits,mistakes,now,today,minutes,runway,confidence}=input;
  const next=mistakes.filter(m=>mistakeIsDue(m,now)&&/^[a-zA-Z0-9-]{1,80}$/.test(m.id)).sort((a,b)=>a.dueAt-b.dueAt)[0];
  if(next)return {kind:"mistake",title:"Retry "+(next.question?"question "+next.question:next.title),
    detail:`${next.subject?next.subject+" · ":""}${next.question?next.title+" · ":""}Due in your Mistake Bank`,
    href:"/hub?view=mistakes&review="+next.id,minutes};
  for(const match of runway){
    if(!match.official||match.exam.date<today)continue;
    const [id,title]=nextTopic(match.official,confidence)??[];
    if(!id||!title||confidence[match.official.subjectPath+":"+id]!=="needs-practice")continue;
    const href=studyLink(match.official.subjectPath+"/past-papers",match.official.subjectPath);
    if(href)return {kind:"topic",title:"Work on "+title,detail:`You marked it Needs practice for ${match.exam.title} · ${match.exam.date.split("-").reverse().join("/")}`,href,minutes,
      source:match.official.subjectPath==="/gcse/biology/aqa" && id!=="biology-key-ideas" ?
        "https://www.aqa.org.uk/subjects/biology/gcse/biology-8461/specification/subject-content/"+({
          "cell-biology":"cell-biology",organisation:"organisation",infection:"infection-and-response",bioenergetics:"bioenergetics",homeostasis:"homeostasis-and-response",inheritance:"inheritance-variation-and-evolution",ecology:"ecology",
        }[id]??"") : topicsForPaper(match.official)?.source};
  }
  const course=leastRecent(subjects,visits)[0];
  const href=course&&studyLink(course.path+"/past-papers",course.path);
  return course&&href?{kind:"questions",title:`Try ${minutes===10?"one question":"a set of questions"} from ${course.name}`,
    detail:"Open a past paper and try a section. Use the mark scheme to check your work.",href,minutes}:undefined;
}
