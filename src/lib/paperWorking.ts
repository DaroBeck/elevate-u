import { cleanExamMarks } from "./examDeskWork";
import type { NotebookPaperResponse } from "./notebookPaperCapture";

export type PaperWorking = Pick<NotebookPaperResponse,"label"|"marks"|"page"> & {id:string};
export const workingSheetLimit=24;
export const workingPageMax=2000;
export function readWorkingPage(value:unknown) {
  const page=typeof value==="string"&&/^\d{1,4}$/.test(value.trim()) ? Number(value) : value;
  return typeof page==="number"&&Number.isInteger(page)&&page>=1&&page<=workingPageMax ? page : undefined;
}
export const workingPointLimit=20_000;
export const workingTextLimit=70_000;
const workingMarkLimit=500;
export const paperWorkingKey=(account:string,attempt:string)=>"elevateu:paper-working:v1:"+JSON.stringify([account,attempt]);
export const freshPaperAttemptKey=(account:string,paper:string)=>"elevateu:fresh-paper:v1:"+JSON.stringify([account,paper]);
export function workingFits(rows:readonly PaperWorking[]){
  let marks=0,points=0,characters=0;
  for(const row of rows) for(const mark of row.marks) {
    marks++;
    if("points" in mark)points+=mark.points.length;
    else characters+=mark.text.length;
  }
  return rows.length<=workingSheetLimit && marks<=workingMarkLimit && points<=workingPointLimit && characters<=workingTextLimit;
}
export function readPaperWorking(raw:string|null):PaperWorking[] {
  try{
    if(!raw||raw.length>2_000_000)return [];
    const input=JSON.parse(raw);
    if(!Array.isArray(input)||input.length>workingSheetLimit)return [];
    const rows:PaperWorking[]=input.flatMap(r=>typeof r?.id==="string"&&/^[a-z0-9-]{1,80}$/i.test(r.id)&&typeof r.label==="string"
      ? [{id:r.id,label:r.label.trim().slice(0,100)||"Working",marks:cleanExamMarks(r.marks),...(readWorkingPage(r.page)!==undefined&&{page:readWorkingPage(r.page)})}]:[]);
    return workingFits(rows)?rows:[];
  }catch{return [];}
}
