import { getStudyAccountScope, scopedStudyPrefix } from "./accountStudyScope";
import { notebookHref, notebookSource } from "./notebookContext";
import { cleanExamMarks } from "./examDeskWork";
import type { ExamMark } from "../components/pastpapers/ExamMarkup";

export type NotebookPaperResponse = {label:string; page?:number; answer:string; marks:ExamMark[]};
export type NotebookPaperCapture = {id:string; title:string; source:{href:string;title:string}; createdAt:number; responses:NotebookPaperResponse[]};
type Input = Omit<NotebookPaperCapture,"id"|"createdAt">;
type StorageAccess = Pick<Storage,"getItem"|"setItem"|"removeItem">;
const maxBytes=4_000_000;
const key=(scope:string)=>scopedStudyPrefix(scope)+"notebook-paper-capture:v1";
export const notebookPaperCaptureHref=notebookHref()+"&paperCapture=1";

export function notebookPaperSource(archive:string,paperKey:string|undefined,title:string) {
  return {title,href:"/"+archive.replace(/^\//,"")+"/past-papers"+(paperKey?"?"+new URLSearchParams({focusPaper:paperKey}):"")};
}
function parse(raw:string|null):NotebookPaperCapture|undefined {
  if(!raw||new Blob([raw]).size>maxBytes)return;
  try {
    const v=JSON.parse(raw);
    if(typeof v.id!=="string"||!/^[a-z0-9-]{1,80}$/i.test(v.id)||typeof v.title!=="string"||!v.title.trim()||
      !Number.isFinite(v.createdAt)||v.createdAt<0||!Array.isArray(v.responses)||v.responses.length>150)return;
    const source=notebookSource(v.source?.href,v.source?.title);
    if(!source || !source.href.split("?")[0].endsWith("/past-papers")) return;
    const responses=v.responses.flatMap((r: Partial<NotebookPaperResponse>|null):NotebookPaperResponse[]=>{
      if(!r||typeof r.label!=="string"||!r.label.trim()||typeof r.answer!=="string")return [];
      const marks=cleanExamMarks(r.marks);
      if(!r.answer.trim()&&!marks.length)return [];
      return [{label:r.label.trim().slice(0,130),page:typeof r.page==="number"&&Number.isInteger(r.page)&&r.page>0&&r.page<=2000?r.page:undefined,
        answer:r.answer,marks}];
    });
    return responses.length?{id:v.id,title:v.title.trim().slice(0,160),source,createdAt:v.createdAt,responses}:undefined;
  }catch{return;}
}
export function validateNotebookPaperWork(value:unknown) {
  try {
    const raw=JSON.stringify(value);
    return parse(raw??null);
  } catch {return;}
}
export function readNotebookPaperCapture(scope="visitor",storage?:StorageAccess) {
  try{return parse((storage??window.sessionStorage).getItem(key(scope)));}catch{return;}
}
export function clearNotebookPaperCapture(id:string,scope="visitor",storage?:StorageAccess) {
  try{
    const store=storage??window.sessionStorage;
    if(readNotebookPaperCapture(scope,store)?.id!==id)return false;
    store.removeItem(key(scope));
    return true;
  }catch{return false;}
}
export function writeNotebookPaperCapture(input:Input,scope=getStudyAccountScope()??"visitor",storage?:StorageAccess) {
  try {
    const store=storage??window.sessionStorage;
    if(readNotebookPaperCapture(scope,store))return {ok:false,reason:"pending"} as const;
    const capture=parse(JSON.stringify({...input,id:crypto.randomUUID(),createdAt:Date.now()}));
    if(!capture)return {ok:false,reason:"invalid"} as const;
    store.setItem(key(scope),JSON.stringify(capture));
    return {ok:true,id:capture.id} as const;
  }catch{return {ok:false,reason:"storage"} as const;}
}
