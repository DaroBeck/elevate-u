"use client";

import {
  ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, Copy, Crosshair, Download, FileText, FolderPlus, Grip, Hand, LayoutGrid,
  Link2, Maximize, Minus, MoveUpRight, Plus, Redo2, Trash2, Undo2, Upload, X,
} from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import {
  addCanvasArrow, CANVAS_CARD, CANVAS_COLORS, CANVAS_LIMIT, CANVAS_ZOOM, canvasArrowPath, canvasCamera, canvasHome,
  canvasPoint, canvasCardSize, canvasGroupBounds, arrangeCanvasCards, moveCanvasGroup, removeCanvasGroup, resizeCanvasCard, CANVAS_SIZES, emptyCanvas, fitNotebookCanvas, moveCanvasCard, parseNotebookCanvas, positionCanvasCard,
  removeCanvasCard, screenToCanvas, zoomCanvas, type CanvasCamera, type CanvasCard, type CanvasColor,
  type CanvasPoint, type NotebookCanvasData,
} from "@/lib/notebookCanvas";
import styles from "./NotebookCanvas.module.css";

type NoteLink={id:string;title:string};
export type NotebookCanvasProps={storageKey:string;notes:readonly NoteLink[];onOpenNote:(id:string)=>void;onCreateNote?:(title:string,body:string)=>string|undefined};
export const notebookCanvasStorageKey=(owner:string)=>"elevateu:notebook-canvas:v1:"+owner;
const changed="elevateu:notebook-canvas";
const storageCache=new Map<string,{raw:string|null;data:NotebookCanvasData}>();
const volatile=new Map<string,NotebookCanvasData>();
const newId=()=>crypto.randomUUID();

function readCanvas(key:string){
  const inMemory=volatile.get(key);
  if(inMemory)return inMemory;
  try{
    const raw=localStorage.getItem(key),old=storageCache.get(key);
    if(old&&old.raw===raw)return old.data;
    const data=parseNotebookCanvas(raw)??emptyCanvas;
    storageCache.set(key,{raw,data});return data;
  }catch{return emptyCanvas;}
}
function writeCanvas(key:string,data:NotebookCanvasData){
  let durable=true;
  try{
    localStorage.setItem(key,JSON.stringify(data));
    volatile.delete(key);
  }catch{volatile.set(key,data);durable=false;}
  window.dispatchEvent(new CustomEvent(changed,{detail:key}));
  return durable;
}
function subscribeCanvas(key:string,listener:()=>void){
  const fromOtherTab=(event:StorageEvent)=>{if(!event.key||event.key===key)listener();};
  const fromHere=(event:Event)=>{if((event as CustomEvent).detail===key)listener();};
  window.addEventListener("storage",fromOtherTab);window.addEventListener(changed,fromHere);
  return ()=>{window.removeEventListener("storage",fromOtherTab);window.removeEventListener(changed,fromHere);};
}

type Drag =
  | {kind:"pan";id:number;anchor:CanvasPoint;view:CanvasCamera;moved?:true;current?:CanvasCamera}
  | {kind:"card";id:number;card:string;anchor:CanvasPoint;origin:CanvasPoint;zoom:number;point?:CanvasPoint}
  | {kind:"pinch";id:number;other:number;world:CanvasPoint;distance:number;view:CanvasCamera;current?:CanvasCamera};
const gap=(a:CanvasPoint,b:CanvasPoint)=>Math.hypot(a.x-b.x,a.y-b.y);
const midpoint=(a:CanvasPoint,b:CanvasPoint)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});

function Action({label,children,onClick,pressed,disabled}:{label:string;children:ReactNode;onClick:()=>void;pressed?:boolean;disabled?:boolean}){
  return <button type="button" className={styles.action} onClick={onClick} aria-pressed={pressed} aria-label={label} title={label} disabled={disabled}>{children}</button>;
}

export function NotebookCanvas(props:NotebookCanvasProps) {
  return <CanvasWorkspace key={props.storageKey} {...props}/>;
}

function CanvasWorkspace({storageKey,notes,onOpenNote,onCreateNote}:NotebookCanvasProps) {
  const snapshot=useCallback(()=>readCanvas(storageKey),[storageKey]);
  const sub=useCallback((listener:()=>void)=>subscribeCanvas(storageKey,listener),[storageKey]);
  const data=useSyncExternalStore(sub,snapshot,()=>emptyCanvas);
  const [selected,setSelected]=useState<string>();
  const [connect,setConnect]=useState<string>();
  const [pan,setPan]=useState(false);
  const [selection,setSelection]=useState("");
  const [notePicker,setNotePicker]=useState(false);
  const [noteQuery,setNoteQuery]=useState("");
  const [groupName,setGroupName]=useState("");
  const [activeGroup,setActiveGroup]=useState<string>();
  const [message,setMessage]=useState("");
  const [exporting,setExporting]=useState(false);
  const [pending,setPending]=useState<NotebookCanvasData>();
  const [history,setHistory]=useState<{past:NotebookCanvasData[];future:NotebookCanvasData[]}>({past:[],future:[]});
  const [dragCard,setDragCard]=useState<{id:string;point:CanvasPoint}>();
  const [dragView,setDragView]=useState<CanvasCamera>();
  const stage=useRef<HTMLDivElement>(null);
  const file=useRef<HTMLInputElement>(null);
  const pointers=useRef(new Map<number,CanvasPoint>());
  const gesture=useRef<Drag|undefined>(undefined);
  const arrowMarker=useId();
  const instructions=useId();
  const card=data.cards.find(row=>row.id===selected);
  const group=data.groups?.find(row=>row.id===activeGroup);
  const view=dragView??data.view;
  const limit=data.cards.length>=CANVAS_LIMIT.cards;
  const noteTitles=new Map(notes.map(note=>[note.id,note.title]));
  const cardTitle=(row:CanvasCard)=>row.title.trim()||(row.noteId?noteTitles.get(row.noteId)?.trim():undefined)||"Untitled card";
  const rendered=data.cards.map(row=>row.id===dragCard?.id?{...row,...dragCard.point}:row);
  const byId=new Map(rendered.map(row=>[row.id,row]));

  function commit(change:(previous:NotebookCanvasData)=>NotebookCanvasData,undo=true){
    const previous=readCanvas(storageKey), next=change(previous);
    if(next===previous)return;
    if(undo)setHistory(current=>({past:[...current.past,previous].slice(-30),future:[]}));
    if(!writeCanvas(storageKey,next))setMessage("This browser couldn’t save the board. Export a JSON backup before closing.");
  }
  function timeTravel(back:boolean){
    const current=readCanvas(storageKey);
    const next=back?history.past.at(-1):history.future[0];
    if(!next)return;
    setHistory(back?{past:history.past.slice(0,-1),future:[current,...history.future]}:{past:[...history.past,current],future:history.future.slice(1)});
    if(!writeCanvas(storageKey,next))setMessage("Changes are in memory only. Export a backup.");
    else setMessage(back?"Undid canvas edit.":"Redid canvas edit.");
    setConnect(undefined);setSelection("");
  }
  function setView(camera:CanvasCamera){commit(previous=>({...previous,view:canvasCamera(camera)}),false);}
  function centre(){
    const rect=stage.current?.getBoundingClientRect();
    return {x:(rect?.width??600)/2,y:(rect?.height??400)/2};
  }
  function fit(){
    const size=stage.current?.getBoundingClientRect();
    if(size)setView(fitNotebookCanvas(data.cards,size));
  }
  function addCard(noteId?:string){
    if(limit)return;
    const id=newId(), screen=centre(),world=screenToCanvas(view,screen);
    const first=!data.cards.length;
    commit(previous=>{
      if(previous.cards.length>=CANVAS_LIMIT.cards)return previous;
      const point=positionCanvasCard(previous,first?{x:36,y:36}:{x:world.x-CANVAS_CARD.width/2,y:world.y-CANVAS_CARD.height/2});
      return {...previous,cards:[...previous.cards,{id,title:noteId?"":"New idea",body:"",color:noteId?"lavender":"paper",...point,...(noteId?{noteId}:{})}]};
    });
    setSelected(id);setNotePicker(false);setConnect(undefined);setSelection("");
    setMessage(noteId?"Linked note added to the canvas.":"Idea card added. Edit it in Card details.");
  }
  function createGroup(){
    const title=groupName.trim().slice(0,80);
    if(!title||!card||(data.groups?.length??0)>=CANVAS_LIMIT.groups)return;
    const id=newId();
    commit(previous=>({...previous,groups:[...(previous.groups??[]),{id,title,color:"lavender"}],cards:previous.cards.map(c=>c.id===card.id?{...c,groupId:id}:c)}));
    setActiveGroup(id);setGroupName("");setMessage("Created a group around this card. Assign other cards to it in Card details.");
  }
  function duplicateCard(row:CanvasCard){
    if(limit)return;
    const id=newId();
    commit(previous=>({...previous,cards:[...previous.cards,{...row,id,...positionCanvasCard(previous,{x:row.x+canvasCardSize(row).width+32,y:row.y})}]}));
    setSelected(id);setConnect(undefined);setMessage("Duplicated card without duplicating its linked notebook page.");
  }
  function select(id:string){
    if(connect&&connect!==id){join(connect,id);return;}
    setSelected(id);setSelection("");
  }
  function join(from:string,to:string){
    const current=readCanvas(storageKey);
    const next=addCanvasArrow(current,newId(),from,to);
    if(next===current){setMessage("That connection already exists or couldn’t be added.");return;}
    commit(()=>next);
    setMessage("Arrow added.");
    setConnect(undefined);setSelection("");
  }
  function nudge(row:CanvasCard,x:number,y:number){
    commit(current=>{
      const found=current.cards.find(item=>item.id===row.id);
      return found?moveCanvasCard(current,row.id,{x:found.x+x,y:found.y+y},false):current;
    });
    setMessage("Moved card.");
  }
  function bringIntoView(row:CanvasCard){
    const anchor=centre();
    const size=canvasCardSize(row);
    setView({...view,x:anchor.x-(row.x+size.width/2)*view.zoom,y:anchor.y-(row.y+size.height/2)*view.zoom});
    select(row.id);
  }
  function local(event:PointerEvent){
    const rect=stage.current?.getBoundingClientRect();
    return {x:event.clientX-(rect?.left??0),y:event.clientY-(rect?.top??0)};
  }
  function capture(id:number){try{stage.current?.setPointerCapture(id);}catch{/* Browser may have released the pointer. */}}
  function down(event:PointerEvent,row?:CanvasCard){
    if(event.button!==0&&!event.isPrimary)return;
    if(event.pointerType==="mouse"&&event.button!==0&&event.button!==1)return;
    const point=local(event);
    if(row&&connect&&connect!==row.id){event.stopPropagation();join(connect,row.id);return;}
    if(row)event.stopPropagation();
    pointers.current.set(event.pointerId,point);
    if(pointers.current.size===2&&event.pointerType==="touch"){
      const [a,b]=[...pointers.current.entries()];
      gesture.current={kind:"pinch",id:a[0],other:b[0],world:screenToCanvas(view,midpoint(a[1],b[1])),distance:Math.max(gap(a[1],b[1]),1),view};
      setDragCard(undefined);capture(event.pointerId);return;
    }
    if(gesture.current)return;
    if(row&&!pan&&event.button!==1){
      setSelected(row.id);setSelection("");
      gesture.current={kind:"card",id:event.pointerId,card:row.id,anchor:point,origin:{x:row.x,y:row.y},zoom:view.zoom};
      // Delay capture until this becomes a drag. A tap can retain its normal focus and click.
    }else{
      capture(event.pointerId);
      gesture.current={kind:"pan",id:event.pointerId,anchor:point,view};
    }
  }
  function pointerMove(event:PointerEvent){
    if(!pointers.current.has(event.pointerId))return;
    const point=local(event);
    pointers.current.set(event.pointerId,point);
    const current=gesture.current;
    if(!current)return;
    if(current.kind==="pinch"){
      const a=pointers.current.get(current.id),b=pointers.current.get(current.other);
      if(!a||!b)return;
      const anchor=midpoint(a,b),zoom=Math.min(CANVAS_ZOOM.max,Math.max(CANVAS_ZOOM.min,current.view.zoom*gap(a,b)/current.distance));
      current.current=canvasCamera({zoom,x:anchor.x-current.world.x*zoom,y:anchor.y-current.world.y*zoom});
      setDragView(current.current);
    }else if(current.id===event.pointerId){
      const x=point.x-current.anchor.x,y=point.y-current.anchor.y;
      if(current.kind==="pan"){
        if(Math.hypot(x,y)>3)current.moved=true;
        if(current.moved){
          current.current=canvasCamera({...current.view,x:current.view.x+x,y:current.view.y+y});
          setDragView(current.current);
        }
      }else if(current.point||Math.hypot(x,y)>5){
        capture(event.pointerId);
        current.point=canvasPoint({x:current.origin.x+x/current.zoom,y:current.origin.y+y/current.zoom},data.snap&&!event.altKey);
        setDragCard({id:current.card,point:current.point});
      }
    }
  }
  function pointerEnd(event:PointerEvent,cancelled=false){
    pointers.current.delete(event.pointerId);
    const current=gesture.current;
    if(!current||(current.id!==event.pointerId&&!(current.kind==="pinch"&&current.other===event.pointerId)))return;
    gesture.current=undefined;
    if(!cancelled){
      if(current.kind==="card"&&current.point){
        const point=current.point;
        commit(previous=>moveCanvasCard(previous,current.card,point,false));
        setMessage("Moved card.");
      }else if(current.kind!=="card"&&current.current){setView(current.current);}
      else if(current.kind==="pan"&&!current.moved&&!pan){setSelected(undefined);setConnect(undefined);}
    }
    setDragCard(undefined);setDragView(undefined);
  }
  function keyboard(event:KeyboardEvent,row?:CanvasCard){
    if(event.key==="Escape"){
      if(connect||notePicker){event.stopPropagation();setConnect(undefined);setNotePicker(false);}
      else setSelected(undefined);
      return;
    }
    const direction=({ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]} as Record<string,number[]>)[event.key];
    if(direction){
      event.preventDefault();
      if(row)nudge(row,direction[0]*(event.shiftKey?60:20),direction[1]*(event.shiftKey?60:20));
      else setView({...view,x:view.x-direction[0]*40,y:view.y-direction[1]*40});
    } else if(!row&&(event.key==="+"||event.key==="="||event.key==="-"||event.key==="0")){
      event.preventDefault();
      if(event.key==="0")fit();
      else setView(zoomCanvas(view,view.zoom*(event.key==="-"?0.8:1.25),centre()));
    }
  }

  useEffect(()=>{
    // Ctrl/Command + wheel zooms the board while normal wheel scrolls the page.
    const el=stage.current;
    if(!el)return;
    function wheel(event:WheelEvent){
      if(!el || !(event.ctrlKey||event.metaKey))return;
      event.preventDefault();
      const rect=el.getBoundingClientRect(), previous=readCanvas(storageKey);
      writeCanvas(storageKey,{...previous,view:zoomCanvas(previous.view,previous.view.zoom*Math.exp(-event.deltaY*.012),{x:event.clientX-rect.left,y:event.clientY-rect.top})});
    }
    el.addEventListener("wheel",wheel,{passive:false});
    return ()=>el.removeEventListener("wheel",wheel);
  },[storageKey]);

  function saveDownload(blob:Blob,name:string){
    const url=URL.createObjectURL(blob);
    const element=document.createElement("a");
    element.href=url;element.download=name;
    document.body.append(element);element.click();element.remove();
    window.setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function download(){
    saveDownload(new Blob([JSON.stringify(readCanvas(storageKey),null,2)],{type:"application/json"}),"elevateu-idea-canvas.json");
    setMessage("Canvas backup downloaded.");
  }
  async function downloadPng(){
    if(exporting)return;
    setExporting(true);setMessage("Preparing the whole canvas image…");
    try{
      const {exportNotebookCanvasPng}=await import("@/lib/notebookCanvasImage");
      const png=await exportNotebookCanvasPng(readCanvas(storageKey),noteTitles);
      saveDownload(png,"elevateu-idea-canvas.png");
      setMessage("Canvas PNG downloaded.");
    }catch(error){setMessage(error instanceof Error?error.message:"Couldn’t export a canvas image.");}
    finally{setExporting(false);}
  }
  async function upload(input:File|undefined){
    if(!input)return;
    try{
      const next=input.size<=CANVAS_LIMIT.file?parseNotebookCanvas(await input.text()):null;
      if(!next){setMessage("This file isn’t a supported Idea Canvas backup or exceeds its size limit.");return;}
      setPending(next);
    }catch{setMessage("Couldn’t read that file.");}
  }
  function restore(){
    if(!pending)return;
    commit(()=>pending);setPending(undefined);setSelected(undefined);setConnect(undefined);setSelection("");
    setMessage("Canvas restored. Linked notes open only if the same note exists in this notebook.");
  }
  const filteredNotes=notes.filter(note=>note.title.toLocaleLowerCase().includes(noteQuery.trim().toLocaleLowerCase())).slice(0,14);
  const connections=card?data.arrows.filter(arrow=>arrow.from===card.id||arrow.to===card.id):[];
  return <section aria-label="Idea Canvas" className={styles.workspace}>
    <header className={styles.header}>
      <div><h3>Idea Canvas</h3><p>Arrange ideas, connect them with arrows, and bring in pages from your notebook.</p></div>
      <div className={styles.actions}>
        <Action label="Add idea card" onClick={()=>addCard()} disabled={limit}><Plus size={16} aria-hidden/> Idea card</Action>
        <Action label="Add linked note" onClick={()=>{setNotePicker(!notePicker);setNoteQuery("");}} pressed={notePicker} disabled={limit}><FileText size={16} aria-hidden/> Linked note</Action>
      </div>
    </header>
    {notePicker&&<div className={styles.notePicker}>
      <label>Find a note<input type="search" value={noteQuery} onChange={e=>setNoteQuery(e.target.value)} placeholder="Search note titles" autoFocus/></label>
      {filteredNotes.length?<ul>{filteredNotes.map(note=><li key={note.id}><button type="button" onClick={()=>addCard(note.id)}>{note.title||"Untitled note"}</button></li>)}</ul>:<p>{notes.length?"No matching notes.":"Create a note first, then link it here."}</p>}
      <button className={styles.action} type="button" onClick={()=>setNotePicker(false)}>Close</button>
    </div>}
    <div className={styles.toolbar}>
      <div className={styles.actions}>
        <Action label="Pan mode" onClick={()=>setPan(!pan)} pressed={pan}><Hand size={16} aria-hidden/> <span>Pan</span></Action>
        <Action label="Snap to grid" onClick={()=>commit(previous=>({...previous,snap:!previous.snap}),false)} pressed={data.snap}><Grip size={16} aria-hidden/><span>Snap</span></Action>
        <Action label="Undo canvas edit" onClick={()=>timeTravel(true)} disabled={!history.past.length}><Undo2 size={16} aria-hidden/></Action>
        <Action label="Redo canvas edit" onClick={()=>timeTravel(false)} disabled={!history.future.length}><Redo2 size={16} aria-hidden/></Action>
        <Action label="Arrange cards by group" disabled={!data.cards.length} onClick={()=>{commit(arrangeCanvasCards);const next=readCanvas(storageKey);const size=stage.current?.getBoundingClientRect();if(size)setView(fitNotebookCanvas(next.cards,size));setMessage("Cards arranged by group. Undo to restore your layout.");}}><LayoutGrid size={16} aria-hidden/> Arrange</Action>
      </div>
      <div className={styles.actions}>
        <Action label="Zoom out" onClick={()=>setView(zoomCanvas(view,view.zoom/1.25,centre()))} disabled={view.zoom<=CANVAS_ZOOM.min}><Minus size={16} aria-hidden/></Action>
        <span className={styles.zoom} aria-label="Current canvas zoom">{Math.round(view.zoom*100)}%</span>
        <Action label="Zoom in" onClick={()=>setView(zoomCanvas(view,view.zoom*1.25,centre()))} disabled={view.zoom>=CANVAS_ZOOM.max}><Plus size={16} aria-hidden/></Action>
        <Action label="Fit cards" onClick={fit}><Maximize size={16} aria-hidden/></Action>
        <Action label="Reset camera to home position" onClick={()=>setView(canvasHome)}><Crosshair size={16} aria-hidden/></Action>
      </div>
    </div>
    <div className={styles.body}>
      <div>
        <p id={instructions} className="sr-only">Drag blank space to pan. Pinch or use zoom controls. Use the card list to jump, or press arrow keys on a focused card to move it.</p>
        {connect&&<p className={styles.connectHint}>Choose a destination card, or use the list in Card details. <button type="button" onClick={()=>setConnect(undefined)}>Cancel connection</button></p>}
        <div ref={stage} className={styles.stage} tabIndex={0} aria-label="Canvas drawing area" aria-describedby={instructions} data-pan={pan} data-drag={Boolean(dragCard||dragView)}
          onPointerDown={event=>down(event)} onPointerMove={pointerMove} onPointerUp={event=>pointerEnd(event)} onPointerCancel={event=>pointerEnd(event,true)}
          onKeyDown={event=>{if(event.target===event.currentTarget)keyboard(event);}}>
          {!data.cards.length&&<div className={styles.empty} onPointerDown={event=>event.stopPropagation()}>
            <MoveUpRight size={28} aria-hidden/><p>Start with a card.</p>
            <span>Put related ideas close together, then draw an arrow to show how they connect.</span>
            <button type="button" className={styles.action} onClick={()=>addCard()}>Add your first idea</button>
          </div>}
          <div className={styles.world} style={{transform:`translate(${view.x}px,${view.y}px) scale(${view.zoom})`}}>
            {(data.groups??[]).map(g=>{
              const bounds=canvasGroupBounds(rendered,g.id);
              return bounds?<div key={g.id} className={styles.groupRegion} data-color={g.color} style={{left:bounds.x,top:bounds.y,width:bounds.width,height:bounds.height}}><span>{g.title}</span></div>:null;
            })}
            <svg width="1" height="1" className={styles.arrows} aria-hidden="true">
              <defs><marker id={arrowMarker} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="context-stroke"/></marker></defs>
              {data.arrows.map(arrow=>{
                const from=byId.get(arrow.from),to=byId.get(arrow.to);
                if(!from||!to)return null;
                const route=canvasArrowPath(from,to);
                return <g key={arrow.id} data-highlight={selected===arrow.from||selected===arrow.to} data-color={arrow.color??"paper"}>
                  <path d={route.d} strokeDasharray={arrow.line==="dashed"?"7 5":undefined} markerStart={arrow.direction==="both"?`url(#${arrowMarker})`:undefined} markerEnd={arrow.direction!=="none"?`url(#${arrowMarker})`:undefined}/>
                  {arrow.label&&<text x={route.label.x} y={route.label.y} textAnchor="middle">{arrow.label}</text>}
                </g>;
              })}
            </svg>
            {rendered.map(row=><button key={row.id} type="button" className={styles.card} data-color={row.color} data-selected={selected===row.id} data-connecting={connect===row.id}
                style={{transform:`translate(${row.x}px,${row.y}px)`,...canvasCardSize(row),["--card-lines" as string]:Math.max(2,Math.floor((canvasCardSize(row).height-62)/15))}}
                aria-label={cardTitle(row)+(row.noteId?", linked note":", idea card")} aria-pressed={selected===row.id}
                tabIndex={(selected??rendered[0]?.id)===row.id?0:-1}
                onPointerDown={event=>down(event,row)} onClick={()=>{if(!pan)select(row.id);}} onKeyDown={event=>keyboard(event,row)}>
              <span className={styles.cardKind}>{row.noteId?<><FileText size={14} aria-hidden/> Linked note</>:<><Grip size={14} aria-hidden/> Idea</>}</span>
              <strong>{cardTitle(row)}</strong>
              <span className={styles.cardBody}>{row.body || (row.noteId ? noteTitles.get(row.noteId)?"Linked to your notebook":"Note not found on this device" : "Select to write an idea")}</span>
            </button>)}
          </div>
        </div>
        <div className={styles.stageFooter}>
          <span>{data.cards.length} {data.cards.length===1?"card":"cards"} · {data.arrows.length} {data.arrows.length===1?"arrow":"arrows"} · {data.groups?.length??0} groups</span>
          {data.cards.length>0&&<label>Jump to card <select value={card?.id??""} onChange={event=>{const row=data.cards.find(item=>item.id===event.target.value);if(row)bringIntoView(row);}}>
            <option value="" disabled>Choose a card</option>{data.cards.map(row=><option key={row.id} value={row.id}>{cardTitle(row)}</option>)}
          </select></label>}
        </div>
      </div>
      <aside className={styles.inspector} aria-label="Card details">
        {card ? <>
          <div className={styles.inspectorTitle}><h4>Card details</h4><button type="button" className={styles.action} aria-label="Clear card selection" onClick={()=>{setSelected(undefined);setConnect(undefined);}}><X size={16} aria-hidden/></button></div>
          <CardForm key={card.id} data={card} noteTitle={card.noteId?noteTitles.get(card.noteId):undefined}
            onChange={(patch,undo)=>commit(previous=>({...previous,cards:previous.cards.map(item=>item.id===card.id?{...item,...patch}:item)}),undo)}
            onOpenNote={card.noteId&&noteTitles.has(card.noteId)?()=>onOpenNote(card.noteId!):undefined}/>
          <fieldset className={styles.sizeFields}><legend>Card size</legend>
            <label>Width<select value={String(canvasCardSize(card).width)} onChange={e=>commit(previous=>resizeCanvasCard(previous,card.id,Number(e.target.value),canvasCardSize(card).height))}>{[...new Set([180,224,300,400,600,900,canvasCardSize(card).width])].filter(n=>n>=CANVAS_SIZES.minWidth).sort((a,b)=>a-b).map(n=><option key={n} value={n}>{n} px</option>)}</select></label>
            <label>Height<select value={String(canvasCardSize(card).height)} onChange={e=>commit(previous=>resizeCanvasCard(previous,card.id,canvasCardSize(card).width,Number(e.target.value)))}>{[...new Set([96,124,180,240,360,600,800,canvasCardSize(card).height])].sort((a,b)=>a-b).map(n=><option key={n} value={n}>{n} px</option>)}</select></label>
          </fieldset>
          <fieldset className={styles.form}><legend>Group cards</legend>
            <label>Group<select value={card.groupId??""} onChange={e=>{const id=e.target.value;commit(previous=>({...previous,cards:previous.cards.map(c=>c.id===card.id?{...c,groupId:id||undefined}:c)}));setActiveGroup(id||undefined);}}><option value="">No group</option>{(data.groups??[]).map(g=><option key={g.id} value={g.id}>{g.title}</option>)}</select></label>
            <div className={styles.connectSelect}><label>New group<input maxLength={80} placeholder="e.g. Key mechanisms" value={groupName} onChange={e=>setGroupName(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();createGroup();}}}/></label><Action label="Create group around card" onClick={createGroup} disabled={!groupName.trim()||(data.groups?.length??0)>=CANVAS_LIMIT.groups}><FolderPlus size={16} aria-hidden/></Action></div>
            {card.groupId&&<Action label="Manage this group" onClick={()=>setActiveGroup(card.groupId)}>Manage group</Action>}
          </fieldset>
          <fieldset className={styles.nudge}><legend>Move card</legend>
            <Action label="Move card left" onClick={()=>nudge(card,-20,0)}><ArrowLeft size={16} aria-hidden/></Action>
            <Action label="Move card up" onClick={()=>nudge(card,0,-20)}><ArrowUp size={16} aria-hidden/></Action>
            <Action label="Move card down" onClick={()=>nudge(card,0,20)}><ArrowDown size={16} aria-hidden/></Action>
            <Action label="Move card right" onClick={()=>nudge(card,20,0)}><ArrowRight size={16} aria-hidden/></Action>
          </fieldset>
          <div className={styles.edges}>
            <Action label="Draw connection from this card" onClick={()=>setConnect(connect===card.id?undefined:card.id)} pressed={connect===card.id} disabled={data.cards.length<2}><Link2 size={16} aria-hidden/><span>Draw connection</span></Action>
            {data.cards.length>1&&<div className={styles.connectSelect}>
              <label>Connect to<select value={selection} onChange={event=>setSelection(event.target.value)}><option value="">Choose a card</option>
                {data.cards.filter(row=>row.id!==card.id&&!data.arrows.some(arrow=>arrow.from===card.id&&arrow.to===row.id)).map(row=><option key={row.id} value={row.id}>{cardTitle(row)}</option>)}
              </select></label>
              <Action label="Create arrow" disabled={!selection} onClick={()=>join(card.id,selection)}><ArrowRight size={16} aria-hidden/></Action>
            </div>}
            {connections.length>0&&<ul className={styles.edgeList}>{connections.map(edge=>{
              const other=byId.get(edge.from===card.id?edge.to:edge.from);
              return <li key={edge.id}>
                <span>{edge.from===card.id?"To":"From"} {other?cardTitle(other):"card"}</span>
                <label className="sr-only" htmlFor={arrowMarker+"-"+edge.id}>Connection label</label>
                <input id={arrowMarker+"-"+edge.id} key={edge.label} defaultValue={edge.label} maxLength={60} placeholder="Label this arrow" onBlur={event=>{
                  const value=event.target.value.trim();if(value!==edge.label)commit(previous=>({...previous,arrows:previous.arrows.map(row=>row.id===edge.id?{...row,label:value}:row)}));
                }} onKeyDown={event=>{if(event.key==="Enter")event.currentTarget.blur();}}/>
                <Action label={"Remove arrow "+(other?cardTitle(other):"")} onClick={()=>commit(previous=>({...previous,arrows:previous.arrows.filter(row=>row.id!==edge.id)}))}><X size={15} aria-hidden/></Action>
                <div className={styles.edgeOptions}>
                  <label>Style<select value={edge.line??"solid"} onChange={e=>commit(previous=>({...previous,arrows:previous.arrows.map(a=>a.id===edge.id?{...a,line:e.target.value==="dashed"?"dashed":"solid"}:a)}))}><option value="solid">Solid</option><option value="dashed">Dashed</option></select></label>
                  <label>Direction<select value={edge.direction??"forward"} onChange={e=>{const direction=e.target.value as "forward"|"both"|"none";commit(previous=>({...previous,arrows:previous.arrows.map(a=>a.id===edge.id?{...a,direction}:a)}));}}><option value="forward">One-way</option><option value="both">Two-way</option><option value="none">Line only</option></select></label>
                  <label>Colour<select value={edge.color??"paper"} onChange={e=>{const color=e.target.value as CanvasColor;commit(previous=>({...previous,arrows:previous.arrows.map(a=>a.id===edge.id?{...a,color}:a)}));}}>{CANVAS_COLORS.map(c=><option key={c} value={c}>{c}</option>)}</select></label>
                </div>
              </li>;
            })}</ul>}
          </div>
          <Action label="Duplicate selected card" onClick={()=>duplicateCard(card)} disabled={limit}><Copy size={16} aria-hidden/> Duplicate card</Action>
          {!card.noteId&&onCreateNote&&<Action label="Create a notebook page from this idea" onClick={()=>{const id=onCreateNote(cardTitle(card),card.body);if(id){commit(previous=>({...previous,cards:previous.cards.map(c=>c.id===card.id?{...c,noteId:id}:c)}));setMessage("Created and linked a notebook page. Your card remains here.");}else setMessage("Couldn’t save a new page. Your idea was not changed.");}}><FileText size={16} aria-hidden/> Turn idea into page</Action>}
          <Action label="Remove selected card" onClick={()=>{commit(previous=>removeCanvasCard(previous,card.id));setSelected(undefined);setConnect(undefined);setMessage("Card removed. You can undo this.");}}><Trash2 size={16} aria-hidden/> Remove card</Action>
        </> : <><h4>Card details</h4><p>Select a card to edit its text, change its colour or make a connection.</p></>}
      </aside>
    </div>
    {!!data.groups?.length&&<div className={styles.groupsPanel}>
      <label>Manage groups<select value={activeGroup??""} onChange={e=>setActiveGroup(e.target.value||undefined)}><option value="">Choose a group</option>{data.groups.map(g=><option value={g.id} key={g.id}>{g.title} ({data.cards.filter(c=>c.groupId===g.id).length})</option>)}</select></label>
      {group&&<><label>Group title<input key={group.id+":"+group.title} maxLength={80} defaultValue={group.title} onBlur={e=>{const title=e.target.value.trim();if(title&&title!==group.title)commit(previous=>({...previous,groups:previous.groups?.map(g=>g.id===group.id?{...g,title}:g)}));}} onKeyDown={e=>{if(e.key==="Enter")e.currentTarget.blur();}}/></label>
      <label>Group colour<select value={group.color} onChange={e=>{const color=e.target.value as CanvasColor;commit(previous=>({...previous,groups:previous.groups?.map(g=>g.id===group.id?{...g,color}:g)}));}}>{CANVAS_COLORS.map(c=><option key={c} value={c}>{c}</option>)}</select></label>
      <fieldset className={styles.nudge}><legend>Move entire group</legend>
        <Action label="Move group left" onClick={()=>commit(previous=>moveCanvasGroup(previous,group.id,-40,0))}><ArrowLeft size={16} aria-hidden/></Action>
        <Action label="Move group up" onClick={()=>commit(previous=>moveCanvasGroup(previous,group.id,0,-40))}><ArrowUp size={16} aria-hidden/></Action>
        <Action label="Move group down" onClick={()=>commit(previous=>moveCanvasGroup(previous,group.id,0,40))}><ArrowDown size={16} aria-hidden/></Action>
        <Action label="Move group right" onClick={()=>commit(previous=>moveCanvasGroup(previous,group.id,40,0))}><ArrowRight size={16} aria-hidden/></Action>
      </fieldset>
      <Action label="Remove group and keep cards" onClick={()=>{commit(previous=>removeCanvasGroup(previous,group.id));setActiveGroup(undefined);setMessage("Group removed; all cards and connections are unchanged.");}}><Trash2 size={15} aria-hidden/> Ungroup cards</Action></>}
    </div>}
    <footer className={styles.footer}>
      <p role="status" aria-live="polite">{message||"This board stays in your browser. Export a backup to keep a portable copy."}</p>
      {pending&&<div className={styles.importConfirm} role="group" aria-label="Confirm canvas import">
        <p>Replace this canvas with {pending.cards.length} {pending.cards.length===1?"card":"cards"} and {pending.arrows.length} {pending.arrows.length===1?"arrow":"arrows"}? Your notebook pages will not change.</p>
        <Action label="Restore canvas backup" onClick={restore}><Check size={16} aria-hidden/> Restore</Action>
        <Action label="Cancel canvas import" onClick={()=>setPending(undefined)}><X size={16} aria-hidden/> Cancel</Action>
      </div>}
      <div className={styles.actions}>
        <Action label="Download canvas PNG" onClick={()=>void downloadPng()} disabled={!data.cards.length||exporting}><Download size={16} aria-hidden/> {exporting?"Preparing PNG…":"Download PNG"}</Action>
        <Action label="Export canvas as JSON" onClick={download}><Download size={16} aria-hidden/> Export board</Action>
        <Action label="Import canvas JSON" onClick={()=>file.current?.click()}><Upload size={16} aria-hidden/> Import board</Action>
        <input ref={file} type="file" accept=".json,application/json" className="sr-only" tabIndex={-1} aria-label="Choose canvas backup"
          onChange={event=>{void upload(event.currentTarget.files?.[0]);event.currentTarget.value="";}}/>
      </div>
      {data.cards.length>0&&<p>PNG includes the whole board, even cards outside this view. Long card text may be shortened in the image; the JSON backup keeps it all.</p>}
    </footer>
  </section>;
}

function CardForm({data,noteTitle,onChange,onOpenNote}:{data:CanvasCard;noteTitle?:string;onChange:(patch:Partial<CanvasCard>,undo?:boolean)=>void;onOpenNote?:()=>void}){
  // Group keystrokes from one input focus into one undoable edit, but save
  // every change so closing a tab while typing doesn't lose the latest text.
  const phase=useRef<"title"|"body"|undefined>(undefined);
  function write(field:"title"|"body",value:string) {
    const first=phase.current!==field;
    phase.current=field;
    onChange({[field]:value},first);
  }
  return <div className={styles.form}>
    <label>Title<input value={data.title} maxLength={100} placeholder={noteTitle||"Idea title"} onBlur={()=>{phase.current=undefined;}}
      onChange={event=>write("title",event.target.value)} onKeyDown={event=>{if(event.key==="Enter")event.currentTarget.blur();}}/></label>
    <label>{data.noteId?"Notes on this link":"Idea"}<textarea value={data.body} maxLength={1200} rows={4} placeholder="Type a thought or a question…" onBlur={()=>{phase.current=undefined;}}
      onChange={event=>write("body",event.target.value)}/></label>
    <fieldset className={styles.colors}><legend>Card colour</legend>{CANVAS_COLORS.map(color=><button type="button" className={styles.swatch} key={color} data-color={color} aria-label={color+" card colour"} aria-pressed={data.color===color} onClick={()=>onChange({color:color as CanvasColor})}>{data.color===color&&<Check size={16} aria-hidden/>}</button>)}</fieldset>
    {onOpenNote&&<Action label="Open linked note" onClick={onOpenNote}><MoveUpRight size={16} aria-hidden/> Open linked note</Action>}
    {data.noteId&&!onOpenNote&&<p>This note isn’t in this notebook. The canvas card will still be saved.</p>}
  </div>;
}
