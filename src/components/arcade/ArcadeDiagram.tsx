"use client";
import {useEffect,useRef,useState} from "react";
import { Image as ImageIcon, MapPin, Trash2 } from "lucide-react";
import {arcadeDiagramFileLimit,diagramDimensionsAllowed,diagramFileType,diagramPosition,findArcadeMarker,placeArcadeMarker,removeArcadeMarker,type ArcadeDiagramMarker,type ArcadeDiagramMarkers} from "@/lib/recallArcadeDiagram";
import type {ArcadeCard} from "@/lib/recallArcade";
import styles from "./RecallArcade.module.css";

type Diagram={url:string;name:string;width:number;height:number};
export function useArcadeDiagram(){
  const [diagram,setDiagram]=useState<Diagram>(),[markers,setMarkers]=useState<ArcadeDiagramMarkers>({}),[notice,setNotice]=useState(""),[loading,setLoading]=useState(false);
  const temporary=useRef<string|undefined>(undefined);const version=useRef(0);
  useEffect(()=>()=>{version.current++;if(temporary.current)URL.revokeObjectURL(temporary.current);},[]);
  function clear(){version.current++;if(temporary.current)URL.revokeObjectURL(temporary.current);temporary.current=undefined;setDiagram(undefined);setMarkers({});setLoading(false);setNotice("Diagram removed.");}
  async function load(file:File){
    const opening=++version.current;
    setNotice("");setLoading(true);
    let url:string|undefined;
    try{
      if(file.size>arcadeDiagramFileLimit||!diagramFileType(new Uint8Array(await file.slice(0,12).arrayBuffer()),file.type,file.size))throw new Error("Choose a valid PNG, JPEG or WebP image of up to 10 MB.");
      if(opening!==version.current)return;
      url=URL.createObjectURL(file);
      const img=new window.Image(); img.src=url;
      await img.decode();
      if(!diagramDimensionsAllowed(img.naturalWidth,img.naturalHeight))throw new Error("Choose an image up to 8192 px per side and 25 megapixels.");
      if(opening!==version.current){URL.revokeObjectURL(url);return;}
      if(temporary.current)URL.revokeObjectURL(temporary.current);
      temporary.current=url;setDiagram({url,name:file.name.slice(0,150),width:img.naturalWidth,height:img.naturalHeight});setMarkers({});setNotice("Diagram opened locally. Select a card and place its marker.");
    }catch(error){if(url)URL.revokeObjectURL(url);if(opening===version.current)setNotice(error instanceof Error?error.message:"This diagram couldn't be opened.");}
    finally{if(opening===version.current)setLoading(false);}
  }
  return {diagram,markers,setMarkers,notice,loading,load,clear};
}
function DiagramLayer({diagram,markers,highlight,place}:{diagram:Diagram;markers:readonly ArcadeDiagramMarker[];highlight?:string;place?:(x:number,y:number)=>void}){
  const image=<>
    {/* Browser-local image only; a Next Image optimizer would be inappropriate. */}
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={diagram.url} alt={place?"Your selected diagram, ready for marking":"Your selected diagram with the current quiz marker"} className={styles.diagramImage}/>
    {markers.map(marker=><span key={marker.key} className={styles.marker} data-active={highlight===marker.key} style={{left:`${marker.x}%`,top:`${marker.y}%`}} aria-hidden="true">{marker.number}</span>)}
  </>;
  return place?<button type="button" className={styles.diagramCanvas} aria-label="Click or tap your diagram to place a marker; keyboard users can use the position fields below" onClick={event=>{if(event.detail===0)return;const bounds=event.currentTarget.getBoundingClientRect();if(bounds.width&&bounds.height)place((event.clientX-bounds.left)/bounds.width*100,(event.clientY-bounds.top)/bounds.height*100);}}>{image}</button>:<div className={styles.diagramCanvas}>{image}</div>;
}
export function ArcadeDiagramEditor({store,cards,enabled,onEnabled}:{store:ReturnType<typeof useArcadeDiagram>;cards:readonly ArcadeCard[];enabled:boolean;onEnabled:(value:boolean)=>void}){
  const [key,setKey]=useState(""),[x,setX]=useState("50"),[y,setY]=useState("50");
  const source=cards.find(item=>item.key===key)??cards[0];
  const valid=cards.flatMap(item=>{const marker=findArcadeMarker(store.markers,item);return marker?[marker]:[];});
  const current=source?findArcadeMarker(store.markers,source):undefined;
  function select(value:string){const marker=cards.find(item=>item.key===value);const point=marker?findArcadeMarker(store.markers,marker):undefined;setKey(value);setX(String(point?.x??50));setY(String(point?.y??50));}
  function place(px:number,py:number){if(!source)return;const point=diagramPosition(px,py);setX(String(point.x));setY(String(point.y));store.setMarkers(previous=>placeArcadeMarker(previous,source,point.x,point.y));}
  return <section className="hub-card p-4 sm:p-6" aria-label="Optional diagram labels"><h3 className="text-lg font-bold flex items-center gap-2"><ImageIcon size={18} aria-hidden="true"/> Use your own diagram</h3><p className="mt-1 text-sm text-secondary">Optional: choose a diagram you have permission to use and link each numbered point to your own original label card. Nothing is uploaded or stored after leaving the Arcade.</p>
    <label className="mt-3 grid gap-1 text-sm font-semibold">PNG, JPEG or WebP (up to 10 MB)<input type="file" accept="image/png,image/jpeg,image/webp" disabled={store.loading} className={styles.select} onChange={event=>{const file=event.target.files?.[0];if(file){void store.load(file);event.currentTarget.value="";}}}/></label>
    {store.loading&&<p className="mt-2 text-sm text-secondary" role="status">Opening locally…</p>}{store.notice&&<p role="status" className="mt-2 text-sm text-secondary">{store.notice}</p>}
    {store.diagram&&<div className="mt-4 grid gap-3"><div className="flex flex-wrap items-center justify-between gap-2"><span className="break-all text-sm text-secondary">{store.diagram.name} · {valid.length} of {cards.length} label cards marked</span><button className="hub-soft min-h-11 flex gap-2 items-center" type="button" onClick={store.clear}><Trash2 size={16} aria-hidden="true"/>Remove image</button></div>
      {source?<><label className="grid gap-1 text-sm font-semibold">Label card to position<select className={styles.select} value={source.key} onChange={e=>select(e.target.value)}>{cards.map(item=><option key={item.key} value={item.key}>{item.card.prompt} — {item.card.answer}{findArcadeMarker(store.markers,item)?` (marker ${findArcadeMarker(store.markers,item)?.number})`:""}</option>)}</select></label>
        <DiagramLayer diagram={store.diagram} markers={valid} highlight={source.key} place={place}/><p className="text-sm text-secondary">Tap the exact point on your image, or position it using percentages from the top-left.</p>
        <div className={styles.diagramControls}><label>Horizontal %<input type="number" min="0" max="100" step="0.1" className={styles.select} value={x} onChange={e=>setX(e.target.value)}/></label><label>Vertical %<input type="number" min="0" max="100" step="0.1" className={styles.select} value={y} onChange={e=>setY(e.target.value)}/></label><button className="hub-primary min-h-11" type="button" disabled={!x.trim()||!y.trim()||!Number.isFinite(Number(x))||!Number.isFinite(Number(y))} onClick={()=>place(Number(x),Number(y))}><MapPin size={16} aria-hidden="true"/>{current?"Move marker":"Place marker"}</button>{current&&<button type="button" className="hub-soft min-h-11" onClick={()=>store.setMarkers(previous=>removeArcadeMarker(previous,source.key))}>Remove marker {current.number}</button>}</div>
        <label className={styles.check}><input type="checkbox" checked={enabled} onChange={e=>onEnabled(e.target.checked)}/> Use marked cards in this diagram round</label><p className="text-xs text-secondary">When enabled, a round uses your marked label cards only. If no markers are ready, text-clue practice stays available.</p>
      </>:<><DiagramLayer diagram={store.diagram} markers={[]}/><p className="text-sm text-secondary">Make an original card with “Label: [your clue]” as the question and the label as its answer first.</p></>}
    </div>}
  </section>;
}
export function ArcadeDiagramQuestion({diagram,marker}:{diagram:Diagram;marker:ArcadeDiagramMarker}){return <div className="grid gap-2"><DiagramLayer diagram={diagram} markers={[marker]} highlight={marker.key}/><p className="text-sm text-secondary">Identify marker {marker.number} ({Math.round(marker.x)}% across; {Math.round(marker.y)}% down). Use your original clue if needed.</p></div>;}
