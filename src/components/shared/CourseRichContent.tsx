import { createElement, Fragment, type CSSProperties, type ReactNode } from "react";
import type { CourseRichText } from "@/lib/courseRichText";
import { MathText } from "./MathText";

type RichNode=CourseRichText["content"][number];

function renderText(node:RichNode):ReactNode {
  return (node.marks??[]).reduce<ReactNode>((content,mark)=>{
    switch(mark.type) {
      case "bold":return <strong>{content}</strong>;
      case "italic":return <em>{content}</em>;
      case "underline":return <u>{content}</u>;
      case "strike":return <s>{content}</s>;
      case "superscript":return <sup>{content}</sup>;
      case "subscript":return <sub>{content}</sub>;
      case "highlight":return <mark style={{backgroundColor:mark.attrs?.color}}>{content}</mark>;
      case "textStyle": {
        const {fontFamily,fontSize,color,backgroundColor,lineHeight}=mark.attrs??{};
        return <span style={{fontFamily,fontSize,color,backgroundColor,lineHeight}}>{content}</span>;
      }
      default:return content;
    }
  }, <MathText text={node.text??""}/>);
}

function renderNode(node:RichNode):ReactNode {
  if(node.type==="text")return renderText(node);
  const children=(node.content??[]).map((child,index)=><Fragment key={index}>{renderNode(child)}</Fragment>);
  const textAlign=node.attrs?.textAlign as CSSProperties["textAlign"];
  switch(node.type) {
    case "paragraph":return <p className="my-1.5 whitespace-pre-wrap" style={{textAlign}}>{children.length?children:<br/>}</p>;
    case "heading": {
      const level=typeof node.attrs?.level==="number" ? node.attrs.level : 2;
      return createElement(`h${Math.min(6,level+2)}`, {style:{textAlign},className:"mb-1.5 mt-3 font-bold text-foreground "+(level===1?"text-xl":level===2?"text-lg":"text-base")},children);
    }
    case "bulletList":return <ul className="my-2 list-disc space-y-1 ps-6">{children}</ul>;
    case "orderedList":return <ol className="my-2 list-decimal space-y-1 ps-6" start={typeof node.attrs?.start==="number"? node.attrs.start:undefined}>{children}</ol>;
    case "listItem":return <li>{children}</li>;
    case "blockquote":return <blockquote className="my-2 border-s-2 border-accent/60 ps-3 italic">{children}</blockquote>;
    case "hardBreak":return <br/>;
    case "horizontalRule":return <hr className="my-3 border-[var(--surface-border)]"/>;
    default:return null;
  }
}

/** Render only a canonical document from the course parser. No raw HTML. */
export function CourseRichContent({doc,className=""}:{doc:CourseRichText;className?:string}) {
  return <div className={"min-w-0 break-words text-sm leading-relaxed text-secondary "+className}>
    {doc.content.map((node,index)=><Fragment key={index}>{renderNode(node)}</Fragment>)}
  </div>;
}
