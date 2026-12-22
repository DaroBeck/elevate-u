import type { BankQuestionRef } from "./questionBankIndex";
import { repairQuestionHref, type RepairFinding } from "./staffRepairQueue";

// These are review signals, not automatic editorial decisions. A valid shared
// stem on different question parts is not a duplicate; numbering is compared
// only within the same exact source edition.
const sourceIdentity=(q:BankQuestionRef)=>JSON.stringify([q.sitting,q.paperCode,q.questionPdf,q.schemePdf]);
const referenceKey=(ref:string)=>ref.toLowerCase().replace(/\s+/g,"").replace(/^0+(?=\d)/,"");
const plausibleReference=/^\d+(?:[.][0-9A-Za-z]+|\([A-Za-z0-9]+\))*$/;
const contextWord=/\b(?:figure|diagram|graph|chart|picture|photograph|table|map|source|extract|insert)\b|\b(?:shown above|shown below|previous page)\b/i;
function repeated(keys:string[]) {return new Set(keys).size!==keys.length;}
function imageKeys(q:BankQuestionRef) {return q.images?.question.map(image=>image[0]) ?? [];}

export function inspectBankQuality(page:string, questions:readonly BankQuestionRef[], knownCodes?:ReadonlySet<string>):RepairFinding[] {
  const findings:RepairFinding[]=[];
  const references=new Map<string,BankQuestionRef[]>();
  const ownCrops=new Map<string,BankQuestionRef[]>();
  for(const q of questions) {
    const source=sourceIdentity(q);
    const ref=source+"|"+referenceKey(q.ref);
    references.set(ref,[...(references.get(ref)??[]),q]);
    const own=imageKeys(q);
    if(own.length) {
      const crop=source+"|"+own.join(",");
      ownCrops.set(crop,[...(ownCrops.get(crop)??[]),q]);
    }
  }
  for(const q of questions) {
    const issue=(code:string,evidence:string,status:RepairFinding["status"]="review")=>findings.push({
      id:"quality:"+code+":"+q.id,category:"quality",page,item:`${q.sitting} · ${q.paperCode} · Q${q.ref}`,
      evidence,status,reportIds:[],href:repairQuestionHref(page,q.id),
    });
    const exact=references.get(sourceIdentity(q)+"|"+referenceKey(q.ref)) ?? [];
    if(exact.length>1) issue("duplicate-ref","The exact paper has more than one indexed record for this question number. Check whether the source contains alternatives before merging.", "review");
    if(!plausibleReference.test(q.ref.trim()) || /^0+(?:$|[.(])/.test(q.ref)) {
      issue("number","The printed question number could not be represented as a normal numeric question/part label; verify its numbering against the paper.");
    }
    if(!Number.isSafeInteger(q.marks)||q.marks<=0) issue("marks","The indexed mark value is not a positive whole number.","confirmed");
    const images=q.images;
    if(images) {
      const own=imageKeys(q), stem=images.stem.map(image=>image[0]);
      if(repeated(own)||repeated(stem)||stem.some(key=>own.includes(key))){
        issue("duplicate-context","The same crop is repeated within this question or appears as both its stem and question; inspect the layout for duplicated text.");
      }
      const duplicates=own.length ? ownCrops.get(sourceIdentity(q)+"|"+own.join(",")) ?? [] : [];
      if(duplicates.some(other=>referenceKey(other.ref)!==referenceKey(q.ref))) {
        issue("duplicate-question","A different numbered part on this same paper has exactly the same question crop sequence; inspect both against the original paper.");
      }
      // Only flag extremely short, figure-referencing questions without a separate
      // context crop. Do not assume all references need a stem: some have graphics
      // embedded in the question, and genuine short questions are common.
      if(own.length && !stem.length && contextWord.test(q.preview||q.title) &&
        images.question.every(([,w,h])=>w>0&&h>0&&h<100&&h/w<0.14)) {
        issue("context","References a figure, table or source, but only a very short crop and no separate context are indexed. Check for missing stem or diagram.");
      }
      if(q.cropQuality?.length) {
        issue("edge","Source crop pixel check found ink continuing to a crop edge ("+q.cropQuality.join(", ")+"). Check the original page for clipped diagrams or text; continuations may be intentional.");
      }
      if(q.boxes?.some(box=>![box.left,box.top,box.width,box.height].every(Number.isFinite)||box.left<0||box.top<0||box.width<=0||box.height<=0||box.left+box.width>1.005||box.top+box.height>1.005||!own.includes(box.image))) {
        issue("box","An interactive answer box extends outside its indexed crop or has no matching crop.","confirmed");
      }
    }
    if(knownCodes?.size && !q.legacySpec && q.codes.some(code=>!knownCodes.has(code))) {
      issue("tag","Some topic tags do not match the current Question Bank outline: "+q.codes.filter(code=>!knownCodes.has(code)).join(", ")+". Check the board specification before relabelling.");
    }
  }
  // Duplicate IDs themselves must never create duplicate React list keys.
  return [...new Map(findings.map(item=>[item.id,item])).values()];
}
