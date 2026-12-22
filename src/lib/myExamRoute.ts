import type { Runway, BoardExam } from "./examRunway";
import { aqaHistoryPath, aqaHistoryPaperCodes, compactAqaHistoryCode } from "./myExamRouteAqaHistory";

export const meiAPath="/a-level/further-mathematics/ocr-b";
export const meiASPath="/as-level/further-mathematics/ocr-b";
export const aqaLiteraturePath="/gcse/english-literature/aqa";
const meiMajor=["Y421","Y422"] as const;
const meiMinor=["Y431","Y432","Y433","Y434","Y435","Y436"] as const;
const meiASOptions=["Y411","Y412","Y413","Y414"] as const;
export const meiCodes: Record<string, {core:string; options:readonly string[]}> = {
  [meiAPath]: {core:"Y420",options:[...meiMajor,...meiMinor]},
  [meiASPath]: {core:"Y410",options:meiASOptions},
};

export type SavedExamRoute = {version:1; variant:string; papers:string[]; choices:Record<string,string>};
export type ExamRoutes = Record<string,SavedExamRoute>;
export const emptyExamRoutes:ExamRoutes = {};
export const examRouteEvent="elevateu:exam-route-changed";
export const examRouteKey=(userId:string)=>"elevateu:exam-routes:v1:"+userId;
const coursePathPattern=/^\/(?:gcse|igcse|o-level|as-level|a-level|ib|ap|level-2|level-3|national-5|higher|advanced-higher|other)\/[a-z0-9-]{1,100}\/[a-z0-9-]{1,100}$/;
const optionPattern=/^[a-zA-Z0-9:_./-]{1,140}$/;
export const componentCode=(value:string)=>value.toUpperCase().replace(/\s/g,"").replace(/\/0+(?=\d)/,"/");
export function parseExamRoutes(raw:string|null):ExamRoutes {
  try {
    const parsed:unknown=JSON.parse(raw??"null");
    if(!parsed || typeof parsed!=="object" || Array.isArray(parsed))return emptyExamRoutes;
    const result:ExamRoutes={};
    for(const [path,value] of Object.entries(parsed).slice(0,180)){
      if(!coursePathPattern.test(path)||!value || typeof value!=="object"||Array.isArray(value))continue;
      const v=value as Partial<SavedExamRoute>;
      if(v.version!==1 || typeof v.variant!=="string" || !optionPattern.test(v.variant))continue;
      const papers=Array.isArray(v.papers)?[...new Set(v.papers.slice(0,32).filter(p=>typeof p==="string"&&optionPattern.test(p)))]:[];
      const choices:Record<string,string>={};
      if(v.choices&&typeof v.choices==="object"&&!Array.isArray(v.choices))for(const [k,text] of Object.entries(v.choices).slice(0,30)){
        if(/^choice-[a-z0-9-]{1,80}$/.test(k)&&typeof text==="string"&&optionPattern.test(text))choices[k]=text;
      }
      result[path]={version:1,variant:v.variant,papers,choices};
    }
    return result;
  } catch {return emptyExamRoutes;}
}
export function meiRouteKind(path:string,papers:readonly string[]) {
  const model=meiCodes[path]; if(!model)return undefined;
  const selected=[...new Set(papers.map(componentCode))];
  if(selected.some(p=>!model.options.includes(p)))return undefined;
  if(path===meiASPath)return selected.length>=2?"AS Level route":undefined;
  const majors=selected.filter(code=>meiMajor.some(x=>x===code));
  const minors=selected.filter(code=>meiMinor.some(x=>x===code));
  if(majors.length>1 || (majors[0]==="Y421"&&minors.includes("Y431")) || (majors[0]==="Y422"&&minors.includes("Y432")))return undefined;
  if(!majors.length&&minors.length>=3)return "Route C";
  if(majors.length===1&&minors.length>=1)return majors[0]==="Y421"?"Route A":"Route B";
}
export function supportsExamRouteArchive(path:string) {
  return path===aqaHistoryPath || Object.hasOwn(meiCodes,path);
}
export function examRoutePaperCodes(path:string, route:SavedExamRoute|undefined) {
  if(path===aqaHistoryPath)return route?.variant==="aqa-8145"?aqaHistoryPaperCodes(route.choices):undefined;
  const model=meiCodes[path];
  if(!model || !route || route.variant.toLowerCase()!==(path===meiAPath?"h645":"h635") || !meiRouteKind(path,route.papers))return undefined;
  return new Set([model.core,...route.papers.map(componentCode)]);
}
/** Match only exact current component codes; never infer optionality from a paper title. */
export function paperMatchesExamRoute(paper:{code?:string;legacy?:boolean;qualificationLevel?:string}, path:string, codes:ReadonlySet<string>) {
  if(paper.legacy||!paper.code||(paper.qualificationLevel&&!path.startsWith("/"+paper.qualificationLevel+"/")))return false;
  const code=componentCode(paper.code);
  // OCR’s timetable says Y420; the same paper in the archive is Y420/01.
  const match=path===aqaHistoryPath ? compactAqaHistoryCode(code) : meiCodes[path]?code.replace(/^(Y4\d{2})\/1$/,"$1"):code;
  return codes.has(match);
}
/** Derived preference only: never saves over manual dates, prep, overrides or hidden choices. */
export function applyExamRoutesToRunway(state:Runway, rows:readonly BoardExam[], preferences:ExamRoutes, paths:readonly string[]) {
  const selected=new Set(state.selected);
  let changed=false;
  for(const path of paths){
    if(!Object.hasOwn(meiCodes,path))continue;
    const route=examRoutePaperCodes(path,preferences[path]);
    if(!route)continue;
    for(const row of rows){
      if(row.subjectPath!==path || !row.optional)continue;
      if(row.codes.some(c=>route.has(componentCode(c)))){if(!selected.has(row.id)){selected.add(row.id);changed=true;}}
      else if(selected.delete(row.id))changed=true;
    }
  }
  return changed?{...state,selected:[...selected]}:state;
}

export const examRouteHref=(path:string)=>"/hub/my-exam-route?course="+encodeURIComponent(path);
