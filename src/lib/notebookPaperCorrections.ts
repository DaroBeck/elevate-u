import { studyLink } from "./studyWorkspace";

export type NotebookPaperCorrection = { id:string; question:string; text:string; responseIndex?:number };
export const paperCorrectionLimit=40;
export const paperCorrectionLength=3000;
export function cleanPaperCorrections(input:unknown):NotebookPaperCorrection[]|undefined {
  if(!Array.isArray(input)||input.length>paperCorrectionLimit)return;
  const seen=new Set<string>(), rows:NotebookPaperCorrection[]=[];
  for(const row of input){
    if(!row||typeof row.id!=="string"||!/^[-\w]{1,100}$/.test(row.id)||seen.has(row.id)||
       typeof row.question!=="string"||!row.question.trim()||row.question.length>40||
       /[\u0000-\u001f\u007f]/.test(row.question)||typeof row.text!=="string"||row.text.length>paperCorrectionLength)return;
    if(row.responseIndex!==undefined&&(!Number.isInteger(row.responseIndex)||row.responseIndex<0||row.responseIndex>=150))return;
    rows.push({id:row.id,question:row.question.trim(),text:row.text,...(row.responseIndex!==undefined&&{responseIndex:row.responseIndex})});
    seen.add(row.id);
  }
  return rows;
}
export function correctionPaperTarget(href:unknown) {
  if(typeof href!=="string"||!studyLink(href))return;
  const u=new URL(href,"https://notes.invalid");
  const parts=u.pathname.split("/");
  if(u.origin!=="https://notes.invalid"||parts.length!==5||parts[4]!=="past-papers")return;
  const keys=u.searchParams.getAll("focusPaper");
  if(keys.length!==1||!keys[0]||keys[0].length>1300||/[\u0000-\u001f\u007f]/.test(keys[0]))return;
  return {archive:parts.slice(1,4).join("/"),key:keys[0],href:u.pathname+"?"+new URLSearchParams({focusPaper:keys[0]})};
}
