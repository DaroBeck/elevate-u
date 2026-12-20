export const maxNotebookPdfPreviewPages=100;
export const notebookPdfMarkLimits={count:50,title:100,text:500,axis:10_000,minSide:100} as const;
export const notebookPdfMarkColors={
  amber:{label:"Amber",fill:"#ffbf38"}, violet:{label:"Violet",fill:"#a484ff"},
  mint:{label:"Mint",fill:"#36cba1"}, pink:{label:"Pink",fill:"#ff80b2"},
} as const;
export type NotebookPdfMarkColor=keyof typeof notebookPdfMarkColors;
export type NotebookPdfRegion={x:number;y:number;width:number;height:number};
export type NotebookPdfMarkInput={page:number;title:string;text:string;color:NotebookPdfMarkColor;region?:NotebookPdfRegion};
export type NotebookPdfMark=NotebookPdfMarkInput&{id:string;createdAt:number;updatedAt:number};

export const isNotebookPdfMarkColor=(value:unknown):value is NotebookPdfMarkColor=>typeof value==="string"&&Object.prototype.hasOwnProperty.call(notebookPdfMarkColors,value);
const uuidPattern=/^[a-zA-Z0-9_-]{1,128}$/;
const clean=(value:string,maximum:number)=>value.normalize("NFC")
  .replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g," ")
  .trim().slice(0,maximum);
const axis=notebookPdfMarkLimits.axis;
const integer=(n:unknown):n is number=>typeof n==="number"&&Number.isSafeInteger(n);
export const isNotebookPdfPage=(n:unknown):n is number=>integer(n)&&n>=1&&n<=maxNotebookPdfPreviewPages;
export const isNotebookPdfId=(id:unknown):id is string=>typeof id==="string"&&uuidPattern.test(id);
export function notebookPdfRegion(input:unknown):NotebookPdfRegion|null {
  if(!input||typeof input!=="object")return null;
  const {x,y,width,height}=input as Partial<NotebookPdfRegion>;
  if(!integer(x)||!integer(y)||!integer(width)||!integer(height)||x<0||y<0||
    width<notebookPdfMarkLimits.minSide||height<notebookPdfMarkLimits.minSide||
    x+width>axis||y+height>axis)return null;
  return {x,y,width,height};
}
export function makeNotebookPdfRegion(a:[number,number],b:[number,number]) {
  return notebookPdfRegion({x:Math.min(a[0],b[0]),y:Math.min(a[1],b[1]),width:Math.abs(a[0]-b[0]),height:Math.abs(a[1]-b[1])});
}
export function notebookPdfPoint(x:number,y:number,bounds:Pick<DOMRect,"left"|"top"|"width"|"height">):[number,number] {
  const scale=(n:number,denominator:number)=>denominator>0 ? Math.round(Math.max(0,Math.min(1,n/denominator))*axis):0;
  return [scale(x-bounds.left,bounds.width),scale(y-bounds.top,bounds.height)];
}
export function readNotebookPdfMarkInput(input:unknown):NotebookPdfMarkInput|null {
  if(!input||typeof input!=="object")return null;
  const {page,title,text,color,region}=input as Partial<NotebookPdfMarkInput>;
  if(!isNotebookPdfPage(page)||typeof title!=="string"||typeof text!=="string"||!isNotebookPdfMarkColor(color))return null;
  const rectangle=region===undefined?undefined:notebookPdfRegion(region);
  if(rectangle===null)return null;
  return {page,title:clean(title,notebookPdfMarkLimits.title).replace(/\s+/g," ")||`Page ${page}`,
    text:clean(text,notebookPdfMarkLimits.text),color,...rectangle&&{region:rectangle}};
}
function readNotebookPdfMark(value:unknown):NotebookPdfMark|null {
  const source=readNotebookPdfMarkInput(value);
  if(!source)return null;
  const {id,createdAt,updatedAt}=value as Partial<NotebookPdfMark>;
  if(!isNotebookPdfId(id)||!integer(createdAt)||createdAt<0||!integer(updatedAt)||updatedAt<createdAt)return null;
  return {...source,id,createdAt,updatedAt};
}
export function readNotebookPdfMarks(input:unknown):NotebookPdfMark[]|null {
  if(input===undefined)return [];
  if(!Array.isArray(input)||input.length>notebookPdfMarkLimits.count)return null;
  const marks:NotebookPdfMark[]=[];
  const ids=new Set<string>();
  for(const value of input){
    const mark=readNotebookPdfMark(value);
    if(!mark||ids.has(mark.id))return null;
    marks.push(mark);ids.add(mark.id);
  }
  return marks.sort((a,b)=>a.page-b.page||a.createdAt-b.createdAt);
}

export function notebookPdfNoteHref(noteId:string,attachmentId:string,page:number) {
  if(!isNotebookPdfId(noteId)||!isNotebookPdfId(attachmentId)||!isNotebookPdfPage(page))return null;
  const query=new URLSearchParams({view:"notebook",noteId,attachment:attachmentId,pdfPage:String(page)});
  return "/hub?"+query.toString();
}
export function readNotebookPdfNoteHref(search:URLSearchParams,noteId:string) {
  const attachmentId=search.get("attachment"), value=search.get("pdfPage");
  const page=value&&/^\d{1,3}$/.test(value)?Number(value):0;
  if(search.get("view")!=="notebook"||search.get("noteId")!==noteId||!isNotebookPdfId(attachmentId)||!isNotebookPdfPage(page))return null;
  return {attachmentId,page};
}
