"use client";

import { useId, useRef, useState, type PointerEvent } from "react";
import { Download, Eraser, Highlighter, Pencil, Redo2, Trash2, Undo2 } from "lucide-react";
import {
  eraseInkAt, inkBounds, inkPalette, inkPointAt, inkStrokePath, notebookInkColor,
  type NotebookInkColor, type NotebookInkPoint, type NotebookInkStroke,
} from "../../lib/notebookInk";
import styles from "./NotebookInk.module.css";

type Tool = NotebookInkStroke["tool"] | "eraser";
type Paper = "plain"|"ruled"|"grid";
type Gesture = { id:number; tool:Tool; before:NotebookInkStroke[]; value:NotebookInkStroke[]; last:NotebookInkPoint; draft?:NotebookInkStroke };
type Props = { strokes:NotebookInkStroke[]; onChange:(strokes:NotebookInkStroke[])=>void; disabled?:boolean };

const widthOptions:Record<Tool,number[]>={pen:[2,4,7,12], highlighter:[9,16,24,32], eraser:[8,15,22,32]};
const inkNames:Record<NotebookInkColor,string>={graphite:"Graphite",midnight:"Black",blue:"Blue",violet:"Violet",crimson:"Crimson",green:"Green",gold:"Gold",coral:"Coral",pink:"Pink",turquoise:"Turquoise",white:"White"};
const palette=Object.keys(inkPalette) as NotebookInkColor[];
const tools = [["pen","Pen",Pencil],["highlighter","Highlighter",Highlighter],["eraser","Stroke eraser",Eraser]] as const;
const yFactor=inkBounds.height/inkBounds.unit;

function Stroke({stroke}:{stroke:NotebookInkStroke}) {
  const color=inkPalette[stroke.color], opacity=stroke.tool==="highlighter"?.32:1;
  return stroke.points.length===1 ? <circle cx={stroke.points[0][0]} cy={stroke.points[0][1]*yFactor} r={stroke.width/2} fill={color} opacity={opacity}/> :
    <path d={inkStrokePath(stroke.points)} fill="none" stroke={color} strokeWidth={stroke.width} strokeLinecap="round" strokeLinejoin="round" opacity={opacity}/>;
}

function downloadInk(strokes:NotebookInkStroke[],paper:Paper,dark:boolean,report:(s:string)=>void) {
  const canvas=document.createElement("canvas");
  const ratio=2;
  canvas.width=inkBounds.unit*ratio;canvas.height=inkBounds.height*ratio;
  const ctx=canvas.getContext("2d");
  if(!ctx){report("This browser couldn’t export your sketch.");return;}
  ctx.scale(ratio,ratio);
  ctx.fillStyle=dark?"#222737":"#fffdf7";ctx.fillRect(0,0,inkBounds.unit,inkBounds.height);
  if(paper!=="plain"){
    ctx.beginPath();ctx.strokeStyle=dark?"#3e485f":"#dcdcdf";ctx.lineWidth=1;
    for(let y=35;y<inkBounds.height;y+=35){ctx.moveTo(0,y);ctx.lineTo(inkBounds.unit,y);}
    if(paper==="grid")for(let x=35;x<inkBounds.unit;x+=35){ctx.moveTo(x,0);ctx.lineTo(x,inkBounds.height);}
    ctx.stroke();
  }
  for(const stroke of strokes) {
    if(!stroke.points.length)continue;
    const [x,y]=stroke.points[0];
    ctx.globalAlpha=stroke.tool==="highlighter"?.32:1;
    ctx.strokeStyle=inkPalette[stroke.color];ctx.fillStyle=ctx.strokeStyle;
    ctx.lineWidth=stroke.width;ctx.lineCap="round";ctx.lineJoin="round";ctx.beginPath();
    if(stroke.points.length===1){ctx.arc(x,y*yFactor,stroke.width/2,0,Math.PI*2);ctx.fill();continue;}
    ctx.moveTo(x,y*yFactor);for(const [px,py] of stroke.points.slice(1))ctx.lineTo(px,py*yFactor);
    ctx.stroke();
  }
  canvas.toBlob(blob=>{
    if(!blob){report("This browser couldn’t export your sketch.");return;}
    const url=URL.createObjectURL(blob),anchor=document.createElement("a");
    anchor.href=url;anchor.download="notebook-sketch.png";document.body.appendChild(anchor);anchor.click();anchor.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    report("PNG exported.");
  },"image/png");
}

export function NotebookInk({strokes,onChange,disabled=false}:Props) {
  const guide=useId();
  const [tool,setTool]=useState<Tool>("pen");
  const [colors,setColors]=useState({pen:"graphite" as NotebookInkColor,highlighter:"gold" as NotebookInkColor});
  const [widths,setWidths]=useState({pen:4,highlighter:24,eraser:15});
  const [paper,setPaper]=useState<Paper>("grid");
  const [dark,setDark]=useState(false);
  const [mode,setMode]=useState(false);
  const [preview,setPreview]=useState<{strokes:NotebookInkStroke[];draft?:NotebookInkStroke}>();
  const [undo,setUndo]=useState<NotebookInkStroke[][]>([]);
  const [redo,setRedo]=useState<NotebookInkStroke[][]>([]);
  const [clear,setClear]=useState(false);
  const [notice,setNotice]=useState("");
  const gesture=useRef<Gesture|undefined>(undefined);
  const active=!disabled&&mode;
  const used=strokes.reduce((n,s)=>n+s.points.length,0);
  const isFull=strokes.length>=inkBounds.strokes||used>=inkBounds.points;
  const persist=(value:NotebookInkStroke[])=>{
    setUndo(u=>[...u.slice(-19),strokes]);setRedo([]);onChange(value);
  };
  function begin(event:PointerEvent<SVGSVGElement>) {
    if(!active||!event.isPrimary||event.button!==0||gesture.current)return;
    if(tool!=="eraser"&&isFull){setNotice("Sketch is full. Erase a stroke or export your sketch before clearing it.");return;}
    event.preventDefault();
    try{event.currentTarget.setPointerCapture(event.pointerId);}catch{/* some browsers release lost pointers immediately */}
    const point=inkPointAt(event.clientX,event.clientY,event.currentTarget.getBoundingClientRect());
    const value=tool==="eraser"?eraseInkAt(strokes,point,widths.eraser):strokes;
    const draft=tool!=="eraser"?{tool,color:colors[tool],width:widths[tool],points:[point]}:undefined;
    gesture.current={id:event.pointerId,tool,before:strokes,value,last:point,draft};
    setPreview({strokes:value,draft});
    setClear(false);
  }
  function move(event:PointerEvent<SVGSVGElement>) {
    const g=gesture.current;
    if(!g||event.pointerId!==g.id)return;
    const bounds=event.currentTarget.getBoundingClientRect();
    const events=event.nativeEvent.getCoalescedEvents?.() ?? [];
    const eventPoints=events.length?events.slice(-24):[event.nativeEvent];
    for(const e of eventPoints) {
      const point=inkPointAt(e.clientX,e.clientY,bounds);
      const distance=Math.hypot(point[0]-g.last[0],point[1]-g.last[1]);
      if(distance<1)continue;
      if(g.tool==="eraser"){
        const steps=Math.min(36,Math.ceil(distance/Math.max(4,widths.eraser)));
        for(let i=1;i<=steps;i+=1)g.value=eraseInkAt(g.value,[
          g.last[0]+(point[0]-g.last[0])*i/steps,
          g.last[1]+(point[1]-g.last[1])*i/steps,
        ],widths.eraser);
      }else if(g.draft){
        const allowed=Math.min(inkBounds.pointsPerStroke,inkBounds.points-used);
        const pts=g.draft.points;
        g.draft={...g.draft,points:pts.length<allowed?[...pts,point]:allowed>3?[...pts.filter((_,i)=>i%2===0),point]:[...pts.slice(0,-1),point]};
      }
      g.last=point;
    }
    setPreview({strokes:g.value,draft:g.draft});
  }
  function end(event:PointerEvent<SVGSVGElement>,success:boolean) {
    const g=gesture.current;if(!g||event.pointerId!==g.id)return;
    gesture.current=undefined;
    setPreview(undefined);
    if(event.currentTarget.hasPointerCapture(g.id))event.currentTarget.releasePointerCapture(g.id);
    if(!success)return;
    if(g.draft){persist([...g.value,g.draft]);setNotice("");}
    else if(g.value!==g.before){persist(g.value);setNotice("Stroke erased.");}
  }
  const button = styles.button;
  const visible = preview ?? {strokes};
  return <section className={styles.drawing} aria-label="Sketchpad">
    <header className={styles.heading}>
      <div><h3>Sketchpad</h3><p>Use a mouse, touch or stylus. Drawings save with this page.</p></div>
      {!disabled&&<button type="button" className={button} aria-pressed={mode} onClick={()=>setMode(v=>!v)}><Pencil size={15} aria-hidden="true"/>{mode?"Exit drawing mode":"Draw"}</button>}
    </header>
    {!disabled&&<div className={styles.toolbar} role="group" aria-label="Drawing tools">
      {tools.map(([value,label,Icon])=><button type="button" className={button} key={value} aria-pressed={tool===value} onClick={()=>{setTool(value);setMode(true);}} title={label}><Icon size={16} aria-hidden="true"/>{label}</button>)}
      {tool!=="eraser"&&<label className={styles.select}><span>Colour</span><span className={styles.swatch} style={{backgroundColor:inkPalette[colors[tool]]}} aria-hidden="true"/><select value={colors[tool]} onChange={e=>{const color=e.target.value;if(notebookInkColor(color))setColors(v=>({...v,[tool]:color}));}}>{palette.map(color=><option key={color} value={color}>{inkNames[color]}</option>)}</select></label>}
      <label className={styles.select}><span>{tool==="eraser"?"Size":"Width"}</span><select value={widths[tool]} onChange={e=>setWidths(v=>({...v,[tool]:Number(e.target.value)}))}>{widthOptions[tool].map((n,i)=><option key={n} value={n}>{["Fine","Medium","Thick","Bold"][i]}</option>)}</select></label>
      <button type="button" className={button} onClick={()=>{const prior=undo.at(-1);if(prior){setUndo(undo.slice(0,-1));setRedo([...redo,strokes]);onChange(prior);setNotice("Undid last drawing edit.");}}} disabled={!undo.length} aria-label="Undo drawing edit" title="Undo"><Undo2 size={17} aria-hidden="true"/></button>
      <button type="button" className={button} onClick={()=>{const next=redo.at(-1);if(next){setRedo(redo.slice(0,-1));setUndo([...undo,strokes]);onChange(next);setNotice("Redid drawing edit.");}}} disabled={!redo.length} aria-label="Redo drawing edit" title="Redo"><Redo2 size={17} aria-hidden="true"/></button>
    </div>}
    <div className={styles.toolbar} role="group" aria-label="Sketch paper and export">
      <label className={styles.select}><span>Paper</span><select value={paper} onChange={e=>setPaper(e.target.value as Paper)}><option value="plain">Plain</option><option value="ruled">Ruled</option><option value="grid">Grid</option></select></label>
      <label className={styles.select}><span>Tone</span><select value={dark?"dark":"light"} onChange={e=>{const isDark=e.target.value==="dark";setDark(isDark);setColors(previous=>({...previous,pen:isDark&&previous.pen==="graphite"?"white":!isDark&&previous.pen==="white"?"graphite":previous.pen}));}}><option value="light">Light</option><option value="dark">Dark</option></select></label>
      <button type="button" className={button} disabled={!strokes.length} onClick={()=>downloadInk(strokes,paper,dark,setNotice)}><Download size={16} aria-hidden="true"/> Export PNG</button>
      {!disabled&&<button type="button" className={button} disabled={!strokes.length} onClick={()=>setClear(!clear)} aria-expanded={clear}><Trash2 size={16} aria-hidden="true"/> Clear</button>}
    </div>
    {clear&&<div className={styles.confirm}><span>Clear all strokes on this page?</span><button type="button" className={button} onClick={()=>{persist([]);setNotice("Sketch cleared. You can undo this.");setClear(false);}}>Clear sketch</button><button type="button" className={button} onClick={()=>setClear(false)}>Cancel</button></div>}
    <svg className={styles.canvas} data-drawing={active} data-dark={dark} role="img" aria-label="Notebook sketch" viewBox={`0 0 ${inkBounds.unit} ${inkBounds.height}`}
      onPointerDown={begin} onPointerMove={move} onPointerUp={e=>end(e,true)} onPointerCancel={e=>end(e,false)} onLostPointerCapture={e=>end(e,false)}>
      <defs><pattern id={guide} width="35" height="35" patternUnits="userSpaceOnUse"><path d={paper==="grid"?"M35 0H0V35":"M0 0H35"} fill="none" className={styles.rule}/></pattern></defs>
      <rect width="100%" height="100%" className={styles.paper}/>
      {paper!=="plain"&&<rect width="100%" height="100%" fill={`url(#${guide})`}/>}
      {visible.strokes.map((stroke,index)=><Stroke key={index} stroke={stroke}/>)}
      {visible.draft&&<Stroke stroke={visible.draft}/>}
    </svg>
    <p className={styles.note}>{disabled?"Read-only sketch.":active?"Drawing mode is on. Turn it off to scroll over the sketch on a touchscreen.":"Tap Draw to begin. The sketch surface won’t intercept scrolling until drawing mode is on."}</p>
    <p role="status" className={styles.note}>{notice}</p>
  </section>;
}
