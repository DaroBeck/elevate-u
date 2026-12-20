import { createElement, Fragment, type ReactNode } from "react";
import { mathGroup, mathPieces, mathSymbols } from "@/lib/mathNotation";

const el=(tag:string,content:ReactNode,props:Record<string,string|number|boolean>={})=>createElement(tag,props,content);
const scriptDigits:Record<string,string> = {
  "⁰":"0","¹":"1","²":"2","³":"3","⁴":"4","⁵":"5","⁶":"6","⁷":"7","⁸":"8","⁹":"9","⁻":"−","⁺":"+",
  "₀":"0","₁":"1","₂":"2","₃":"3","₄":"4","₅":"5","₆":"6","₇":"7","₈":"8","₉":"9","₋":"−","₊":"+",
};

function mathRow(source:string,depth=0):ReactNode {
  if(depth>=12)return el("mtext",source);
  const normalised=mathPieces(source,depth).map(piece=>piece.kind==="text"
    ? piece.text : `\\frac{${piece.numerator}}{${piece.denominator}}`).join("");
  return el("mrow",atoms(mathSymbols(normalised),depth+1));
}

function atoms(text:string,depth:number):ReactNode {
  if(depth>=12)return el("mtext",text);
  let pos=0;
  const nodes:ReactNode[]=[];
  function push(tag:string,content:ReactNode,props:Record<string,string|number|boolean>={}){
    nodes.push(el(tag,content,{...props,key:pos+":"+nodes.length}));
  }
  while(pos<text.length){
    const char=text[pos];
    const tail=text.slice(pos);
    const fraction=tail.match(/^\\frac\s*/);
    const numerator=fraction && mathGroup(text,pos+fraction[0].length);
    const denominator=numerator && mathGroup(text,numerator.end);
    if(numerator&&denominator){
      push("mfrac",[<Fragment key="n">{mathRow(numerator.value,depth+1)}</Fragment>,<Fragment key="d">{mathRow(denominator.value,depth+1)}</Fragment>]);
      pos=denominator.end;
    }else if(char==="{"&&mathGroup(text,pos)){
      const group=mathGroup(text,pos)!;
      push("mrow",mathRow(group.value,depth+1));pos=group.end;
    }else if(char==="√"){
      const group=mathGroup(text,pos+1);
      const arg=group?.value??tail.slice(1).match(/^(?:\d+(?:\.\d+)?|\p{L})/u)?.[0];
      if(arg){ push("msqrt",mathRow(arg,depth+1));pos=group?.end??pos+1+arg.length; }
      else {push("mo",char);pos++;}
    }else if((char==="^"||char==="_"||Object.hasOwn(scriptDigits,char))&&nodes.length){
      const sub=char==="_"||/[₀-₉₋₊]/.test(char);
      const supers=tail.match(sub?/^[₀-₉₋₊]+/:/^[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+/)?.[0];
      const group=supers?undefined:mathGroup(text,pos+1);
      const arg=supers?[...supers].map(x=>scriptDigits[x]).join(""):group?.value??tail.slice(1).match(/^[+−-]?(?:\d+(?:\.\d+)?|\p{L})/u)?.[0];
      if(arg){
        const base=nodes.pop();const tag=sub?"msub":"msup";
        push(tag,[<Fragment key="base">{base}</Fragment>,<Fragment key="arg">{mathRow(arg,depth+1)}</Fragment>]);
        pos=group?.end??pos+(supers?supers.length:1+arg.length);
      }else{push("mo",char);pos++;}
    }else if(/\s/.test(char)){
      pos++;
    }else {
      const num=tail.match(/^(?:\d+(?:\.\d+)?|\.\d+)/)?.[0];
      const fn=tail.match(/^(?:sin|cos|tan|log|ln|exp)(?![a-z])/i)?.[0];
      if(num) {push("mn",num);pos+=num.length;}
      else if(fn){push("mi",fn,{mathvariant:"normal"});pos+=fn.length;}
      else if(/\p{L}/u.test(char)){push("mi",char);pos++;}
      else{push("mo",char);pos++;}
    }
  }
  return nodes;
}

function math(code:string,key:string|number){
  return el("math",mathRow(code),{key,display:"inline",className:"text-[1.06em]",xmlns:"http://www.w3.org/1998/Math/MathML"});
}

/** Plain text is never interpreted as HTML. Explicit \\( … \\) expressions
 * support stacked fractions, roots, powers and subscripts; everyday fractions migrate automatically. */
export function MathText({text}:{text:string}){
  return <>{text.split(/(\\\([^\n]*?\\\))/g).map((segment,index)=>{
    if(segment.startsWith("\\(")&&segment.endsWith("\\)"))return math(segment.slice(2,-2),index);
    return <Fragment key={index}>{mathPieces(segment).map((piece,j)=>piece.kind==="text"
      ? <Fragment key={j}>{mathSymbols(piece.text)}</Fragment>
      : math(`\\frac{${piece.numerator}}{${piece.denominator}}`,j))}</Fragment>;
  })}</>;
}
