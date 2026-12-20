import type { PDFDocumentProxy } from "pdfjs-dist";
type PdfPage=Awaited<ReturnType<PDFDocumentProxy["getPage"]>>;
type TextContent=Awaited<ReturnType<PdfPage["getTextContent"]>>;

export const notebookPdfTextLimits={pages:60,timeMs:5000,pageTimeMs:2800,pageChars:28_000,totalChars:360_000,resultPages:32,queryChars:100} as const;
export type NotebookPdfTextSource=Pick<PDFDocumentProxy,"numPages"|"getPage">;
export type NotebookPdfTextPage={text:string;limited:boolean};
type Match={before:string;matched:string;after:string};
export type NotebookPdfTextMatch=Match&{page:number;count:number;limited:boolean};
export type NotebookPdfSearchResult={
  matches:NotebookPdfTextMatch[]; checked:number; available:number;
  textPages:number; failed:number; shortened:number; stopped?:"time"|"text"|"results";
};

const stripControls = (input:string)=>input.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,"");
const normalized = (input:string)=>stripControls(input).normalize("NFC").replace(/\s+/g," ").trim();
export const notebookPdfQuery=(input:string)=>normalized(input).slice(0,notebookPdfTextLimits.queryChars);

export function findNotebookPdfText(text:string,input:string): (Match&{count:number})|null {
  const source=normalized(text).slice(0,notebookPdfTextLimits.pageChars), query=notebookPdfQuery(input);
  if(!source||!query)return null;
  const literal=query.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
  const regex=new RegExp(literal,"giu");
  let start=0,end=0,count=0;
  for(const occurrence of source.matchAll(regex)){
    if(!count){start=occurrence.index??0;end=start+occurrence[0].length;}
    count++;
  }
  if(!count)return null;
  const left=Math.max(0,start-45),right=Math.min(source.length,end+72);
  return {before:(left>0?"…":"")+source.slice(left,start),matched:source.slice(start,end),after:source.slice(end,right)+(right<source.length?"…":""),count};
}

function signalRace<T>(promise:Promise<T>,signal:AbortSignal) {
  return new Promise<T>((resolve,reject)=>{
    const abort=()=>reject(signal.reason instanceof Error ? signal.reason : new DOMException("PDF text search was cancelled.","AbortError"));
    if(signal.aborted){abort();void promise.catch(()=>undefined);return;}
    signal.addEventListener("abort",abort,{once:true});
    void promise.then(resolve,reject).finally(()=>signal.removeEventListener("abort",abort));
  });
}

async function streamNotebookPdfText(doc:NotebookPdfTextSource,pageNumber:number,signal:AbortSignal,maximum:number):Promise<NotebookPdfTextPage> {
  const page=await signalRace(doc.getPage(pageNumber),signal);
  const reader=page.streamTextContent({includeMarkedContent:false}).getReader() as ReadableStreamDefaultReader<TextContent>;
  let text="",limited=false,finished=false;
  try{
    while(text.length<maximum){
      const batch=await signalRace(reader.read(),signal);
      if(batch.done){finished=true;break;}
      for(const item of batch.value.items){
        if(!("str" in item)||typeof item.str!=="string")continue;
        const remaining=maximum-text.length;
        if(remaining<=0){limited=true;break;}
        const line=stripControls(item.str.slice(0,remaining));
        text+=line+(item.hasEOL?"\n":line.endsWith(" ")? "":" ");
        if(item.str.length>remaining){limited=true;break;}
      }
      if(limited)break;
    }
  }finally{
    if(!finished)void reader.cancel().catch(()=>undefined);
  }
  return {text:text.slice(0,maximum).replace(/[\t ]+\n/g,"\n").trim(),limited:limited||!finished};
}

export async function readNotebookPdfPageText(doc:NotebookPdfTextSource,pageNumber:number,signal:AbortSignal):Promise<NotebookPdfTextPage> {
  // Bound page extraction independently from a user cancellation or viewer close.
  const gate=new AbortController(), abort=()=>gate.abort(signal.reason);
  if(signal.aborted)abort();else signal.addEventListener("abort",abort,{once:true});
  const timeout=setTimeout(()=>gate.abort(new Error("This page took too long to read. Try again or download the PDF.")),notebookPdfTextLimits.pageTimeMs);
  try{return await streamNotebookPdfText(doc,pageNumber,gate.signal,notebookPdfTextLimits.pageChars);}
  finally{clearTimeout(timeout);signal.removeEventListener("abort",abort);}
}

export async function searchNotebookPdfText(doc:NotebookPdfTextSource,input:string,signal:AbortSignal,onPage?: (checked:number,planned:number)=>void):Promise<NotebookPdfSearchResult>{
  const result:NotebookPdfSearchResult={matches:[],checked:0,available:Math.max(0,doc.numPages),textPages:0,failed:0,shortened:0};
  const query=notebookPdfQuery(input);
  if(!query)return result;
  const planned=Math.min(notebookPdfTextLimits.pages,result.available);
  const stop=new AbortController(), cancel=()=>stop.abort(signal.reason);
  if(signal.aborted)cancel();else signal.addEventListener("abort",cancel,{once:true});
  let chars=0,timedOut=false;
  const timeout=setTimeout(()=>{timedOut=true;stop.abort(new Error("PDF search time limit reached."));},notebookPdfTextLimits.timeMs);
  try{
    for(let page=1;page<=planned;page++){
      if(signal.aborted)throw signal.reason;
      try{
        const length=Math.min(notebookPdfTextLimits.pageChars,notebookPdfTextLimits.totalChars-chars);
        if(length<1){result.stopped="text";break;}
        const readable=await streamNotebookPdfText(doc,page,stop.signal,length);
        chars+=readable.text.length;
        if(readable.limited)result.shortened++;
        if(readable.text){result.textPages++;
          const matched=findNotebookPdfText(readable.text,query);
          if(matched)result.matches.push({...matched,page,limited:readable.limited});
        }
      }catch(error){
        if(signal.aborted)throw error;
        if(timedOut){result.stopped="time";break;}
        result.failed++;
      }
      result.checked=page;onPage?.(page,planned);
      if(result.matches.length>=notebookPdfTextLimits.resultPages&&page<planned){result.stopped="results";break;}
    }
    return result;
  }finally{clearTimeout(timeout);signal.removeEventListener("abort",cancel);}
}
