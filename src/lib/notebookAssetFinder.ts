import type {NotebookAttachmentMetadata} from "./notebookAttachments";

export type NotebookAssetResult={file:NotebookAttachmentMetadata;page?:number;heading:string;snippet:string};
const normalize=(text:string)=>text.normalize("NFKD").replace(/\p{Diacritic}/gu,"").toLowerCase();

export function findNotebookAssets(rows:readonly NotebookAttachmentMetadata[],query:string,type:"all"|"pdf"|"images"|"marked"="all"){
  const terms=normalize(query).trim().slice(0,180).split(/\s+/).filter(Boolean).slice(0,12);
  const matches=(text:string)=>terms.length===0||terms.every(term=>normalize(text).includes(term));
  const result:NotebookAssetResult[]=[];
  for(const file of rows){
    const isPdf=file.type==="application/pdf";
    if(type==="pdf"&&!isPdf||type==="images"&&isPdf||type==="marked"&&!file.pdfMarks?.length)continue;
    const base=file.name+" "+file.caption;
    if(matches(base))result.push({file,heading:file.name,snippet:file.caption});
    if(terms.length){
      for(const mark of file.pdfMarks??[]){
        const markWords=mark.title+" "+mark.text;
        if(matches(base+" "+markWords)&&normalize(markWords).split(/\s+/).some(word=>terms.some(term=>word.includes(term))))
          result.push({file,page:mark.page,heading:mark.title||"PDF mark",snippet:mark.text.slice(0,180)});
      }
    }
  }
  return result.sort((a,b)=>Number(Boolean(b.page))-Number(Boolean(a.page))||b.file.createdAt-a.file.createdAt||a.heading.localeCompare(b.heading));
}
