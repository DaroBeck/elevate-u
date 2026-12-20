import type { JSONContent } from "@tiptap/core";

export const courseRichFonts = ["Arial", "Georgia", "Times New Roman", "Verdana", "Trebuchet MS", "Courier New"] as const;
export const courseRichSizes = ["12px", "14px", "16px", "18px", "20px", "24px", "28px", "32px"] as const;

type RichMark = { type:string; attrs?:Record<string,string> };
type RichNode = {
  type:string;
  attrs?:Record<string,string|number>;
  text?:string;
  content?:RichNode[];
  marks?:RichMark[];
};
export type CourseRichText = RichNode & { type:"doc"; content:RichNode[] };

// Keep the saved format small and independent of HTML. Unknown structural nodes
// are rejected; only explicitly supported visual attributes are copied out.
const blocks = new Set(["paragraph","heading","bulletList","orderedList","blockquote","horizontalRule"]);
const inline = new Set(["text","hardBreak"]);
const marks = new Set(["bold","italic","underline","strike","superscript","subscript","textStyle","highlight"]);
const alignments = new Set(["left","center","right","justify"]);
const fontSet = new Set<string>(courseRichFonts);
const sizeSet = new Set<string>(courseRichSizes);
const heights = new Set(["1","1.25","1.5","1.75","2"]);
const maxNodes=650;
const maxText=10500;

function record(value:unknown):value is Record<string,unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
function colour(value:unknown):value is string {
  return typeof value === "string" && /^#(?:[a-f\d]{3}|[a-f\d]{6})$/i.test(value);
}
function normaliseMark(value:unknown):RichMark | undefined {
  if(!record(value)||typeof value.type!=="string"||!marks.has(value.type)) return;
  const type=value.type;
  const rawAttrs=record(value.attrs) ? value.attrs : undefined;
  if(type==="textStyle") {
    if(!rawAttrs) return;
    const style: Record<string,string>={};
    const family=typeof rawAttrs.fontFamily==="string" ? rawAttrs.fontFamily.trim().replace(/^(['"])(.*)\1$/,"$2") : "";
    if(fontSet.has(family)) style.fontFamily=family;
    if(typeof rawAttrs.fontSize==="string"&&sizeSet.has(rawAttrs.fontSize)) style.fontSize=rawAttrs.fontSize;
    if(colour(rawAttrs.color)) style.color=rawAttrs.color;
    if(colour(rawAttrs.backgroundColor)) style.backgroundColor=rawAttrs.backgroundColor;
    if(typeof rawAttrs.lineHeight==="string"&&heights.has(rawAttrs.lineHeight)) style.lineHeight=rawAttrs.lineHeight;
    return Object.keys(style).length ? {type,attrs:style} : undefined;
  }
  if(type==="highlight" && colour(rawAttrs?.color)) return {type,attrs:{color:rawAttrs.color}};
  return {type};
}

export function parseCourseRichText(input:unknown): CourseRichText|undefined {
  let count=0, textLength=0;
  function visit(node:unknown, parent:string, depth:number):RichNode|undefined {
    if(!record(node)||typeof node.type!=="string"||depth>10||++count>maxNodes) return;
    const type=node.type;
    const allowed=parent==="root" ? type==="doc" : parent==="paragraph"||parent==="heading"
      ? inline.has(type) : parent==="bulletList"||parent==="orderedList"
        ? type==="listItem" : parent==="doc"||parent==="blockquote"||parent==="listItem"
          ? blocks.has(type) : false;
    if(!allowed)return;
    if(type==="text") {
      if(typeof node.text!=="string"||!node.text.length||node.content!==undefined||(textLength+=node.text.length)>maxText) return;
      if(node.marks!==undefined && (!Array.isArray(node.marks)||node.marks.length>12)) return;
      const formatting=(Array.isArray(node.marks)?node.marks:[]).flatMap(m=>{
        const mark=normaliseMark(m);
        return mark?[mark]:[];
      });
      return {type,text:node.text,...(formatting.length&&{marks:formatting})};
    }
    if(type==="hardBreak"||type==="horizontalRule") return node.content===undefined ? {type} : undefined;
    if(node.content!==undefined&&(!Array.isArray(node.content)||node.content.length>maxNodes))return;
    const rawAttrs=record(node.attrs) ? node.attrs : undefined;
    const attrs:Record<string,string|number>={};
    if(type==="heading") {
      const level=rawAttrs?.level;
      attrs.level=typeof level==="number" && Number.isInteger(level) && level>=1 && level<=6 ? level : 2;
    }
    if(type==="orderedList") {
      const start=rawAttrs?.start;
      if(typeof start==="number" && Number.isInteger(start) && start>=1 && start<=1000 && start!==1) attrs.start=start;
    }
    if((type==="paragraph"||type==="heading")&&typeof rawAttrs?.textAlign==="string"&&alignments.has(rawAttrs.textAlign)) attrs.textAlign=rawAttrs.textAlign;
    const content:RichNode[]=[];
    for(const child of Array.isArray(node.content)?node.content:[]){
      const clean=visit(child,type,depth+1);
      if(!clean)return;
      content.push(clean);
    }
    if((type==="bulletList"||type==="orderedList"||type==="blockquote")&&!content.length) return;
    if(type==="listItem" && content[0]?.type!=="paragraph") return;
    return {type,...(Object.keys(attrs).length&&{attrs}),...(content.length||type==="doc"?{content}: {})};
  }
  return visit(input,"root",0) as CourseRichText|undefined;
}

export function validCourseRichText(input:unknown) {
  return input===undefined || !!parseCourseRichText(input);
}

export function courseRichTextPlain(doc: JSONContent|undefined): string {
  function walk(node:JSONContent):string {
    if(node.type==="text")return node.text??"";
    if(node.type==="hardBreak")return "\n";
    return (node.content??[]).map(walk).join(node.type==="paragraph"||node.type==="heading"?"":"\n");
  }
  return doc ? walk(doc).trim() : "";
}
