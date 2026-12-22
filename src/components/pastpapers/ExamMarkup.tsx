"use client";
import { useId, useRef, useState, type PointerEvent as PE } from "react";

export type ExamPoint = {x:number;y:number;p:number};
export type ExamMark =
  | {id:string;kind:"ink"|"line";color:string;width:number;opacity:number;points:ExamPoint[]}
  | {id:string;kind:"text"|"math";color:string;x:number;y:number;text:string};
type Ink = Extract<ExamMark,{points:ExamPoint[]}>;
type Tool = "Select"|"Hand"|"Text box"|"Maths"|"Pen"|"Highlighter"|"Eraser"|"Ruler";
const tools:Tool[]=["Select","Hand","Text box","Maths","Pen","Highlighter","Eraser","Ruler"];
const W=1000,H=680;
const clamp=(v:number, max:number)=>Math.min(max,Math.max(0,v));
const size=(width:number,p:number)=>width*(.45+1.1*p);
const isInk=(m:ExamMark):m is Ink=>"points" in m;
type Gesture={id:number;start:ExamPoint;client:[number,number];scroll:[number,number];draft?:ExamMark;original?:ExamMark;erase:Set<string>};
const button="min-h-9 rounded-lg border border-[var(--surface-border)] px-2.5 text-sm hover:border-accent disabled:opacity-40";
function move(mark:ExamMark,x:number,y:number):ExamMark {
  return isInk(mark) ? {...mark,points:mark.points.map(p=>({...p,x:clamp(p.x+x,W),y:clamp(p.y+y,H)}))}
    : {...mark,x:clamp(mark.x+x,W-15),y:Math.max(20,clamp(mark.y+y,H-10))};
}
function hit(mark:ExamMark,p:ExamPoint) {
  if(!isInk(mark)) return p.x>=mark.x-10&&p.x<=mark.x+Math.max(30,...mark.text.split("\n").map(t=>t.length*13))&&p.y>=mark.y-25&&p.y<=mark.y+23*mark.text.split("\n").length;
  return mark.points.some((b,i)=>{
    const a=mark.points[i-1]??b, dx=b.x-a.x,dy=b.y-a.y;
    const f=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1),1);
    return Math.hypot(p.x-a.x-f*dx,p.y-a.y-f*dy)<Math.max(12,mark.width);
  });
}
function Drawing({m,selected}:{m:ExamMark;selected?:boolean}){
  if(!isInk(m)) return <text x={m.x} y={m.y} fill={m.color} fontSize="21" fontFamily={m.kind==="math"?"Cambria Math, serif":"system-ui"} stroke={selected?"#3b82f6":undefined} strokeWidth={.7} paintOrder="stroke">{m.text.split("\n").map((t,i)=><tspan key={i} x={m.x} dy={i?23:0}>{t||" "}</tspan>)}</text>;
  const first=m.points[0]; if(!first)return null;
  return <g opacity={m.opacity}>{m.points.length===1?<circle cx={first.x} cy={first.y} r={size(m.width,first.p)/2} fill={m.color}/>:m.points.slice(1).map((p,i)=>{
    const q=m.points[i];return <line key={i} x1={q.x} y1={q.y} x2={p.x} y2={p.y} stroke={m.color} strokeLinecap="round" strokeWidth={size(m.width,(p.p+q.p)/2)}/>;
  })}{selected&&<circle cx={first.x} cy={first.y} r="7" stroke="#3b82f6" fill="none"/>}</g>;
}

export function ExamMarkup({marks,onChange,disabled=false,graphGrid=false}:{marks:ExamMark[];onChange:(m:ExamMark[])=>void;disabled?:boolean;graphGrid?:boolean}){
  const [tool,setTool]=useState<Tool>("Pen"),[color,setColor]=useState("#18264b"),[nib,setNib]=useState(4);
  const [pressure,setPressure]=useState(true),[smooth,setSmooth]=useState(true),[ruled,setRuled]=useState(false),[zoom,setZoom]=useState(100);
  const [selected,setSelected]=useState(""),[label,setLabel]=useState(""),[at,setAt]=useState<ExamPoint>(),[preview,setPreview]=useState<ExamMark>();
  const [erased,setErased]=useState(new Set<string>()),[hist,setHist]=useState<{undo:ExamMark[][];redo:ExamMark[][]}>({undo:[],redo:[]});
  const scroller=useRef<HTMLDivElement>(null), event=useRef<Gesture>(null),id=useId();
  function commit(next:ExamMark[]){if(disabled)return;setHist({undo:[...hist.undo.slice(-19),marks],redo:[]});onChange(next);}
  function history(redo=false){
    const stack=redo?hist.redo:hist.undo;if(disabled||!stack.length)return;
    setHist(redo?{undo:[...hist.undo,marks],redo:stack.slice(0,-1)}:{undo:stack.slice(0,-1),redo:[...hist.redo,marks]});onChange(stack[stack.length-1]);setSelected("");
  }
  function point(e:PE<SVGSVGElement>):ExamPoint {
    const r=e.currentTarget.getBoundingClientRect();return {x:clamp((e.clientX-r.left)*W/r.width,W),y:clamp((e.clientY-r.top)*H/r.height,H),p:pressure&&e.pointerType==="pen"&&e.pressure>0?clamp(e.pressure,1):.5};
  }
  function addLabel(){
    if(disabled||!label.trim()||(!selected&&marks.length>=350))return;
    const q=at??{x:26,y:55,p:.5};const m:ExamMark={id:selected||crypto.randomUUID(),kind:tool==="Maths"?"math":"text",color,x:Math.min(q.x,W-20),y:Math.max(22,Math.min(q.y,H-16)),text:label.trim()};
    commit(selected?marks.map(k=>k.id===selected?m:k):[...marks,m]);setAt(undefined);setLabel("");setSelected("");
  }
  function start(e:PE<SVGSVGElement>){
    if(event.current||e.button!==0||!e.isPrimary||(disabled&&tool!=="Hand"))return;
    const p=point(e),m=[...marks].reverse().find(k=>hit(k,p));
    if(tool==="Text box"||tool==="Maths"){setAt(p);return;}
    const g:Gesture={id:e.pointerId,start:p,client:[e.clientX,e.clientY],scroll:[scroller.current?.scrollLeft??0,scroller.current?.scrollTop??0],erase:new Set()};
    if(tool==="Select"){setSelected(m?.id??"");if(!m)return;g.original=m;}
    else if(tool==="Eraser"&&m){g.erase.add(m.id);setErased(new Set(g.erase));}
    else if(tool!=="Hand"&&tool!=="Eraser"){
      if(marks.length>=350)return;
      const wide=tool==="Highlighter";
      g.draft={id:crypto.randomUUID(),kind:tool==="Ruler"?"line":"ink",color:wide&&color==="#18264b"?"#facc15":color,width:wide?nib*5:nib,opacity:wide?0.34:1,points:[p]};
      setPreview(g.draft);
    }
    event.current=g;e.currentTarget.setPointerCapture(e.pointerId);
  }
  function drag(e:PE<SVGSVGElement>){
    const g=event.current;if(!g||g.id!==e.pointerId)return;
    if(tool==="Hand"){scroller.current?.scrollTo(g.scroll[0]+g.client[0]-e.clientX,g.scroll[1]+g.client[1]-e.clientY);return;}
    if(disabled)return;
    const p=point(e);
    if(tool==="Select"&&g.original){g.draft=move(g.original,p.x-g.start.x,p.y-g.start.y);}
    else if(tool==="Eraser"){
      const m=[...marks].reverse().find(k=>!g.erase.has(k.id)&&hit(k,p));if(m){g.erase.add(m.id);setErased(new Set(g.erase));}return;
    } else if(g.draft&&isInk(g.draft)){
      if(tool==="Ruler"){
        if(e.shiftKey){const dx=p.x-g.start.x,dy=p.y-g.start.y,a=Math.round(Math.atan2(dy,dx)/(Math.PI/4))*(Math.PI/4);p.x=clamp(g.start.x+Math.hypot(dx,dy)*Math.cos(a),W);p.y=clamp(g.start.y+Math.hypot(dx,dy)*Math.sin(a),H);}
        g.draft={...g.draft,points:[{...g.start,p:.5},{...p,p:.5}]};
      }else{
        const q=g.draft.points.at(-1)!;if(g.draft.points.length>=600||Math.hypot(p.x-q.x,p.y-q.y)<1.5)return;
        if(smooth){p.x=(p.x*3+q.x)/4;p.y=(p.y*3+q.y)/4;}if(tool==="Highlighter")p.p=.5;
        g.draft={...g.draft,points:[...g.draft.points,p]};
      }
    }
    setPreview(g.draft);
  }
  function end(e:PE<SVGSVGElement>,cancel=false){
    const g=event.current;if(!g||g.id!==e.pointerId)return;
    event.current=null;setPreview(undefined);setErased(new Set());
    if(cancel||disabled)return;
    if(g.erase.size)commit(marks.filter(m=>!g.erase.has(m.id)));
    else if(g.draft){const draft=g.draft;commit(g.original?marks.map(m=>m.id===draft.id?draft:m):[...marks,draft]);}
  }
  const selectedMark=marks.find(m=>m.id===selected);
  return <section aria-label="Exam working area" className="space-y-3">
    <div role="group" aria-label="Writing tools" className="flex flex-wrap gap-2">{tools.map(t=><button key={t} type="button" disabled={disabled&&t!=="Hand"} aria-pressed={tool===t} className={button+(tool===t?" bg-accent/15 text-accent":"")} onClick={()=>{setTool(t);setSelected("");setAt(undefined);setLabel("");}}>{t}</button>)}
      <button type="button" className={button} disabled={disabled||!hist.undo.length} onClick={()=>history()}>Undo</button>
      <button type="button" className={button} disabled={disabled||!hist.redo.length} onClick={()=>history(true)}>Redo</button>
    </div>
    <details className="rounded-lg border border-[var(--surface-border)] p-3 text-sm"><summary className="cursor-pointer font-semibold">Writing options</summary>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <label className="inline-flex items-center gap-1">Colour <input type="color" value={color} disabled={disabled} onChange={e=>setColor(e.target.value)} /></label>
        <label>Nib <select value={nib} disabled={disabled} onChange={e=>setNib(Number(e.target.value))} className={button+" bg-primary"}><option value="2">Fine</option><option value="4">Medium</option><option value="8">Bold</option></select></label>
        <label><input type="checkbox" checked={pressure} disabled={disabled} onChange={e=>setPressure(e.target.checked)} /> Pen pressure</label>
        <label><input type="checkbox" checked={smooth} disabled={disabled} onChange={e=>setSmooth(e.target.checked)} /> Smoothing</label>
        <label><input type="checkbox" checked={ruled} onChange={e=>setRuled(e.target.checked)} /> Writing lines</label>
        <label>Zoom <select value={zoom} onChange={e=>setZoom(Number(e.target.value))} className={button+" bg-primary"}>{[100,125,150,200].map(z=><option key={z} value={z}>{z}%</option>)}</select></label>
      </div>
    </details>
    {!disabled&&(tool==="Text box"||tool==="Maths")&&<div className="flex flex-wrap items-end gap-2">
      <label className="grid flex-1 gap-1 text-sm">{tool==="Maths"?"Maths label (e.g. x² + √y)":"Text box content"}<textarea maxLength={256} rows={2} className={button+" bg-primary py-2"} value={label} onChange={e=>setLabel(e.target.value)}/></label>
      <button type="button" className={button} onClick={addLabel} disabled={!label.trim()}>{selected?"Save label":"Add label"}</button>
      <p className="basis-full text-xs text-secondary">{at?"Label position selected.":"Tap the sheet to position the label."}</p>
    </div>}
    {tool==="Select"&&marks.length>0&&!disabled&&<div className="flex flex-wrap gap-2 text-sm">
      <label>Object <select className={button+" max-w-40 bg-primary"} value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Choose</option>{marks.map((m,i)=><option key={m.id} value={m.id}>{i+1}. {isInk(m)?m.kind:m.text.slice(0,24)}</option>)}</select></label>
      {selectedMark&&<button className={button} onClick={()=>{commit(marks.filter(m=>m.id!==selected));setSelected("");}}>Delete object</button>}
      {selectedMark&&!isInk(selectedMark)&&<button className={button} onClick={()=>{setTool(selectedMark.kind==="math"?"Maths":"Text box");setAt({...selectedMark,p:.5});setLabel(selectedMark.text);setColor(selectedMark.color);}}>Edit label</button>}
    </div>}
    <p className="text-xs text-secondary">{tool==="Ruler"?"Drag for a straight line. Hold Shift to snap to an angle.":tool==="Hand"?"Zoom in, then drag to pan.":tool==="Select"?"Select and drag an object to move it. Use the arrow keys on the sheet for small adjustments.":"Use a mouse, touch, or a pressure-sensitive pen. Marks stay on your working sheet."}</p>
    {marks.length>=350&&<p role="status" className="text-xs text-secondary">This sheet is full. Delete a mark to add more.</p>}
    <div ref={scroller} className="max-h-[65vh] overflow-auto rounded-xl border border-slate-200 bg-white">
      <svg aria-label="Working sheet" role="group" tabIndex={0} viewBox={`0 0 ${W} ${H}`} className="block max-w-none touch-none select-none" style={{width:zoom+"%",cursor:tool==="Hand"?"grab":tool==="Select"?"default":"crosshair"}}
        onPointerDown={start} onPointerMove={drag} onPointerUp={e=>end(e)} onPointerCancel={e=>end(e,true)} onLostPointerCapture={e=>end(e,true)}
        onKeyDown={e=>{
          if(disabled)return;
          if((e.ctrlKey||e.metaKey)&&["z","y"].includes(e.key.toLowerCase())){e.preventDefault();history(e.shiftKey||e.key.toLowerCase()==="y");return;}
          if(e.key==="Escape"){setSelected("");return;}
          const dir:Record<string,[number,number]>={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
          if(tool==="Select"&&selected&&dir[e.key]){e.preventDefault();const [x,y]=dir[e.key],n=e.shiftKey?15:3;commit(marks.map(m=>m.id===selected?move(m,x*n,y*n):m));}
        }}>
        <defs><pattern id={id} width="1000" height="28" patternUnits="userSpaceOnUse"><path d="M0 27.5H1000" stroke="#dce5f2" /></pattern><pattern id={id+"-graph"} width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#ccdbea" strokeWidth="1"/></pattern></defs>
        <rect width={W} height={H} fill="white"/>{graphGrid ? <><rect width={W} height={H} fill={`url(#${id}-graph)`}/><path d="M0 340H1000M500 0V680" stroke="#94a3b8" strokeWidth={2}/></> : ruled&&<rect width={W} height={H} fill={`url(#${id})`} />}
        {marks.filter(m=>m.id!==preview?.id&&!erased.has(m.id)).map(m=><Drawing key={m.id} m={m} selected={m.id===selected} />)}
        {preview&&<Drawing m={preview} selected={preview.id===selected}/>}
        {at&&!disabled&&<circle cx={at.x} cy={at.y} r="5" stroke="#3b82f6" strokeWidth="2" fill="none"/>}
      </svg>
    </div>
  </section>;
}
