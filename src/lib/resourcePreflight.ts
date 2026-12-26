import { archiveDocumentStatuses, archiveDocumentStatusLabel } from "./paperDocumentAvailability";
import { paperDocuments } from "./resourceInbox";
import type { PastPaper } from "./pastPapers";
import { indexedRepairs } from "./staffRepairQueue";
import { inspectBankQuality } from "./questionBankQuality";
import type { BankQuestionRef } from "./questionBankIndex";

export type ResourceCheck = { label:string; url?:string; state:"missing"|"review"|"unavailable"|"dead"|"listed"; detail:string };
export type LinkHealth = {url:string; label:string; state:"reachable"|"missing"|"unavailable"|"unverified"; detail:string};
const officialHosts=new Set(["www.aqa.org.uk","filestore.aqa.org.uk","cdn.sanity.io","www.ocr.org.uk","qualifications.pearson.com","www.wjec.co.uk","www.eduqas.co.uk","www.ccea.org.uk","ccea.org.uk","www.sqa.org.uk","www.cambridgeinternational.org","www.oxfordaqa.com","www.ibo.org","apcentral.collegeboard.org","apstudents.collegeboard.org"]);

/** Website checks never fetch submitted URLs. A caller must supply only current
 * catalogue URLs as well as passing this exact publisher allowlist. Redirects
 * are never followed; no generic proxy or external request function is exposed. */
export function permittedPreflightUrl(value:string) {
  try {
    const url=new URL(value);
    return url.protocol==="https:"&&officialHosts.has(url.hostname)&&(url.hostname!=="cdn.sanity.io"||url.pathname.startsWith("/files/p28bar15/"))&&!url.port&&!url.username&&!url.password&&!url.hash&&/\.pdf$/i.test(url.pathname);
  } catch {return false;}
}
export function classifyPreflightResponse(status:number,type:string):LinkHealth["state"] {
  if(status===404||status===410)return "missing";
  if(status>=200&&status<300&&/^(application\/pdf|application\/octet-stream)(?:;|$)/i.test(type))return "reachable";
  if([401,403,405,429,503].includes(status))return "unavailable";
  return "unverified";
}
export async function checkCatalogueLink(url:string,label:string,fetcher:typeof fetch=fetch):Promise<LinkHealth> {
  if(!permittedPreflightUrl(url))return {url,label,state:"unverified",detail:"Not a direct allowlisted publisher PDF; review manually."};
  const head=()=>fetcher(url,{method:"HEAD",redirect:"manual",cache:"no-store",signal:AbortSignal.timeout(4500)});
  try {
    const first=await head(), status=first.status;
    let state=classifyPreflightResponse(status,first.headers.get("content-type")??"");
    if(state==="missing"){
      const second=await head();
      if(second.status!==status)state="unverified";
    }
    return {url,label,state,detail:state==="missing"?`HTTP ${status} twice; current publisher link appears missing.`:state==="reachable"?`HTTP ${status}; publisher reports a PDF or binary document (not full-file verification).`:state==="unavailable"?`HTTP ${status}; publisher denied, throttled or could not service this check. Not counted as broken.`:`HTTP ${status}; result inconclusive; redirects were not followed.`};
  }catch{return {url,label,state:"unverified",detail:"Network or timeout; source not verified."};}
}
export function resourcePreflight(route:string,specs:readonly {label:string;url:string}[],papers:readonly PastPaper[],questions:readonly BankQuestionRef[],oldBroken:ReadonlyMap<string,number>,knownTopics?:ReadonlySet<string>):ResourceCheck[] {
  const results:ResourceCheck[]=[];
  const link=(label:string,url:string)=>{
    const checked=oldBroken.get(url);
    if(checked===404||checked===410)results.push({label,url,state:"dead",detail:`Recorded HTTP ${checked}; recheck before replacing.`});
    else if(!/^https:\/\//i.test(url)&&!/^\/(?![\/\\])/.test(url))results.push({label,url,state:"review",detail:"Non-HTTPS or invalid listed link; verify the source."});
  };
  if(!specs.length)results.push({label:"Specification",state:"review",detail:"No specification is indexed; verify the publisher."});
  for(const spec of specs)link(spec.label,spec.url);
  if(!papers.length)results.push({label:"Past papers",state:"review",detail:"No listed paper records; verify availability or future first sitting."});
  for(const paper of papers){
    const name=[paper.session,paper.code,paper.title].filter(Boolean).join(" · ");
    for(const doc of paperDocuments(paper)){
      if(doc.url)link(name+" · "+doc.label,doc.url);
      else if(doc.field.startsWith("extra-"))results.push({label:name+" · "+doc.label,state:"missing",detail:"Listed supporting document has no file link."});
    }
    for(const doc of archiveDocumentStatuses(paper,false)){
      if(doc.state==="not-applicable"||doc.state==="not-released")continue;
      results.push({label:name+" · "+doc.document,state:doc.state==="missing"?"missing":"review",detail:archiveDocumentStatusLabel[doc.state]+". A generic missing insert cannot be inferred; confirm what the printed cover requires."});
    }
  }
  for(const finding of [...indexedRepairs("/"+route+"/question-bank",questions),...inspectBankQuality("/"+route+"/question-bank",questions,knownTopics)]){
    results.push({label:finding.item,state:finding.status==="unavailable"?"unavailable":"review",detail:finding.evidence,url:finding.href});
  }
  return results;
}
export function catalogueLinkTargets(specs:readonly {label:string;url:string}[], papers:readonly PastPaper[],questions:readonly BankQuestionRef[]){
  const targets=new Map<string,string>();
  for(const spec of specs)targets.set(spec.url,spec.label);
  for(const paper of papers)for(const doc of paperDocuments(paper))if(doc.url)targets.set(doc.url,[paper.session,paper.code,doc.label].filter(Boolean).join(" · "));
  for(const q of questions){
    if(q.questionPdf&&!targets.has(q.questionPdf))targets.set(q.questionPdf,q.sitting+" · "+q.paperCode+" · Question paper");
    if(q.schemePdf&&!targets.has(q.schemePdf))targets.set(q.schemePdf,q.sitting+" · "+q.paperCode+" · Mark scheme");
  }
  return [...targets].map(([url,label])=>({url,label}));
}
