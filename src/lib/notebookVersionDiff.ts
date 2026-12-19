import type {JSONContent} from "@tiptap/core";

export type NotebookVersionRow={kind:"added"|"removed"|"format"|"same";text:string;type:string};
type Block={text:string;type:string;key:string;raw:string};
const blockCap=225;
function words(node:JSONContent):string {
  if(node.type==="text")return node.text??"";
  if(node.type==="notebookMath"||node.type==="inlineMath")return String(node.attrs?.formula??node.attrs?.latex??"");
  if(node.type==="notebookToggle")return String(node.attrs?.title??"Toggle")+" "+(node.content??[]).map(words).join(" ");
  if(node.type==="hardBreak")return "\n";
  return (node.content??[]).map(words).join(node.type==="paragraph"||node.type==="heading"?"":" ");
}
function blockList(doc:JSONContent,cap:number){
  return (doc.content??[]).slice(0,cap).map(node=>{
    const text=words(node).trim().slice(0,360);
    const type=node.type??"paragraph";
    return {text,type,key:type+"\0"+text,raw:JSON.stringify(node)};
  });
}
function row(kind:NotebookVersionRow["kind"],value:Block):NotebookVersionRow {
  return {kind,text:value.text||"Empty "+(value.type==="horizontalRule"?"divider":value.type),type:value.type};
}

/** A bounded block-by-block comparison; never renders stored HTML. */
export function diffNotebookVersion(saved:JSONContent,current:JSONContent){
  const a=blockList(saved,blockCap),b=blockList(current,blockCap);
  const stride=b.length+1;
  const lcs=new Uint16Array((a.length+1)*stride);
  for(let i=a.length-1;i>=0;i--)for(let j=b.length-1;j>=0;j--)
    lcs[i*stride+j]=a[i].key===b[j].key?1+lcs[(i+1)*stride+j+1]:Math.max(lcs[(i+1)*stride+j],lcs[i*stride+j+1]);
  const rows:NotebookVersionRow[]=[];
  let i=0,j=0;
  while(i<a.length||j<b.length){
    if(i<a.length&&j<b.length&&a[i].key===b[j].key){
      const kind=a[i].raw===b[j].raw?"same":words((saved.content??[])[i])===words((current.content??[])[j])?"format":"removed";
      rows.push(row(kind,a[i]));
      if(kind==="removed")rows.push(row("added",b[j]));
      i++;j++;continue;
    }
    if(i<a.length&&(j===b.length||lcs[(i+1)*stride+j]>=lcs[i*stride+j+1]))rows.push(row("removed",a[i++]));
    else rows.push(row("added",b[j++]));
  }
  return {rows,limited:(saved.content?.length??0)>blockCap||(current.content?.length??0)>blockCap};
}
