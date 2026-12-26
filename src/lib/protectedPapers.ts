// Browser-local reservations: never reveal a saved mock by accident.
import type { PastPaper } from "./pastPapers";
import { pastPaperKey } from "./pastPapers";
import type { BankQuestionRef } from "./questionBankIndex";
import { bankStorageKey } from "./questionBankStorage";
import type { Mistake } from "./studyWorkspace";

export type ProtectedPaper = {course:string; key:string; title:string; url:string; code?:string; sitting:string; modified?:boolean};
export const emptyProtectedPapers: readonly ProtectedPaper[] = [];
export const protectedPaperKey = (owner:string) => bankStorageKey(owner, "protected-papers");
export function normalizedPaperUrl(url:string|undefined) {
  if(!url)return "";
  try { const u=new URL(url,"https://elevateu.local"); return u.origin.toLowerCase()+decodeURIComponent(u.pathname).toLowerCase(); } catch {return "";}
}
const canonicalCourse=(course:string)=>("/"+course.replace(/^\/+|\/+$/g,"")).replace(/^\/as-level\//,"/a-level/");
const normCode=(code:string|undefined)=>code?.toLowerCase().replace(/\s/g,"").replace(/\/0(?=\d)/g,"/")??"";
const normSitting=(sitting:string)=>sitting.toLowerCase().replace(/\s+/g," ").trim();
export function reservation(course:string,paper:PastPaper):ProtectedPaper|undefined{
  if(!paper.questionPaper)return;
  return {course:canonicalCourse(course),key:pastPaperKey(paper),title:[paper.session,paper.title,paper.code].filter(Boolean).join(" · "),url:paper.questionPaper,code:paper.code,sitting:paper.session,modified:paper.modified};
}
export function parseProtectedPapers(raw:string|null):readonly ProtectedPaper[]{
  try{
    const rows:unknown=JSON.parse(raw??"[]");
    if(!Array.isArray(rows))return emptyProtectedPapers;
    return rows.filter((p):p is ProtectedPaper=>p&&typeof p.course==="string"&&typeof p.key==="string"&&typeof p.title==="string"&&typeof p.url==="string"&&typeof p.sitting==="string"&&(p.code===undefined||typeof p.code==="string")&&Boolean(normalizedPaperUrl(p.url)));
  }catch{return emptyProtectedPapers;}
}
export function paperIsReserved(papers:readonly ProtectedPaper[],paper:ProtectedPaper){
  return papers.some(p=>p.course===paper.course&&p.key===paper.key);
}
function byUrl(papers:readonly ProtectedPaper[],url:string|undefined){
  const key=normalizedPaperUrl(url);
  return Boolean(key&&papers.some(p=>normalizedPaperUrl(p.url)===key));
}
export function isProtectedQuestion(papers:readonly ProtectedPaper[],q:Pick<BankQuestionRef,"questionPdf"> & {paperCode?:string;sitting?:string;twin?:{questionPdf?:string}},course:string){
  return byUrl(papers,q.questionPdf)||byUrl(papers,q.twin?.questionPdf)||
    papers.some(p=>p.course===canonicalCourse(course)&&normSitting(p.sitting)===normSitting(q.sitting??"")&&!!normCode(p.code)&&normCode(p.code)===normCode(q.paperCode));
}
export function isProtectedSource(papers:readonly ProtectedPaper[],url:string|undefined){return byUrl(papers,url);}
export function isProtectedMistake(papers:readonly ProtectedPaper[],mistake:Pick<Mistake,"paperUrl"|"href">){
  if(byUrl(papers,mistake.paperUrl))return true;
  try{
    const u=new URL(mistake.href??"","https://elevateu.local");
    const key=u.searchParams.get("retryPaper");
    return !!key&&papers.some(p=>p.course===canonicalCourse(u.pathname.replace(/\/past-papers$/,""))&&p.key===key);
  }catch{return false;}
}
