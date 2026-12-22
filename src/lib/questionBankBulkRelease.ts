import { webpSize, type ZipEntry } from "./questionBankBulkZip";
import type { BankImage } from "./questionBankIndex";
type Paper = { code:string;sitting:string;year:number;label:string;title:string;qp:string;ms:string;er?:string;erc?:string;tier?:string;lg?:string };
type Part = { p:number;ref:string;m:number;f:string;d:string;c:string[];t:string;q:BankImage[];st?:BankImage[];ms?:BankImage[];s?:string[];a?:string;e?:string[];ln?:1;au?:string;bx?:number[][];pg?:number[];qc?:string[] };
export type BulkBank = Record<string,{prefix:string;papers:Paper[];parts:Part[]}>;
export type BulkIssue = { severity:"block"|"review"; route:string; question:string; message:string };
export type BulkReview = { issues:BulkIssue[]; added:number; changed:number; removed:number; unchanged:number; imagesNew:number; imagesReplace:number; changes:{route:string;id:string;kind:"Added"|"Changed"|"Removed";fields:string[]}[] };
const keys = (value: object, allowed: string[])=>Object.keys(value).every(k=>allowed.includes(k));
const object = (x:unknown):x is Record<string,unknown>=>Boolean(x&&typeof x==="object"&&!Array.isArray(x));
const plain = (x:unknown,max=500): x is string=>typeof x==="string"&&x.length<=max&&!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(x);
const integer = (x:unknown,min:number,max:number):x is number=>typeof x==="number"&&Number.isSafeInteger(x)&&x>=min&&x<=max;
const list = (x:unknown,max=100)=>Array.isArray(x)&&x.length<=max&&x.every(s=>plain(s,300));
const cropKey=/^[a-f0-9]{16}$/;
const safe=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"");
const paperId=(paper:Paper)=>JSON.stringify([paper.year,paper.sitting,paper.code,paper.tier??"",paper.lg??""]);
const rowId=(route:string,paper:Paper,part:Part)=>[safe(route),paper.year,safe(paper.sitting),safe(paper.code),safe(part.ref)].join("-");
function canonical(x:unknown):string {
  if(Array.isArray(x))return "["+x.map(canonical).join(",")+"]";
  if(object(x))return "{"+Object.keys(x).sort().map(k=>JSON.stringify(k)+":"+canonical(x[k])).join(",")+"}";
  return JSON.stringify(x)??"null";
}
export async function digest(value:Uint8Array<ArrayBuffer>) {
  const valueHash=await crypto.subtle.digest("SHA-256",value);
  return Array.from(new Uint8Array(valueHash), n=>n.toString(16).padStart(2,"0")).join("");
}
export async function bankDigest(value:BulkBank) {return digest(new TextEncoder().encode(canonical(value)));}
function validPaper(value:unknown):value is Paper {
  if(!object(value)||!keys(value,["code","sitting","year","label","title","qp","ms","er","erc","tier","lg"]))return false;
  return ["code","sitting","label","title"].every(k=>plain(value[k],300)&&Boolean(value[k]))&&integer(value.year,1900,2200)&&
    ["qp","ms","er"].every(k=>value[k]===undefined||plain(value[k],2048))&&Boolean(value.qp)&&
    ["erc","tier","lg"].every(k=>value[k]===undefined||plain(value[k],300));
}
function validCrop(x:unknown):x is BankImage {
  return Array.isArray(x)&&x.length===3&&typeof x[0]==="string"&&cropKey.test(x[0])&&integer(x[1],1,16000)&&integer(x[2],1,16000)&&x[1]*x[2]<=30_000_000;
}
function validPart(x:unknown,papers:number):x is Part {
  if(!object(x)||!keys(x,["p","ref","m","f","d","c","t","q","st","ms","s","a","e","ln","au","bx","pg","qc"]))return false;
  const validCrops=(value:unknown)=>Array.isArray(value)&&value.length<=40&&value.every(validCrop);
  if(!integer(x.p,0,papers-1)||!plain(x.ref,64)||!x.ref.trim()||!integer(x.m,1,200)||!["structured","extended-response","multiple-choice"].includes(String(x.f))||
    !["warm-up","core","stretch","challenge"].includes(String(x.d))||!list(x.c)||!plain(x.t,2000)||!validCrops(x.q)||
    !Array.isArray(x.q)||!x.q.length||[x.st,x.ms].some(a=>a!==undefined&&!validCrops(a))||
    [x.s,x.e,x.qc].some(a=>a!==undefined&&!list(a))||(x.a!==undefined&&(!plain(x.a,40)||!/^[A-D]+(?:\/[A-D]+)*$/.test(x.a)))||
    (x.ln!==undefined&&x.ln!==1)||(x.au!==undefined&&(!plain(x.au,160)||!/^[a-z0-9][a-z0-9._-]*\.mp3$/i.test(x.au)))||
    (x.pg!==undefined&&(!Array.isArray(x.pg)||x.pg.length!==3||!x.pg.every(n=>integer(n,0,1000)))))return false;
  const crops=x.q as BankImage[];
  if(x.bx!==undefined&&(!Array.isArray(x.bx)||x.bx.length>200||!x.bx.every(box=>{
    if(!Array.isArray(box)||box.length!==5||!integer(box[0],0,crops.length-1)||!box.slice(1).every(v=>typeof v==="number"&&Number.isFinite(v)))return false;
    const [,l,t,r,b]=box as number[];const crop=crops[box[0]];
    return l>=0&&t>=0&&r>l&&b>t&&r<=crop[1]+1&&b<=crop[2]+1;
  })))return false;
  return true;
}
const allCrops=(row:Part)=>[...row.q,...(row.st??[]),...(row.ms??[])];
export function reviewBulkRelease(baseline:BulkBank, candidate:unknown, zip:readonly ZipEntry[], knownTopics:Record<string,string[]>={}):BulkReview {
  const review:BulkReview={issues:[],added:0,changed:0,removed:0,unchanged:0,imagesNew:0,imagesReplace:0,changes:[]};
  const issue=(severity:BulkIssue["severity"],route:string,question:string,message:string)=>review.issues.push({severity,route,question,message});
  const baselineRoutes=Object.keys(baseline);
  if(!object(candidate)||Object.keys(candidate).length!==baselineRoutes.length||!baselineRoutes.every(r=>Object.hasOwn(candidate,r))){
    issue("block","Bank","Index","Index must contain exactly the selected bank’s routes, including any shared AS/A Level route.");return review;
  }
  const oldCrops=new Map<string,string>(), referenced=new Map<string,string>(), imageSizes=new Map<string,string>();
  for(const old of Object.values(baseline))for(const row of old.parts)for(const [key,w,h] of allCrops(row))oldCrops.set(key,w+"x"+h);
  for(const item of zip){
    const key=item.name.replace(/\.webp$/,""), size=webpSize(item.bytes);
    if(!/^[a-f0-9]{16}\.webp$/.test(item.name)||!size||size[0]*size[1]>30_000_000||imageSizes.has(key)){
      issue("block","Bank",item.name,"Duplicate, oversized or invalid WebP header.");continue;
    }
    imageSizes.set(key,size.join("x"));
    if(oldCrops.has(key))review.imagesReplace++;else review.imagesNew++;
  }
  for(const route of baselineRoutes){
    const old=baseline[route], raw=candidate[route];
    if(!object(raw)||!keys(raw,["prefix","papers","parts"])||raw.prefix!==old.prefix||
      !Array.isArray(raw.papers)||raw.papers.length>4000||!raw.papers.every(validPaper)||!Array.isArray(raw.parts)||raw.parts.length>30_000){
      issue("block",route,"Index","Invalid route, prefix, paper array or question array.");continue;
    }
    const papers=raw.papers as Paper[], oldPapers=new Map(old.papers.map(p=>[paperId(p),p]));
    const seenPapers=new Set<string>();
    papers.forEach(p=>{
      const key=paperId(p), previous=oldPapers.get(key);
      if(seenPapers.has(key))issue("block",route,p.code,"Duplicated paper identity.");
      seenPapers.add(key);
      if(!previous||canonical(p)!==canonical(previous)){
        issue("block",route,p.code+" · "+p.sitting,"Paper metadata or source is not an exact match to the current bank. Verify new editions separately before bulk import.");
      }
    });
    const oldRows=new Map(old.parts.map(row=>[rowId(route,old.papers[row.p],row),row]));
    const seen=new Set<string>(), topics=new Set(knownTopics[route]??[]);
    for(let n=0;n<raw.parts.length;n++){
      const row=raw.parts[n];
      if(!validPart(row,papers.length)){issue("block",route,"Row "+(n+1),"Invalid question fields, crop dimensions, marks, page metadata or answer boxes.");continue;}
      const paper=papers[row.p], id=rowId(route,paper,row), previous=oldRows.get(id);
      if(seen.has(id)){issue("block",route,id,"Duplicate question ID (same identity after normalisation).");continue;}
      seen.add(id);
      for(const [key,w,h] of allCrops(row)){
        const dims=w+"x"+h, existing=referenced.get(key);
        if(existing&&existing!==dims)issue("block",route,id,"Conflicting dimensions for crop "+key);
        referenced.set(key,dims);
        if((imageSizes.get(key)??oldCrops.get(key))!==dims)issue("block",route,id,"Missing crop or mismatched dimensions: "+key);
      }
      if(!previous) {review.added++;review.changes.push({route,id,kind:"Added",fields:[]});}
      else {
        const fields=[...new Set([...Object.keys(previous),...Object.keys(row)])].filter(k=>k!=="p"&&canonical(previous[k as keyof Part])!==canonical(row[k as keyof Part]));
        if(fields.length){review.changed++;review.changes.push({route,id,kind:"Changed",fields});}
        else review.unchanged++;
      }
      if(!previous||canonical(previous.pg)!==canonical(row.pg)){
        if(row.pg?.some(n=>n>0))issue("block",route,id,"New page locators require separately verified original PDF evidence.");
      }
      if(row.au&&row.au!==previous?.au)issue("block",route,id,"New audio requires an independently reviewed audio import.");
      if(!row.ms?.length&&(!previous||previous.ms?.length))issue("review",route,id,"No mark-scheme crop; confirm the source companion.");
      if((!previous||canonical(previous.c)!==canonical(row.c))&&topics.size&&row.c.some(code=>!topics.has(code)))issue("review",route,id,"A topic tag is not present in the current outline; verify the specification.");
      if((!previous||canonical(previous.c)!==canonical(row.c))&&!row.c.length)issue("review",route,id,"Question is missing topic tags.");
    }
    for(const [id] of oldRows)if(!seen.has(id)){review.removed++;review.changes.push({route,id,kind:"Removed",fields:[]});issue("block",route,id,"Existing question would be removed. Use a reviewed individual correction rather than deleting a bank row.");}
  }
  for(const [key] of imageSizes)if(!referenced.has(key))issue("block","Bank",key,"ZIP contains an unreferenced image.");
  if(review.imagesReplace)issue("review","Bank","ZIP",review.imagesReplace+" existing crop keys would be replaced. Check content carefully; this may affect sibling routes.");
  return review;
}
