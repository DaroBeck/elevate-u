"use client";

import { BookOpenCheck, ChevronLeft, ChevronRight, Copy, Volume2, VolumeX } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { JSONContent } from "@tiptap/core";
import { notebookContentText } from "@/lib/notebook";
import { MathText } from "@/components/shared/MathText";
import styles from "./NotebookReader.module.css";

type Mode="paper"|"dark"|"neutral";
type ReadingPrefs={font:"sans"|"serif";size:"normal"|"large"|"largest";spacing:boolean;mode:Mode;lineFocus:boolean};
const fallback:ReadingPrefs={font:"sans",size:"normal",spacing:false,mode:"neutral",lineFocus:false};
const key=(scope:string)=>"elevateu:notebook-reader:v1:"+encodeURIComponent(scope);
function load(scope:string):ReadingPrefs{
  try{
    const v=JSON.parse(localStorage.getItem(key(scope))??"null");
    if(!v)return fallback;
    return {font:v.font==="serif"?"serif":"sans",size:v.size==="largest"||v.size==="large"?v.size:"normal",
      spacing:v.spacing===true,mode:v.mode==="paper"||v.mode==="dark"?v.mode:"neutral",lineFocus:v.lineFocus===true};
  }catch{return fallback;}
}
function cleanBlocks(content:JSONContent){
  return (content.content??[]).map(block=>({kind:block.type??"paragraph", text:notebookContentText(block).trim(), formula:typeof block.attrs?.formula==="string"?block.attrs.formula:undefined})).filter(b=>b.text||b.formula);
}

export function NotebookReader({scope,title,content}:{scope:string;title:string;content:JSONContent}){
  const id=useId();
  const [settings,setSettings]=useState<ReadingPrefs>(()=>typeof window==="undefined"?fallback:load(scope));
  const [position,setPosition]=useState(0);
  const [localVoice,setLocalVoice]=useState<SpeechSynthesisVoice>();
  const [reading,setReading]=useState(false);
  const [note,setNote]=useState("");
  const pending=useRef({epoch:0});
  const started=useRef(false);
  const blocks=useMemo(()=>cleanBlocks(content),[content]);
  const index=Math.min(position,Math.max(0,blocks.length-1));
  const whole=blocks.map(b=>b.text||b.formula||"").join("\n\n");
  useEffect(()=>{
    if(!("speechSynthesis" in window))return;
    const service=window.speechSynthesis, session=pending.current;
    const choose=()=>{const available=service.getVoices().filter(v=>v.localService&&v.lang.toLowerCase().startsWith("en"));setLocalVoice(available.find(v=>v.lang==="en-GB")??available[0]);};
    const frame=requestAnimationFrame(choose);
    service.addEventListener("voiceschanged",choose);
    return ()=>{cancelAnimationFrame(frame);session.epoch++;service.removeEventListener("voiceschanged",choose);if(started.current)service.cancel();};
  },[]);
  function change(patch:Partial<ReadingPrefs>){
    const next={...settings,...patch};
    setSettings(next);
    try{localStorage.setItem(key(scope),JSON.stringify(next));}catch{setNote("These reading settings apply for this visit only.");}
  }
  function move(offset:number){
    const next=Math.max(0,Math.min(index+offset,blocks.length-1));
    setPosition(next);
    document.getElementById(id+"-"+next)?.scrollIntoView({block:"nearest"});
  }
  function stop(){
    pending.current.epoch++;setReading(false);
    if(started.current)window.speechSynthesis?.cancel();
    started.current=false;
  }
  function speak(){
    if(!localVoice||!whole)return;
    const raw=settings.lineFocus?blocks[index]?.text:whole;
    const chunks=(raw??"").slice(0,28_000).match(/[\s\S]{1,800}(?:\s|$)|[\s\S]{1,800}/g)??[];
    if(!chunks.length)return;
    if(started.current)stop();
    const marker=++pending.current.epoch;
    started.current=true;setReading(true);setNote("");
    const next=(n:number)=>{
      if(marker!==pending.current.epoch)return;
      if(!chunks[n]){setReading(false);started.current=false;return;}
      const utterance=new SpeechSynthesisUtterance(chunks[n]);
      utterance.voice=localVoice;utterance.lang=localVoice.lang;utterance.rate=.95;
      utterance.onend=()=>next(n+1);
      utterance.onerror=()=>{if(marker===pending.current.epoch){setReading(false);started.current=false;setNote("This browser couldn’t read the page aloud.");}};
      window.speechSynthesis.speak(utterance);
    };
    next(0);
  }
  return <section className={styles.reader} aria-label="Notebook reading view">
    <header><h3><BookOpenCheck size={18} aria-hidden="true"/> Reading mode</h3><p>Read without the editing controls. These display settings don’t change the note.</p></header>
    <div className={styles.controls}>
      <label>Typeface<select aria-label="Typeface" value={settings.font} onChange={e=>change({font:e.target.value==="serif"?"serif":"sans"})}><option value="sans">Sans serif</option><option value="serif">Serif</option></select></label>
      <label>Text size<select aria-label="Text size" value={settings.size} onChange={e=>change({size:e.target.value as ReadingPrefs["size"]})}><option value="normal">Normal</option><option value="large">Large</option><option value="largest">Extra large</option></select></label>
      <label>Paper tone<select aria-label="Paper tone" value={settings.mode} onChange={e=>change({mode:e.target.value as Mode})}><option value="neutral">Match theme</option><option value="paper">Warm paper</option><option value="dark">High-contrast dark</option></select></label>
      <label className={styles.check}><input type="checkbox" checked={settings.spacing} onChange={e=>change({spacing:e.target.checked})}/> Extra spacing</label>
      <label className={styles.check}><input type="checkbox" checked={settings.lineFocus} onChange={e=>change({lineFocus:e.target.checked})}/> Focus one block</label>
    </div>
    <div className={styles.actions}>
      {settings.lineFocus&&<><button type="button" aria-label="Previous block" onClick={()=>move(-1)} disabled={index===0}><ChevronLeft size={17} aria-hidden="true"/></button><span role="status">{blocks.length?index+1:0} of {blocks.length}</span><button type="button" aria-label="Next block" onClick={()=>move(1)} disabled={index+1>=blocks.length}><ChevronRight size={17} aria-hidden="true"/></button></>}
      {!!localVoice&&<button type="button" disabled={!whole} onClick={reading?stop:speak}>{reading?<VolumeX size={17} aria-hidden="true"/>:<Volume2 size={17} aria-hidden="true"/>}{reading?"Stop reading":"Read aloud (on device)"}</button>}
      <button type="button" disabled={!whole} onClick={async()=>{try{await navigator.clipboard.writeText(whole);setNote("Copied the note text.");}catch{setNote("Clipboard access isn’t available here. You can select the text below.");}}}><Copy size={16} aria-hidden="true"/> Copy text</button>
    </div>
    {note&&<p className={styles.message} role="status">{note}</p>}
    <article className={styles.paper} data-mode={settings.mode} data-font={settings.font} data-size={settings.size} data-space={settings.spacing} data-focus={settings.lineFocus} aria-label={title+" in reading mode"}>
      <h4>{title}</h4>
      {blocks.length?blocks.map((b,i)=><div key={i} id={id+"-"+i} data-active={settings.lineFocus&&i===index} className={styles.block}>
        {b.kind==="heading"?<h5>{b.text}</h5>:b.formula?<MathText text={"\\("+b.formula+"\\)"}/>:b.kind==="codeBlock"?<pre>{b.text}</pre>:<p>{b.text}</p>}
      </div>):<p>This note is empty.</p>}
    </article>
  </section>;
}
