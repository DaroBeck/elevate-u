"use client";

import { ArrowUpRight, Download, Filter, Pin, Plus, Upload } from "lucide-react";
import { useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type ChangeEvent, type FormEvent } from "react";
import type { NotebookState } from "@/lib/notebook";
import {
  collectionFileLimit, collectionLimit, emptyCollectionFilter, filterNotebookCollection, mergeNotebookCollections,
  notebookCollectionKey, notebookCollectionPresets, notebookCollectionRows, parseCollectionTags, readNotebookCollections,
  serializeNotebookCollections, updateNotebookCollections, type NotebookCollection, type NotebookCollectionFilter,
  type NotebookCollectionSubject,
} from "@/lib/notebookCollections";
import styles from "./NotebookCollections.module.css";

const collectionEvent = "elevateu:notebook-collections-change";
const unavailable = Symbol("unavailable storage");
const emptySaved: NotebookCollection[] = [];
const noteCount = (count: number) => `${count} ${count === 1 ? "page" : "pages"}`;

type Props = { state: NotebookState; scope?: string; subjects?: readonly NotebookCollectionSubject[]; onOpenNote: (id: string) => void };
type Filters = Omit<NotebookCollectionFilter,"tagAll"> & { tagsText:string };
const toDraft = ({tagAll,...rest}: NotebookCollectionFilter): Filters => ({...rest,tagsText:tagAll.join(", ")});
const fromDraft = ({tagsText,...rest}: Filters): NotebookCollectionFilter => ({...rest,tagAll:parseCollectionTags(tagsText)});

export function NotebookCollections(props: Props) {
  return <CollectionsWorkspace key={props.scope === undefined ? "guest" : "account:" + props.scope} {...props} />;
}

function CollectionsWorkspace({state,scope,subjects,onOpenNote}:Props) {
  const headingId = useId();
  const collectionTitle = useRef<HTMLInputElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const key = notebookCollectionKey(scope);
  const [selection,setSelection] = useState("preset-all");
  const [draft,setDraft] = useState<Filters>(()=>toDraft(emptyCollectionFilter()));
  const [title,setTitle] = useState("");
  const [pin,setPin] = useState(false);
  const [editing,setEditing] = useState<"new" | "edit" | null>(null);
  const [pendingDelete,setPendingDelete] = useState(false);
  const [error,setError] = useState("");
  const [message,setMessage] = useState("");
  const [now,setNow] = useState(0);
  const [visible,setVisible] = useState(14);

  const watch = useCallback((callback:()=>void)=>{
    const otherTab = (event:StorageEvent)=>{if(event.key === key || event.key === null) callback();};
    window.addEventListener("storage",otherTab);
    window.addEventListener(collectionEvent,callback);
    return ()=>{window.removeEventListener("storage",otherTab);window.removeEventListener(collectionEvent,callback);};
  },[key]);
  const snapshot = useCallback(()=>{
    try {return window.localStorage.getItem(key);}
    catch {return unavailable;}
  },[key]);
  const raw = useSyncExternalStore(watch,snapshot,()=>null);
  const parsed = useMemo(()=>typeof raw === "string" ? readNotebookCollections(raw) : emptySaved,[raw]);
  const storageFailed = raw === unavailable || parsed === null;
  const saved = parsed ?? emptySaved;
  const current = useMemo(()=>[...notebookCollectionPresets,...saved].find(view=>view.id === selection),[saved,selection]);
  const own = current && !notebookCollectionPresets.some(view=>view.id === current.id) ? current : undefined;
  const rows = useMemo(()=>notebookCollectionRows(state),[state]);
  const activeFilter = useMemo(()=>fromDraft(draft),[draft]);
  const results = useMemo(()=>filterNotebookCollection(rows,activeFilter,now),[rows,activeFilter,now]);
  const knownSubjects = useMemo(()=>{
    const context = new Map((subjects ?? []).map(subject=>[subject.path,subject.name]));
    for (const row of rows) if (row.subjectPath && !context.has(row.subjectPath)) {
      const [level,subject,board] = row.subjectPath.split("/").slice(1);
      context.set(row.subjectPath,`${level.toUpperCase()} · ${subject.replaceAll("-"," ")} · ${board.toUpperCase()}`);
    }
    return [...context].sort((a,b)=>a[1].localeCompare(b[1]));
  },[rows,subjects]);
  const counts = useMemo(()=>new Map([...notebookCollectionPresets,...saved].map(item=>[item.id,filterNotebookCollection(rows,item.filter,now).length])),[rows,saved,now]);
  const filterIsEdited = !!current && JSON.stringify(activeFilter) !== JSON.stringify(fromDraft(toDraft(current.filter)));
  const storageMessage = storageFailed ? "Saved collections couldn’t be read. They haven’t been replaced." : "";
  useEffect(()=>{
    const first = window.setTimeout(()=>setNow(Date.now()),0);
    const timer = window.setInterval(()=>setNow(Date.now()),30_000);
    return ()=>{window.clearTimeout(first);window.clearInterval(timer);};
  },[]);
  useEffect(()=>{if(editing) collectionTitle.current?.focus();},[editing]);

  function clearFeedback(){setError("");setMessage("");}
  function apply(view:NotebookCollection) {
    setSelection(view.id);setDraft(toDraft(view.filter));setEditing(null);setPendingDelete(false);setVisible(14);clearFeedback();
  }
  function change<K extends keyof Filters>(key:K,value:Filters[K]) {
    setDraft(previous=>({...previous,[key]:value}));setVisible(14);clearFeedback();
  }
  function startEditing(mode:"new"|"edit"){
    setTitle(mode==="edit" ? own?.title ?? "" : "");
    setPin(mode==="edit" ? own?.pinned ?? false : false);
    setEditing(mode);setPendingDelete(false);clearFeedback();
  }
  function commit(event:FormEvent) {
    event.preventDefault();
    const name = title.trim().replace(/\s+/g," ");
    if(!editing || !name){setError("Give this collection a name.");return;}
    if (editing==="edit"&&!own) {setError("This collection was removed. Save a new collection instead.");return;}
    const id = editing==="edit"&&own ? own.id : globalThis.crypto.randomUUID();
    const update = {id,title:name,filter:activeFilter,pinned:pin} satisfies NotebookCollection;
    const result = updateNotebookCollections(scope,list=>{
      const replacing = list.some(item=>item.id===id);
      if (editing==="edit"&&!replacing) return "That collection was removed in another tab. Save a new collection instead.";
      if (!replacing&&list.length>=collectionLimit) return "You’ve reached 32 saved collections. Delete one before adding another.";
      if (list.some(item=>item.id!==id&&item.title.toLowerCase()===name.toLowerCase())) return "You already have a collection with that name.";
      return replacing ? list.map(item=>item.id===id?update:item) : [...list,update];
    });
    if(!result.ok){setError(result.error);return;}
    window.dispatchEvent(new Event(collectionEvent));
    apply(update);setMessage(editing==="new" ? "Collection saved." : "Collection updated.");
  }
  function remove() {
    if(!own)return;
    const result=updateNotebookCollections(scope,list=>list.filter(item=>item.id!==own.id));
    if(!result.ok){setError(result.error);return;}
    window.dispatchEvent(new Event(collectionEvent));
    apply(notebookCollectionPresets[0]);setMessage("Collection deleted. Your pages weren’t changed.");
  }
  function exportViews() {
    clearFeedback();
    const json = serializeNotebookCollections(saved);
    if(!json||!saved.length)return;
    const url=URL.createObjectURL(new Blob([json],{type:"application/json"}));
    const link=document.createElement("a");
    link.href=url;link.download="elevateu-notebook-collections.json";link.click();
    window.setTimeout(()=>URL.revokeObjectURL(url),2500);
    setMessage("Exported collection names and filters. No notes were included.");
  }
  async function importViews(event:ChangeEvent<HTMLInputElement>){
    const file=event.currentTarget.files?.[0];
    event.currentTarget.value="";
    if(!file)return;
    clearFeedback();
    if(file.size>collectionFileLimit){setError("That file is too large to be a collection backup.");return;}
    try{
      const incoming=readNotebookCollections(await file.text());
      if(!incoming){setError("Pick a valid ElevateU collections JSON file. No changes were made.");return;}
      let added=0, skipped=0;
      const result=updateNotebookCollections(scope,list=>{
        const next=mergeNotebookCollections(list,incoming);added=next.added;skipped=next.skipped;return next.collections;
      });
      if(!result.ok){setError(result.error);return;}
      window.dispatchEvent(new Event(collectionEvent));
      setMessage(`Added ${added} ${added===1?"collection":"collections"}.${skipped? ` Skipped ${skipped} already saved or above the limit.`:""}`);
    }catch{setError("That file couldn’t be read. No changes were made.");}
  }
  const shortcuts = [...notebookCollectionPresets,...saved.filter(view=>view.pinned)].filter(view=>view.pinned);
  return (
    <section className={styles.collections} aria-labelledby={headingId}>
      <div className={styles.header}>
        <div><h3 id={headingId}><Filter size={18} aria-hidden="true"/> Smart collections</h3><p>Save a set of filters. The matching pages update as your notebook changes.</p></div>
        <button type="button" className={styles.button} disabled={storageFailed} onClick={()=>startEditing("new")}><Plus size={16} aria-hidden="true"/> Save as collection</button>
      </div>
      <div className={styles.shortcuts} role="group" aria-label="Collection shortcuts">
        {shortcuts.map(view=><button type="button" className={styles.button} aria-pressed={selection===view.id} key={view.id} onClick={()=>apply(view)}>{view.title}<span>{counts.get(view.id)??0}</span></button>)}
      </div>
      <label className={styles.select}>Choose collection<select value={current?.id??""} onChange={event=>{
        const item=[...notebookCollectionPresets,...saved].find(view=>view.id===event.target.value);
        if(item)apply(item);
      }}>
        {!current&&<option value="">Unsaved filters</option>}
        <optgroup label="Presets">{notebookCollectionPresets.map(item=><option value={item.id} key={item.id}>{item.title} ({counts.get(item.id)??0})</option>)}</optgroup>
        {!!saved.length&&<optgroup label="Your collections">{saved.map(item=><option value={item.id} key={item.id}>{item.title} ({counts.get(item.id)??0})</option>)}</optgroup>}
      </select></label>
      <div className={styles.filters} role="group" aria-label="Collection filters">
        <label>Exact phrase<input value={draft.phrase} placeholder="e.g. conservation of momentum" maxLength={180} onChange={event=>change("phrase",event.target.value)}/></label>
        <label>Tags (all must match)<input value={draft.tagsText} placeholder="e.g. exam, revisit" maxLength={650} onChange={event=>change("tagsText",event.target.value)}/></label>
        <label>Notebook<select value={draft.notebookId} onChange={event=>change("notebookId",event.target.value)}>
          <option value="">Any notebook</option>
          {draft.notebookId&&!state.notebooks.some(book=>book.id===draft.notebookId)&&<option value={draft.notebookId}>Notebook unavailable</option>}
          {state.notebooks.map(book=><option value={book.id} key={book.id}>{book.title}</option>)}
        </select></label>
        <label>Linked subject<select value={draft.subjectPath} onChange={event=>change("subjectPath",event.target.value)}>
          <option value="">Any subject</option>
          {draft.subjectPath&&!knownSubjects.some(([path])=>path===draft.subjectPath)&&<option value={draft.subjectPath}>Subject unavailable</option>}
          {knownSubjects.map(([path,label])=><option value={path} key={path}>{label}</option>)}
        </select></label>
        <label>Last edited<select value={draft.recentDays} onChange={event=>change("recentDays",Number(event.target.value) as Filters["recentDays"])}>
          <option value="0">Any time</option><option value="7">Past 7 days</option><option value="30">Past 30 days</option><option value="90">Past 90 days</option>
        </select></label>
      </div>
      <div className={styles.toggles} role="group" aria-label="Only include pages with">
        <label><input type="checkbox" checked={draft.starred} onChange={event=>change("starred",event.target.checked)}/> Starred pages</label>
        <label><input type="checkbox" checked={draft.resources} onChange={event=>change("resources",event.target.checked)}/> Linked resource</label>
        <label><input type="checkbox" checked={draft.due} onChange={event=>change("due",event.target.checked)}/> Review card due</label>
      </div>
      <div className={styles.actions}>
        <button type="button" className={styles.button} onClick={()=>apply(notebookCollectionPresets[0])}>Clear filters</button>
        {own&&<>
          <button type="button" className={styles.button} disabled={storageFailed} onClick={()=>startEditing("edit")}>Edit saved collection</button>
          <button type="button" className={styles.button} disabled={storageFailed} onClick={()=>{setPendingDelete(true);setEditing(null);clearFeedback();}}>Delete collection</button>
        </>}
        {filterIsEdited&&<span className={styles.meta}>Filters changed. The saved collection is unchanged.</span>}
      </div>
      {editing&&<form className={styles.edit} onSubmit={commit}>
        <label>Collection name<input ref={collectionTitle} value={title} maxLength={80} required placeholder="e.g. Biology papers to revisit" onChange={event=>setTitle(event.target.value)} /></label>
        <label className={styles.pinLabel}><input type="checkbox" checked={pin} onChange={event=>setPin(event.target.checked)}/> <Pin size={15} aria-hidden="true"/> Pin as shortcut</label>
        <div className={styles.actions}><button type="submit" className={styles.button}>{editing==="new"?"Create collection":"Save changes"}</button>
          <button type="button" className={styles.button} onClick={()=>{setEditing(null);clearFeedback();}}>Cancel</button></div>
      </form>}
      {pendingDelete&&own&&<div className={styles.edit} role="group" aria-label="Confirm collection deletion">
        <p>Delete “{own.title}”? This removes the collection, not its pages.</p>
        <div className={styles.actions}><button type="button" className={styles.button} onClick={remove}>Delete saved filters</button>
          <button type="button" className={styles.button} onClick={()=>setPendingDelete(false)}>Keep collection</button></div>
      </div>}
      {(storageMessage||error)&&<p className={styles.meta} role="alert">{error||storageMessage}</p>}
      {message&&<p className={styles.meta} role="status">{message}</p>}
      <div className={styles.results}>
        <h4 aria-live="polite">{noteCount(results.length)} matched</h4>
        {!results.length?<p>{rows.length ? "No pages match. Try clearing a filter or looking in another notebook." : "There aren’t any pages yet. When you make a page, it can appear here."}</p>:
          <ul aria-label="Matching notebook pages">{results.slice(0,visible).map(({note,location,firstDue})=><li key={note.id}>
            <button type="button" onClick={()=>onOpenNote(note.id)}>
              <span><strong>{note.title}</strong>{location&&<small>{location}</small>}</span>
              <span className={styles.tags}>{firstDue!==undefined&&firstDue<=now&&<small>Review due</small>}<ArrowUpRight size={15} aria-hidden="true"/></span>
            </button>
          </li>)}</ul>}
        {results.length>visible&&<button type="button" className={styles.button} onClick={()=>setVisible(value=>value+14)}>Show more pages</button>}
      </div>
      <details className={styles.portability}>
        <summary>Transfer collection filters</summary>
        <p className={styles.meta}>JSON includes your collection names and filter text, not the notes themselves. Import adds collections without replacing existing names. Notebook and subject filters match their original IDs.</p>
        <div className={styles.actions}>
          <button type="button" className={styles.button} disabled={!saved.length} onClick={exportViews}><Download size={15} aria-hidden="true"/> Export collections</button>
          <button type="button" className={styles.button} disabled={storageFailed} onClick={()=>picker.current?.click()}><Upload size={15} aria-hidden="true"/> Import collections</button>
          <input type="file" ref={picker} accept=".json,application/json" hidden onChange={importViews} />
        </div>
      </details>
    </section>
  );
}
