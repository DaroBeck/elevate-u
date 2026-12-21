import { isSpoilerDocument } from "./paperPractice";
import { pastPaperKey, type PastPaper } from "./pastPapers";

export const reportStates = [["open","Open"],["in-review","In review"],["resolved","Resolved"],["dismissed","Dismissed"]] as const;
export const docFields = [["questionPaper","Question paper"],["markScheme","Mark scheme"],["examinerReport","Examiner’s report"]] as const;
const segment = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export type CourseRoute = {level:string; subject:string; board:string; section?:string};
export type ParsedReport = {
  kind:string; course:string; section:string; item:string; details:string; route?:CourseRoute; paperHash?:string; document?:string; questionId?:string;
};
export type PaperLink = {paperHash:string; field:string; url:string; originalUrl:string|null};
export function coursePath(route:CourseRoute) {
  return `/${route.level}/${route.subject}/${route.board}`;
}
export function parseReport(message:string):ParsedReport {
  const [header, ...details] = message.split("\n\n");
  const get = (name:string) => header?.split("\n").find(line=>line.startsWith(name+": "))?.slice(name.length+2) ?? "";
  const path = get("Page").split("/");
  const hash = get("Archive reference");
  const questionId = get("Question reference");
  return {
    kind:get("Resource report"), course:get("Course"), section:get("Section"), item:get("Document or sitting"),
    details:details.join("\n\n") || (header.startsWith("Resource report: ") ? "" : message),
    route:path[0]===""&&(path.length===4||path.length===5)&&path.slice(1).every(p=>p.length<=120&&segment.test(p))
      ? {level:path[1],subject:path[2],board:path[3],section:path[4]} : undefined,
    paperHash:/^[a-f0-9]{64}$/.test(hash) ? hash : undefined,
    document:get("File"),
    ...(/^[a-z0-9-]{1,240}$/.test(questionId) ? { questionId } : {}),
  };
}
export function paperReportLabel(paper:PastPaper) {
  return [paper.session,paper.title,paper.code].filter(Boolean).join(" · ").slice(0,120);
}
export function paperDocuments(paper:PastPaper, hideSpoilers = false) {
  return [
    ...docFields.map(([field,label])=>({field,label,url:paper[field]})),
    ...(paper.extras??[]).map(({label,url},index)=>({field:`extra-${index}`,label,url})),
  ].filter(doc => !hideSpoilers || (doc.field !== "markScheme" && doc.field !== "examinerReport" && !isSpoilerDocument(doc.label)));
}
export function validPaperDocument(field:string) {
  return docFields.some(([id])=>id===field) || /^extra-\d{1,2}$/.test(field);
}
export function publicReplacement(value:unknown):string|undefined {
  if(typeof value!=="string" || value.length>2048 || /[\\\s]/.test(value.trim()))return;
  try {
    const url = new URL(value.trim());
    // This URL is never fetched by the server and cannot be used as a redirect.
    // Accept HTTPS publisher/storage URLs only, not credentials, LAN or IP links.
    const host=url.hostname.toLowerCase().replace(/\.$/,"");
    if(url.protocol==="https:"&&!url.username&&!url.password&&!url.port &&
        /^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(host) && /\.[a-z][a-z0-9-]+$/.test(host) &&
        !/\.(test|local|localhost|internal|invalid|example|lan|onion)$/.test(host))return url.href;
  }catch{ /* rejected */ }
}
export function replacePaperDocuments(paper:PastPaper, edits:readonly PaperLink[]) {
  if (!edits.length) return paper;
  const replace=(field:string,original?:string)=>edits.find(x=>x.field===field&&x.originalUrl===(original??null))?.url??original;
  return {...paper,...Object.fromEntries(docFields.map(([field])=>[field,replace(field,paper[field])])),
    extras:paper.extras?.map((extra,index)=>({...extra,url:replace(`extra-${index}`,extra.url)!}))};
}
export function matchedReportPaper(report:ParsedReport,papers:readonly PastPaper[],hash:(key:string)=>string) {
  const matches=papers.filter(p=>report.paperHash?hash(pastPaperKey(p))===report.paperHash:report.item&&paperReportLabel(p)===report.item);
  return matches.length===1?matches[0]:undefined;
}
