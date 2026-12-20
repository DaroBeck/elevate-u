"use client";

import { NotebookPen } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { NotebookPaperCapture, NotebookPaperResponse } from "@/lib/notebookPaperCapture";
import { NotebookPaperCorrections } from "./NotebookPaperCorrections";
import type { NotebookPaperCorrection } from "@/lib/notebookPaperCorrections";
import styles from "./NotebookDeskShelf.module.css";

/** Group same-width runs into SVG paths, so a long stroke stays light to render. */
function inkPaths(mark:Extract<NotebookPaperResponse["marks"][number],{points:unknown}>) {
  const byWidth=new Map<number,string>();
  let width=0;
  const round=(value:number)=>Math.round(value*10)/10;
  for(let i=1;i<mark.points.length;i++){
    const start=mark.points[i-1],end=mark.points[i];
    const next=Math.round(mark.width*(.45+1.1*(start.p+end.p)/2)*4)/4;
    const previous=byWidth.get(next);
    byWidth.set(next,(previous??"")+(i===1||next!==width?`M${round(start.x)} ${round(start.y)}`:"")+`L${round(end.x)} ${round(end.y)}`);
    width=next;
  }
  return byWidth;
}

export function PaperResponse({response,initialOpen}:{response:NotebookPaperResponse;initialOpen:boolean}) {
  const [open,setOpen]=useState(initialOpen);
  return <details open={open} onToggle={event=>setOpen(event.currentTarget.open)}>
    <summary>{response.label}{response.page ? <small> · Paper page {response.page}</small> : null}</summary>
    {open&&<>
      {response.answer.trim() && <p className={styles.answer}>{response.answer}</p>}
      {response.marks.length>0 && <svg viewBox="0 0 1000 680" role="img" aria-label={`Saved working for ${response.label}`}>
        <rect width="1000" height="680" fill="white"/>
        {response.marks.map((mark, markIndex)=>{
          if("points" in mark){
            const point=mark.points[0]; if(!point)return null;
            return mark.points.length===1
              ? <circle key={markIndex} cx={point.x} cy={point.y} r={mark.width*(.45+1.1*point.p)/2} fill={mark.color} opacity={mark.opacity}/>
              : <g key={markIndex} opacity={mark.opacity}>{[...inkPaths(mark)].map(([width,path])=><path key={width} d={path} fill="none" stroke={mark.color} strokeLinecap="round" strokeLinejoin="round" strokeWidth={width}/>)}</g>;
          }
          return <text key={markIndex} x={mark.x} y={mark.y} fill={mark.color} fontSize="21" fontFamily={mark.kind==="math"?"Cambria Math, serif":"system-ui"}>
            {mark.text.split("\n").map((line,i)=><tspan key={i} x={mark.x} dy={i?23:0}>{line||" "}</tspan>)}
          </text>;
        })}
      </svg>}
    </>}
  </details>;
}

export function NotebookPaperWork({ work,scope,corrections,onSaveCorrections }: {
  work: NotebookPaperCapture;scope?:string;corrections?:NotebookPaperCorrection[];
  onSaveCorrections?:(value:NotebookPaperCorrection[])=>boolean|void;
}) {
  const saved=work.responses.map((response,index) => <PaperResponse key={work.id+":"+index} response={response} initialOpen={work.responses.length===1}/>);
  return <section className={styles.paperWork} aria-label="Saved paper work">
    <header><NotebookPen size={18} aria-hidden="true"/><div><h3>My paper work</h3><p>{new Date(work.createdAt).toLocaleDateString("en-GB")} · {work.responses.length} {work.responses.length === 1 ? "response" : "responses"}</p></div></header>
    <p>These are your original answers and working. Edit your reflections in Notes.</p>
    <Link href={work.source.href} prefetch={false}>Open the source paper</Link>
    {scope&&onSaveCorrections?<NotebookPaperCorrections scope={scope} work={work} corrections={corrections} onSaveCorrections={onSaveCorrections} originalWork={saved}/>:saved}
  </section>;
}
