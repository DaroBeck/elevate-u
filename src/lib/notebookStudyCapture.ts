import type { JSONContent } from "@tiptap/core";
import { sanitizeNotebookContent, type NotebookResource } from "./notebook";

export const NOTEBOOK_STUDY_CAPTURE_URL = "/hub?view=notebook&studyCapture=1";
export const notebookStudyCaptureTtl = 2 * 60 * 60 * 1000;
const captureSizeLimit = 95_000;
const captureKey = "elevateu:notebook-study-capture:v1:";
const coursePath = /^\/(?:gcse|igcse|o-level|as-level|a-level|ib|ap|level-2|level-3|national-5|higher|advanced-higher)\/[a-z0-9-]{1,128}\/[a-z0-9-]{1,84}$/;
const catalogueKey = /^[\w.()/-]{1,250}$/;
const privateLimit = 12_000;
type CaptureStorage = Pick<Storage,"getItem"|"setItem"|"removeItem">;

type QuestionSource = { subjectPath:string; questionId:string; ref:string; sitting:string; paperCode:string };
export const notebookCorrectionFieldLimit = 6000;

export type NotebookStudyCaptureInput =
  | { kind:"blurt"; subjectPath:string; topic:string; topicId?:string; recall:string; timerSeconds:number; timedOut:boolean; mentionCount?:number; pointCount?:number }
  | ({ kind:"question" } & QuestionSource)
  | ({ kind:"correction"; original:string; reason:string; corrected:string; awarded:number; max:number } & QuestionSource);
export type NotebookStudyCapture = {
  id:string; kind:NotebookStudyCaptureInput["kind"]; title:string; resource:NotebookResource; subjectPath:string; content:JSONContent; createdAt:number;
};

function label(value: unknown, limit: number) {
  if(typeof value!=="string" || /[\u0000-\u001f\u007f]/.test(value))return "";
  return value.trim().replace(/\s+/g," ").slice(0,limit);
}
function headings(text:string):JSONContent {
  return {type:"heading",attrs:{level:2},content:[{type:"text",text}]};
}
function paragraph(text = ""):JSONContent {
  return {type:"paragraph",...(text ? {content:[{type:"text",text}]} : {})};
}
function authoredRecall(text:string):JSONContent {
  const lines=text.replace(/\r\n?/g,"\n").split("\n");
  const inline:JSONContent[]=[];
  lines.forEach((line,index)=>{
    if(index)inline.push({type:"hardBreak"});
    if(line)inline.push({type:"text",text:line});
  });
  return {type:"paragraph",...(inline.length ? {content:inline} : {})};
}
function object(value:unknown):value is Record<string,unknown>{return !!value && typeof value==="object" && !Array.isArray(value);}
function isCatalogueKey(id:unknown):id is string {return typeof id==="string" && catalogueKey.test(id);}
function hrefFor(path:string,kind:NotebookStudyCapture["kind"],id?:string) {
  const page = path + (kind==="blurt" ? "/blurt-mode" : "/question-bank");
  return id ? page + "?" + new URLSearchParams({[kind==="blurt" ? "topic" : "item"]:id}).toString() : page;
}
function sourceHref(href:unknown,path:string,kind:NotebookStudyCapture["kind"]) {
  if(typeof href!=="string" || !href.startsWith("/") || href.startsWith("//") || href.length>700)return;
  try {
    const parsed=new URL(href,"https://study-capture.invalid");
    const base=hrefFor(path,kind);
    if(parsed.origin!=="https://study-capture.invalid" || parsed.pathname!==base || parsed.hash)return;
    const param=kind==="blurt"?"topic":"item";
    const values=[...parsed.searchParams.entries()];
    if(!values.length && kind==="blurt")return base;
    if(values.length!==1 || values[0][0]!==param || !isCatalogueKey(values[0][1]))return;
    return hrefFor(path,kind,values[0][1]);
  } catch {return;}
}
export function notebookStudyCaptureStorageKey(scope:string) {
  return captureKey + encodeURIComponent(scope);
}
export function buildNotebookStudyCapture(input: NotebookStudyCaptureInput, now = Date.now(), id = globalThis.crypto.randomUUID()):NotebookStudyCapture|null {
  if(!coursePath.test(input.subjectPath) || !Number.isSafeInteger(now) || now<0)return null;
  const base={id,kind:input.kind,subjectPath:input.subjectPath,createdAt:now};
  if(input.kind!=="blurt"){
    if(!isCatalogueKey(input.questionId))return null;
    const ref=label(input.ref,40), sitting=label(input.sitting,60), code=label(input.paperCode,44);
    if(!ref || !sitting || !code)return null;
    const display=`Q${ref} · ${sitting} · ${code}`;
    if(input.kind==="correction"){
      const fields=[input.original,input.reason,input.corrected];
      if(fields.some(text=>typeof text!=="string" || text.length>notebookCorrectionFieldLimit) ||
        !input.reason.trim() || !input.corrected.trim() ||
        !Number.isSafeInteger(input.awarded) || !Number.isSafeInteger(input.max) ||
        input.awarded<0 || input.awarded>=input.max || input.max>1000)return null;
      const row=(type:"tableCell"|"tableHeader",cells:JSONContent[]):JSONContent=>({
        type:"tableRow",content:cells.map(cell=>({type,content:[cell]})),
      });
      const href=hrefFor(input.subjectPath,"correction",input.questionId);
      const content=sanitizeNotebookContent({type:"doc",content:[
        paragraph(`${display} · ${input.awarded}/${input.max} marks`),
        {type:"paragraph",content:[{type:"text",text:"Open original question",marks:[{type:"link",attrs:{href}}]}]},
        {type:"table",content:[
          row("tableHeader",["My original answer","Why I lost marks","My corrected answer"].map(paragraph)),
          row("tableCell",[authoredRecall(input.original.trim() || "Nothing recorded"),authoredRecall(input.reason),authoredRecall(input.corrected)]),
        ]},
      ]});
      if(!content)return null;
      return {...base,title:`Correction · ${display}`,resource:{href,title:`Original question · ${display}`},content};
    }
    return {...base,title:display,resource:{href:hrefFor(input.subjectPath,"question",input.questionId),title:display},
      content:{type:"doc",content:[paragraph(display),headings("My working"),paragraph(),headings("What I’ll remember next time"),paragraph()]}};
  }
  const topic=label(input.topic,140);
  if(!topic || typeof input.recall!=="string" || !input.recall.trim() || input.recall.length>privateLimit ||
     !Number.isSafeInteger(input.timerSeconds) || input.timerSeconds<1 || input.timerSeconds>3600 || typeof input.timedOut!=="boolean" ||
     (input.topicId!==undefined && !isCatalogueKey(input.topicId)))return null;
  const duration=Math.floor(input.timerSeconds/60) + ":" + String(input.timerSeconds%60).padStart(2,"0");
  const check=Number.isInteger(input.pointCount) && input.pointCount! > 0 && input.pointCount! <= 100 && Number.isInteger(input.mentionCount) &&
    input.mentionCount!>=0 && input.mentionCount!<=input.pointCount!
    ? `Keyword check found matching words for ${input.mentionCount} of ${input.pointCount} points. This was not a mark.` : "";
  const content=sanitizeNotebookContent({type:"doc",content:[
    paragraph(`Timer: ${duration} · ${input.timedOut?"Timer ended":"Finished before the timer ended"}`),
    ...(check ? [paragraph(check)] : []),
    headings("My recall"),authoredRecall(input.recall),headings("What I’ll revisit"),paragraph(),
  ]});
  if(!content)return null;
  return {...base,title:`Blurt · ${topic}`,resource:{href:hrefFor(input.subjectPath,"blurt",input.topicId),title:`Blurt Mode · ${topic}`},content};
}
function parseNotebookStudyCapture(raw:string|null,now:number):NotebookStudyCapture|null {
  if(!raw || raw.length>captureSizeLimit)return null;
  try{
    const data:unknown=JSON.parse(raw);
    if(!object(data) || (data.kind!=="blurt"&&data.kind!=="question"&&data.kind!=="correction") || typeof data.id!=="string" || !/^[a-f\d-]{36}$/i.test(data.id) ||
      typeof data.subjectPath!=="string" || !coursePath.test(data.subjectPath) ||
      typeof data.createdAt!=="number" || !Number.isSafeInteger(data.createdAt) || data.createdAt>now+60_000 || now-data.createdAt>notebookStudyCaptureTtl ||
      !object(data.resource))return null;
    const title=label(data.title,160), resourceTitle=label(data.resource.title,160);
    const href=sourceHref(data.resource.href,data.subjectPath,data.kind);
    const content=sanitizeNotebookContent(data.content);
    if(!title || !resourceTitle || !href || !content)return null;
    return {id:data.id,kind:data.kind,title,resource:{title:resourceTitle,href},subjectPath:data.subjectPath,content,createdAt:data.createdAt};
  }catch{return null;}
}
export function stageNotebookStudyCapture(input:NotebookStudyCaptureInput, scope?:string|null, storage?:CaptureStorage, now = Date.now()) {
  if(!scope)return {ok:false,error:"Wait for your account to load, then try again."} as const;
  const capture=buildNotebookStudyCapture(input,now);
  if(!capture)return {ok:false,error:"This activity couldn’t be prepared for My Notebook."} as const;
  try{
    const store=storage??window.sessionStorage;
    if(readNotebookStudyCapture(scope,store,now))return {ok:false,pending:true,error:"You already have study work waiting in My Notebook."} as const;
    const data=JSON.stringify(capture);
    if(data.length>captureSizeLimit)return {ok:false,error:"This capture is too large for this browser."} as const;
    store.setItem(notebookStudyCaptureStorageKey(scope),data);
    return {ok:true,capture} as const;
  }catch{return {ok:false,error:"This browser couldn’t prepare the note. The original activity is still here."} as const;}
}
export function readNotebookStudyCapture(scope?:string|null,storage?:CaptureStorage,now=Date.now()):NotebookStudyCapture|null {
  if(!scope)return null;
  try{
    const store=storage??window.sessionStorage;
    const key=notebookStudyCaptureStorageKey(scope);
    const raw=store.getItem(key);
    const capture=parseNotebookStudyCapture(raw,now);
    if(raw&&!capture)store.removeItem(key);
    return capture;
  }catch{return null;}
}
export function clearNotebookStudyCapture(scope?:string|null,expectedId?:string,storage?:CaptureStorage) {
  if(!scope)return false;
  try{
    const store=storage??window.sessionStorage;
    if(expectedId && readNotebookStudyCapture(scope,store)?.id!==expectedId)return false;
    store.removeItem(notebookStudyCaptureStorageKey(scope));
    return true;
  }catch{return false;}
}
