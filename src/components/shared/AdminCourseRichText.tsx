"use client";

import { TextStyleKit } from "@tiptap/extension-text-style";
import { EditorContent, Extension, Mark, useEditor, useEditorState, type JSONContent } from "@tiptap/react";
import { StarterKit } from "@tiptap/starter-kit";
import { Bold, Italic, List, ListOrdered, Redo2, Strikethrough, Underline, Undo2 } from "lucide-react";
import { useEffect, useId, useMemo, type ReactNode } from "react";
import { courseRichFonts, courseRichSizes, parseCourseRichText, type CourseRichText } from "@/lib/courseRichText";
import { MathText } from "./MathText";

const colours = [
  ["Orange", "#C2410C"], ["Purple", "#A21CAF"], ["Blue", "#1D4ED8"],
  ["Green", "#047857"], ["Red", "#B91C1C"], ["Slate", "#374151"],
  ["Light blue", "#93C5FD"], ["Pale purple", "#D8B4FE"], ["Pale green", "#86EFAC"],
] as const;

const editorClass = "min-h-[7.25rem] px-3 py-2 text-sm leading-relaxed text-foreground outline-none focus-visible:ring-2 focus-visible:ring-accent [&_blockquote]:my-2 [&_blockquote]:border-l-2 [&_blockquote]:border-accent [&_blockquote]:pl-3 [&_h1]:my-2 [&_h1]:text-xl [&_h1]:font-bold [&_h2]:my-2 [&_h2]:text-lg [&_h2]:font-bold [&_h3]:my-2 [&_h3]:font-bold [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:my-1.5 [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-6";
const controlClass = "inline-flex min-h-9 min-w-9 items-center justify-center rounded-md border border-[var(--surface-border)] bg-primary px-2 text-xs font-medium text-foreground focus-visible:outline-2 focus-visible:outline-accent";
const alignments = ["left", "center", "right", "justify"];
const courseAlignment = Extension.create({
  name:"courseAlignment",
  addGlobalAttributes(){
    return [{ types:["heading","paragraph"], attributes:{textAlign:{
      default:null,
      parseHTML:element=>alignments.includes(element.style.textAlign)?element.style.textAlign:null,
      renderHTML:({textAlign})=>alignments.includes(textAlign)?{style:`text-align: ${textAlign}`}:{},
    }}}];
  },
});
const scriptMark=(name:string,tag:string,excludes:string)=>Mark.create({
  name, excludes, parseHTML:()=>[{tag}],renderHTML:()=>[tag,0],
});

const extensions = [
  StarterKit.configure({ heading: { levels: [1, 2, 3, 4, 5, 6] }, code: false, codeBlock: false, link: false }),
  TextStyleKit,
  courseAlignment,scriptMark("superscript","sup","subscript"),scriptMark("subscript","sub","superscript"),
];

function paragraph(text:string): JSONContent {
  return { type: "paragraph", ...(text && { content: [{ type: "text", text }] }) };
}

export function plainCourseTextDoc(plainText:string, objectiveList=false): JSONContent {
  const lines=plainText.replace(/\r\n?/g,"\n").split("\n");
  const nonEmpty=lines.filter(line=>line.trim().length>0);
  return {type:"doc",content: objectiveList && nonEmpty.length
    ? [{type:"bulletList",content:nonEmpty.map(line=>({type:"listItem",content:[paragraph(line)]}))}]
    : lines.map(paragraph)};
}

function Tool({label,pressed,onClick,disabled=false,children}:{
  label:string;pressed?:boolean;onClick:()=>void;disabled?:boolean;children:ReactNode;
}) {
  return <button type="button" title={label} aria-label={label} aria-pressed={pressed}
    disabled={disabled} onMouseDown={event=>event.preventDefault()} onClick={onClick}
    className={controlClass+" "+(pressed?"border-accent bg-accent/15 text-accent":"hover:border-accent")+
      " disabled:cursor-default disabled:opacity-40"}>{children}</button>;
}

export function AdminCourseRichText({label,value,plainText,onChange,name,objectiveList=false,maxLength=8000}:{
  label:string;value?:CourseRichText;plainText:string;onChange:(doc:CourseRichText|undefined,plainText:string)=>void;
  name?:string;objectiveList?:boolean;maxLength?:number;
}) {
  const id=useId();
  const initial=useMemo(()=>value??plainCourseTextDoc(plainText,objectiveList),[value,plainText,objectiveList]);
  const editor=useEditor({
    extensions,
    content: initial,
    immediatelyRender:false,
    editorProps:{attributes:{class:editorClass, "aria-labelledby":id, role:"textbox","aria-multiline":"true"}},
    onUpdate:({editor})=>{
      const text=editor.getText({blockSeparator:"\n"});
      const doc=editor.getJSON();
      onChange(text.trim()&&doc.type==="doc"&&Array.isArray(doc.content)?doc as CourseRichText:undefined,text.trim()?text:"");
    },
  });
  useEffect(()=>{
    if(!editor||JSON.stringify(initial)===JSON.stringify(editor.getJSON()))return;
    if(!value && !editor.getText().trim() && !plainText.trim())return;
    editor.commands.setContent(initial,{emitUpdate:false});
  },[editor,initial,plainText,value]);

  const formatting=useEditorState({
    editor,
    selector:({editor:e})=>({
      bold:e?.isActive("bold")??false,italic:e?.isActive("italic")??false,underline:e?.isActive("underline")??false,
      strike:e?.isActive("strike")??false, bullets:e?.isActive("bulletList")??false,numbered:e?.isActive("orderedList")??false,
      quote:e?.isActive("blockquote")??false,super:e?.isActive("superscript")??false,sub:e?.isActive("subscript")??false,
      alignment:String(e?.getAttributes("heading").textAlign ?? e?.getAttributes("paragraph").textAlign ?? ""), heading:String(e?.getAttributes("heading").level??""),
      style:e?.getAttributes("textStyle"), canUndo:e?.can().undo()??false,canRedo:e?.can().redo()??false,
    }),
  });
  const text=plainText;
  const mathPreview=/[⁄/½¼⅓⅔]|\\(?:\(|frac|sqrt)/.test(text);
  const style=formatting?.style;

  return <div className="min-w-0 text-sm">
    <p id={id} className="mb-1 font-semibold">{label}</p>
    {name && <input type="hidden" name={name} value={text}/>}
    <div className="overflow-hidden rounded-lg border border-[var(--surface-border)] bg-primary">
      {editor ? <>
        <div className="flex flex-wrap items-center gap-1.5 border-b border-[var(--surface-border)] px-2 py-2"
          role="group" aria-label={label+" formatting"}>
          <Tool label="Bold" pressed={formatting?.bold} onClick={()=>editor.chain().focus().toggleBold().run()}><Bold size={16} aria-hidden="true"/></Tool>
          <Tool label="Italic" pressed={formatting?.italic} onClick={()=>editor.chain().focus().toggleItalic().run()}><Italic size={16} aria-hidden="true"/></Tool>
          <Tool label="Underline" pressed={formatting?.underline} onClick={()=>editor.chain().focus().toggleUnderline().run()}><Underline size={16} aria-hidden="true"/></Tool>
          <Tool label="Strikethrough" pressed={formatting?.strike} onClick={()=>editor.chain().focus().toggleStrike().run()}><Strikethrough size={16} aria-hidden="true"/></Tool>
          <Tool label="Superscript" pressed={formatting?.super} onClick={()=>editor.chain().focus().toggleMark("superscript").run()}><span aria-hidden="true">x²</span></Tool>
          <Tool label="Subscript" pressed={formatting?.sub} onClick={()=>editor.chain().focus().toggleMark("subscript").run()}><span aria-hidden="true">x₂</span></Tool>
          <Tool label="Bullet list" pressed={formatting?.bullets} onClick={()=>editor.chain().focus().toggleBulletList().run()}><List size={16} aria-hidden="true"/></Tool>
          <Tool label="Numbered list" pressed={formatting?.numbered} onClick={()=>editor.chain().focus().toggleOrderedList().run()}><ListOrdered size={16} aria-hidden="true"/></Tool>
          <Tool label="Block quote" pressed={formatting?.quote} onClick={()=>editor.chain().focus().toggleBlockquote().run()}>
            <span aria-hidden="true" className="text-base leading-none">❝</span>
          </Tool>
          <select aria-label="Paragraph style" className={controlClass} value={formatting?.heading??""} onChange={event=>{
            const level=Number(event.target.value);
            if(level===1||level===2||level===3||level===4||level===5||level===6)editor.chain().focus().setHeading({level}).run();
            else editor.chain().focus().setParagraph().run();
          }}>
            <option value="">Normal text</option>
            {[1,2,3,4,5,6].map(level=><option value={level} key={level}>Heading {level}</option>)}
          </select>
          <select aria-label="Text alignment" className={controlClass} value={formatting?.alignment??""} onChange={event=>{
            const alignment=event.target.value;
            editor.chain().focus().command(({tr})=>{
              const {from,to}=tr.selection;
              tr.doc.nodesBetween(from,to,(node,pos)=>{
                if(node.type.name==="paragraph"||node.type.name==="heading")
                  tr.setNodeMarkup(pos,undefined,{...node.attrs,textAlign:alignment||null});
              });
              return true;
            }).run();
          }}>
            <option value="">Default alignment</option>
            {alignments.map(alignment=><option value={alignment} key={alignment}>{alignment[0].toUpperCase()+alignment.slice(1)}</option>)}
          </select>
          <select aria-label="Font" className={controlClass} value={style?.fontFamily??""} onChange={event=>{
            const family=event.target.value;
            if(family)editor.chain().focus().setFontFamily(family).run();
            else editor.chain().focus().unsetFontFamily().run();
          }}>
            <option value="">Default font</option>
            {courseRichFonts.map(font=><option value={font} key={font}>{font}</option>)}
          </select>
          <select aria-label="Font size" className={controlClass} value={style?.fontSize??""} onChange={event=>{
            const size=event.target.value;
            if(size)editor.chain().focus().setFontSize(size).run();
            else editor.chain().focus().unsetFontSize().run();
          }}>
            <option value="">Default size</option>
            {courseRichSizes.map(size=><option value={size} key={size}>{size.replace(/px$/," px")}</option>)}
          </select>
          <select aria-label="Text colour" className={controlClass} value={(style?.color as string|undefined)?.toLowerCase()??""} onChange={event=>{
            const colour=event.target.value;
            if(colour)editor.chain().focus().setColor(colour).run();
            else editor.chain().focus().unsetColor().run();
          }}>
            <option value="">Default colour</option>
            {colours.map(([label,colour])=><option value={colour.toLowerCase()} key={colour}>{label}</option>)}
          </select>
          <select aria-label="Highlight colour" className={controlClass} value={(style?.backgroundColor as string|undefined)?.toLowerCase()??""} onChange={event=>{
            const colour=event.target.value;
            if(colour)editor.chain().focus().setBackgroundColor(colour).run();
            else editor.chain().focus().unsetBackgroundColor().run();
          }}>
            <option value="">No highlight</option>
            {colours.map(([label,colour])=><option value={colour.toLowerCase()} key={colour}>{label}</option>)}
          </select>
          <select aria-label="Line spacing" className={controlClass} value={style?.lineHeight??""} onChange={event=>{
            const spacing=event.target.value;
            if(spacing)editor.chain().focus().setLineHeight(spacing).run();
            else editor.chain().focus().unsetLineHeight().run();
          }}>
            <option value="">Default spacing</option>
            {["1","1.25","1.5","1.75","2"].map(spacing=><option value={spacing} key={spacing}>{spacing} lines</option>)}
          </select>
          <Tool label="Undo" disabled={!formatting?.canUndo} onClick={()=>editor.chain().focus().undo().run()}><Undo2 size={16} aria-hidden="true"/></Tool>
          <Tool label="Redo" disabled={!formatting?.canRedo} onClick={()=>editor.chain().focus().redo().run()}><Redo2 size={16} aria-hidden="true"/></Tool>
          <Tool label="Clear formatting" onClick={()=>editor.chain().focus().unsetAllMarks().clearNodes().updateAttributes("paragraph",{textAlign:null}).run()}>Clear formatting</Tool>
          <Tool label="Insert fraction" onClick={()=>{
            const {from,to}=editor.state.selection;
            const selection=editor.state.doc.textBetween(from,to,"\n"," ");
            const selected=selection && !/[\r\n{}]/.test(selection)?selection:"numerator";
            const prefix=String.raw`\(\frac{`;
            const fraction=prefix+selected+String.raw`}{denominator}\)`;
            if (text.length-selection.length+fraction.length>maxLength)return;
            const start=from+prefix.length+(selected===selection?selected.length+2:0);
            editor.chain().focus().insertContent({type:"text",text:fraction}).setTextSelection({from:start,to:start+(selected===selection?11:9)}).run();
          }}>Insert fraction</Tool>
        </div>
        <EditorContent editor={editor}/>
      </> : <div className="min-h-28 p-3 whitespace-pre-wrap text-secondary">{text || "Loading editor…"}</div>}
    </div>
    {value && !parseCourseRichText(value) && <p role="alert" className="mt-1 text-xs text-gold">This field is too long or has too many formatting changes. Shorten it before publishing.</p>}
    {text.length>maxLength && <p role="alert" className="mt-1 text-xs text-gold">Shorten this to {maxLength.toLocaleString("en-GB")} characters before publishing.</p>}
    <details className="mt-1 text-xs text-secondary">
      <summary className="w-fit cursor-pointer rounded focus-visible:outline-2 focus-visible:outline-accent">Math notation</summary>
      <p className="mt-1">Wrap maths in <code>{String.raw`\( … \)`}</code>. Use <code>x^2</code> for a power, <code>x_1</code> for a subscript, or <code>{String.raw`\sqrt{x}`}</code> for a square root.</p>
    </details>
    {mathPreview && <div className="mt-2 rounded-lg border border-[var(--surface-border)] p-2">
      <p className="text-xs font-semibold text-secondary">Maths preview</p>
      <p className="mt-1 whitespace-pre-line break-words"><MathText text={text}/></p>
    </div>}
  </div>;
}
