"use client";

import { useId, useRef } from "react";
import { MathText } from "./MathText";

const fractionPrefix="\\(\\frac{";
const fractionSuffix="}{denominator}\\)";

export function MathTextarea({label,value,onValue,placeholder,rows=3,maxLength,maxLineLength,name,className="",readOnly=false}:{
  label:string;value:string;onValue:(value:string)=>void;placeholder?:string;rows?:number;maxLength:number;maxLineLength?:number;name?:string;className?:string;readOnly?:boolean;
}) {
  const id=useId();
  const input=useRef<HTMLTextAreaElement>(null);
  const withMath=/[⁄/½¼⅓⅔]|\\(?:\(|frac|sqrt)/.test(value);
  function insertFraction() {
    const field=input.current;
    if(!field||readOnly)return;
    const start=field.selectionStart, end=field.selectionEnd;
    const selected=value.slice(start,end);
    const safeNumerator=selected && !/[{}\r\n]/.test(selected) ? selected : "numerator";
    const fraction=fractionPrefix+safeNumerator+fractionSuffix;
    const next=value.slice(0,start)+fraction+value.slice(end);
    const endOfLine=next.indexOf("\n",start);
    const lineLength=(endOfLine===-1?next.length:endOfLine)-(next.lastIndexOf("\n",start-1)+1);
    if(next.length>maxLength || maxLineLength!==undefined&&lineLength>maxLineLength)return;
    onValue(next);
    requestAnimationFrame(()=>{
      field.focus();
      const selection= start+fractionPrefix.length+(safeNumerator===selected?selected.length+2:0);
      field.setSelectionRange(selection,selection+(safeNumerator===selected?11:9));
    });
  }
  return <div className="text-sm">
    <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
      <label className="font-semibold" htmlFor={id}>{label}</label>
      <button type="button" className="min-h-9 rounded-lg border border-[var(--surface-border)] px-3 text-xs font-semibold text-accent focus-visible:outline-2 focus-visible:outline-accent"
        disabled={readOnly} onClick={insertFraction}>Insert fraction</button>
    </div>
    <textarea ref={input} id={id} name={name} readOnly={readOnly} rows={rows} value={value} maxLength={maxLength} placeholder={placeholder} className={className}
      onChange={event=>onValue(event.target.value)}/>
    <details className="mt-1 text-xs text-secondary">
      <summary className="w-fit cursor-pointer rounded focus-visible:outline-2 focus-visible:outline-accent">Math notation</summary>
      <p className="mt-1">Wrap an equation in <code>{String.raw`\( … \)`}</code>. Use <code>x^2</code> for a power, <code>x_1</code> for a subscript, or <code>{String.raw`\sqrt{x}`}</code> for a square root.</p>
    </details>
    {withMath && <div className="mt-2 rounded-lg border border-[var(--surface-border)] p-2">
      <p className="text-xs font-semibold text-secondary">Formatting preview</p>
      <p className="mt-1 whitespace-pre-line break-words leading-relaxed"><MathText text={value}/></p>
    </div>}
  </div>;
}
