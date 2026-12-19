"use client";

import Link from "next/link";

import { BookOpen, BookOpenText, ChevronRight, CircleHelp, Download, FilePlus2, Files, FolderPlus, History, Link2, Maximize2, Minimize2, NotebookPen, Plus, Search, Star, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import type { JSONContent } from "@tiptap/react";
import {
  checkpointNotebookNote, createNotebook, createNotebookNote, createNotebookSection, deleteNotebookNote, duplicateNotebookNote,
  moveNotebookNote, notebookBacklinks, notebookNoteLinks, renameNotebook, renameNotebookSection,
  restoreNotebookNote, restoreNotebookNoteVersion, sanitizeNotebookContent, searchNotebookNotes, trashNotebookNote, updateNotebookNote,
} from "@/lib/notebook";
import { exportNotebookBackup, exportNotebookMarkdown, importNotebookMarkdown, mergeNotebookBackup, parseNotebookBackup } from "@/lib/notebookStorage";
import { isNotebookId, notebookHref } from "@/lib/notebookContext";
import { addStudyInboxTask } from "@/lib/studyInboxStorage";
import { useNotebookSession } from "./useNotebookSession";
import { NotebookEditor } from "./NotebookEditor";
import { NotebookInk } from "./NotebookInk";
import { NotebookOutline, NotebookTemplateChooser } from "./NotebookStudyTools";
import styles from "./MyNotebook.module.css";

type Source = {href:string;title:string};
type View = "pages"|"starred"|"trash";
type DialogMode = "notebook"|"section"|"renameNotebook"|"renameSection";
type Detail = "outline"|"links"|"details"|"history";
type Props={scope:string; initialNoteId?:string; source?:Source; subjects?:readonly {path:string;name:string;board:string;level:string}[]};
const textOnly=(node:JSONContent):string=>node.text??(node.content??[]).map(textOnly).join(" ");
const headingDate=(time:number)=>new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"short",year:"numeric"}).format(time);
const makeFile=(data:string,title:string,mime:string)=>{
  const link=document.createElement("a");
  link.href=URL.createObjectURL(new Blob([data],{type:mime}));
  link.download=title;
  document.body.append(link);link.click();link.remove();
  const url=link.href;setTimeout(()=>URL.revokeObjectURL(url),500);
};
const filename=(title:string)=>(title.toLowerCase().replace(/[^a-z0-9]+/gi,"-").replace(/^-+|-+$/g,"").slice(0,70)||"note")+".md";

export function MyNotebook({scope, initialNoteId, source, subjects=[]}:Props) {
  const {state,status,update,flush,refresh,externalVersion}=useNotebookSession(scope);
  const [selected,setSelected]=useState(initialNoteId);
  const [bookId,setBookId]=useState<string>();
  const [sectionId,setSectionId]=useState<string>();
  const [view,setView]=useState<View>("pages");
  const [query,setQuery]=useState("");
  const [tagFilter,setTagFilter]=useState("");
  const [searchAll,setSearchAll]=useState(true);
  const [showNav,setShowNav]=useState(false);
  const [showDetails,setShowDetails]=useState(false);
  const [detail,setDetail]=useState<Detail>("outline");
  const [focus,setFocus]=useState(false);
  const [canvas,setCanvas]=useState<string>();
  const [notice,setNotice]=useState("");
  const [unsavedContent,setUnsavedContent]=useState<{id:string;text:string}>();
  const [dialog,setDialog]=useState<DialogMode>();
  const [template,setTemplate]=useState(false);
  const [attach,setAttach]=useState(false);
  const [deleteConfirm,setDeleteConfirm]=useState<string>();
  const [showImport,setShowImport]=useState(false);
  const [editVersion,setEditVersion]=useState(0);
  const [showVersion,setShowVersion]=useState<string>();
  const search=useRef<HTMLInputElement>(null);
  const editorHost=useRef<HTMLDivElement>(null);
  const titleInput=useRef<HTMLInputElement>(null);
  const pickFile=useRef<HTMLInputElement>(null);
  const drawer=useRef<HTMLDialogElement>(null);
  const workspaceDialog=Boolean(dialog||template||deleteConfirm||showImport||showVersion);
  const activeById=state?.notes.find(p=>p.id===selected);
  const noteSection=state?.sections.find(s=>s.id===activeById?.sectionId);
  const activeBook=state?.notebooks.find(n=>n.id===(bookId??noteSection?.notebookId))??state?.notebooks[0];
  const sections=state?.sections.filter(x=>x.notebookId===activeBook?.id)??[];
  const section=sections.find(s=>s.id===(sectionId??noteSection?.id))??sections[0];
  const allActive=state?.notes.filter(n=>!n.archivedAt)??[];
  const listing=state ? searchNotebookNotes(state,query,{
    ...(view==="trash"?{onlyTrash:true}:view==="starred"?{favorite:true}:query.trim()||tagFilter
      ? (searchAll?{}:{notebookId:activeBook?.id})
      : {sectionId:section?.id}),
    ...(tagFilter?{tag:tagFilter}:{}),
  }):[];
  const first=!selected&&view!=="trash"&&!source?listing[0]:undefined;
  const note=activeById??first;
  const recentByDate=allActive.slice().sort((a,b)=>b.updatedAt-a.updatedAt);
  const tags=Array.from(new Set(allActive.flatMap(n=>n.tags))).sort();
  const sourceMatch=source&&recentByDate.find(n=>n.resource?.href===source.href);
  const readerMode=Boolean(note?.archivedAt);
  const sketchpad=Boolean(note&&canvas===note.id);

  useEffect(()=>{
    const openSearch=(e:KeyboardEvent)=>{
      if((e.metaKey||e.ctrlKey)&&e.shiftKey&&e.key.toLowerCase()==="f"){
        e.preventDefault();setShowNav(true);setFocus(false);
        requestAnimationFrame(()=>search.current?.focus());
      }
      if(e.key==="Escape"&&focus&&!e.defaultPrevented)setFocus(false);
    };
    const onBack=()=>{
      const id=new URLSearchParams(location.search).get("noteId");
      if(isNotebookId(id))setSelected(id);
      else setSelected(undefined);
      setBookId(undefined);setSectionId(undefined);
    };
    window.addEventListener("keydown",openSearch);
    window.addEventListener("popstate",onBack);
    return ()=>{window.removeEventListener("keydown",openSearch);window.removeEventListener("popstate",onBack);};
  },[focus]);
  useEffect(()=>{
    const el=drawer.current;if(!el)return;
    if(workspaceDialog&&!el.open)el.showModal();
    if(!workspaceDialog&&el.open)el.close();
  },[workspaceDialog]);

  function navigate(id?:string,replace=false) {
    setSelected(id);
    const current=new URL(location.href);
    if(id)current.searchParams.set("noteId",id);else current.searchParams.delete("noteId");
    const url=current.pathname+current.search;
    if(url!==location.pathname+location.search) {
      if(replace)window.history.replaceState(null,"",url);else window.history.pushState(null,"",url);
    }
  }
  function open(id:string,focusTitle=false,switchShelf=false) {
    const target=state?.notes.find(n=>n.id===id);
    if(switchShelf&&!target){setNotice("That note isn’t available in this browser.");return;}
    flush();
    if(target&&switchShelf){
      const shelf=state?.sections.find(x=>x.id===target.sectionId);
      setBookId(shelf?.notebookId);setSectionId(shelf?.id);setView(target.archivedAt?"trash":"pages");setTagFilter("");setQuery("");
    }
    navigate(id);
    setShowNav(false);
    if(focusTitle)requestAnimationFrame(()=>{titleInput.current?.focus();titleInput.current?.select();});
  }
  function switchSection(id:string) {
    setSectionId(id);setView("pages");setTagFilter("");setQuery("");navigate(undefined,true);
  }
  function newNote(title="Untitled note",body?:JSONContent,resource?:Source) {
    let noteId="";
    update(current=>{
      let working=current;
      let target=section?.id;
      if(resource){
        const prefix=resource.href.split("?")[0].split("/").slice(0,4).join("/");
        const matching=current.notes.find(n=>n.resource?.href.split("?")[0].split("/").slice(0,4).join("/")===prefix);
        if(matching)target=matching.sectionId;
        else {
          const saved=subjects.find(s=>s.path===prefix);
          const [,level,slug,board]=prefix.split("/");
          const label=saved?[saved.name,saved.board,saved.level].filter(Boolean).join(" · ")
            : [slug?.replace(/-/g," ").replace(/\b\w/g,c=>c.toUpperCase()),board?.toUpperCase(),level?.toUpperCase()].filter(Boolean).join(" · ");
          const owner=current.notebooks[0];
          if(owner&&label) {
            const already=current.sections.find(s=>s.notebookId===owner.id&&s.title===label);
            if(already)target=already.id;
            else {const linked=createNotebookSection(working,owner.id,label);if(linked.id){working=linked.state;target=linked.id;}}
          }
        }
      }
      if(!target){
        const firstBook=current.notebooks[0]??null;
        let ensuredBook=firstBook?.id;
        if(!ensuredBook){const book=createNotebook(working,"Study notes");working=book.state;ensuredBook=book.id;}
        const added=createNotebookSection(working,ensuredBook,"General");
        working=added.state;target=added.id;
      }
      const result=createNotebookNote(working,target,title,resource);
      noteId=result.id;
      const targetShelf=working.sections.find(s=>s.id===target);
      if(targetShelf){setBookId(targetShelf.notebookId);setSectionId(targetShelf.id);}
      return body?updateNotebookNote(result.state,noteId,{content:body}):result.state;
    },true);
    if(!noteId){setNotice("This notebook is at its page limit. Export a backup or make room in the trash.");return;}
    setView("pages");setTagFilter("");setQuery("");
    open(noteId,true);setTemplate(false);
  }
  function edit(patch:Parameters<typeof updateNotebookNote>[2],immediate=false) {
    if(!note||readerMode)return;
    if(patch.content&&!sanitizeNotebookContent(patch.content)){
      setUnsavedContent({id:note.id,text:textOnly(patch.content)});
      return;
    }
    if(patch.content&&unsavedContent?.id===note.id)setUnsavedContent(undefined);
    update(s=>updateNotebookNote(s,note.id,patch),immediate);
  }
  function closeDialog(){setDialog(undefined);setTemplate(false);setDeleteConfirm(undefined);setShowImport(false);setShowVersion(undefined);}
  function saveName(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    const name=String(new FormData(e.currentTarget).get("name")??"").trim();
    if(!name||!dialog)return;
    let nextBook:string|undefined, nextSection:string|undefined;
    update(s=>{
      if(dialog==="notebook"){
        const b=createNotebook(s,name);nextBook=b.id;
        const c=createNotebookSection(b.state,b.id,"General");nextSection=c.id;
        return c.state;
      }
      if(dialog==="section"&&activeBook){
        const p=createNotebookSection(s,activeBook.id,name);nextSection=p.id;return p.state;
      }
      if(dialog==="renameNotebook"&&activeBook)return renameNotebook(s,activeBook.id,name);
      if(dialog==="renameSection"&&section)return renameNotebookSection(s,section.id,name);
      return s;
    },true);
    if(nextBook)setBookId(nextBook);
    if(nextSection)switchSection(nextSection);
    closeDialog();
  }
  async function importFile(e:ChangeEvent<HTMLInputElement>){
    const files=Array.from(e.target.files??[]);e.target.value="";
    if(!files.length)return;
    if(files.length>24||files.reduce((bytes,f)=>bytes+f.size,0)>4_000_000){setNotice("Choose up to 24 files, under 4 MB total.");return;}
    try {
      const json=files.filter(file=>file.name.toLowerCase().endsWith(".json"));
      if(json.length){
        if(files.length!==1){setNotice("Import one JSON backup at a time, separately from Markdown pages.");return;}
        const result=parseNotebookBackup(await json[0].text());
        if(!result.ok){setNotice(result.error);return;}
        let count=0;let problem:string|undefined;
        const saved=update(s=>{const result2=mergeNotebookBackup(s,result.state);count=result2.imported.notes;problem=result2.error;return result2.state;},true);
        setNotice(problem??(saved?`Imported ${count} ${count===1?"page":"pages"}. Existing notebooks are unchanged.`:"The imported pages aren’t saved yet. Check storage before closing."));
      }else{
        const converted: {title:string;content:JSONContent}[]=[];
        for(const file of files){
          if(!/\.(?:md|markdown)$/i.test(file.name)){setNotice("Choose Markdown (.md) files or a JSON notebook backup.");return;}
          const result=importNotebookMarkdown(await file.text());
          if(!result.ok){setNotice(file.name+": "+result.error);return;}
          converted.push({title:result.title||file.name.replace(/\.(?:md|markdown)$/i,""),content:result.content});
        }
        if(converted.length===1){newNote(converted[0].title,converted[0].content);setNotice("Opened the imported Markdown as a new page.");}
        else if(section){
          let firstId="",allFit=true;
          const saved=update(s=>{
            let next=s;
            for(const value of converted){
              const created=createNotebookNote(next,section.id,value.title);
              if(!created.id){allFit=false;return s;}
              firstId||=created.id;
              next=updateNotebookNote(created.state,created.id,{content:value.content});
            }
            return next;
          },true);
          if(allFit&&saved){setView("pages");setTagFilter("");setQuery("");open(firstId);setNotice(`Imported ${converted.length} Markdown pages into ${section.title}.`);}
          else setNotice(allFit?"The imported pages aren’t saved yet. Check storage before closing.":"There isn’t room for all the pages. Import a smaller batch.");
        }else {setNotice("Choose a notebook section before importing multiple Markdown pages.");return;}
      }
      setShowImport(false);
    }catch{setNotice("Couldn’t read that file. Try a local Markdown page or notebook backup.");}
  }
  if(!state)return <section className="hub-card p-5"><h2 className="text-2xl font-bold">My Notebook</h2>{status.kind==="error"?<><p role="alert" className="mt-2 text-sm">{status.message}</p><button className="hub-soft mt-3 min-h-11" type="button" onClick={refresh}>Try again</button></>:<p role="status" className="mt-2 text-secondary">Opening your notebook…</p>}</section>;

  const linked=note?notebookNoteLinks(state,note.id):[];
  const backlinks=note?notebookBacklinks(state,note.id):[];
  const sourceDisabled=Boolean(note?.resource);
  const currentTitle=note?.title??"";
  return <section className={styles.workspace} aria-label="My Notebook" data-focus={focus}>
    <header className={styles.heading}>
      <div className={styles.emblem}><NotebookPen size={25} aria-hidden="true"/></div>
      <div className={styles.headingCopy}><h2>My Notebook</h2><p>Private notes, saved on this browser.</p></div>
      <div className={styles.topActions}>
        <button type="button" className={styles.command} onClick={()=>newNote()}><Plus size={16} aria-hidden="true"/> New page</button>
        <button type="button" className={styles.smallButton} onClick={()=>setTemplate(true)}><FilePlus2 size={16} aria-hidden="true"/> Templates</button>
      </div>
    </header>
    {source&&<div className={styles.sourceBanner}><BookOpenText size={18} aria-hidden="true"/><div><strong>Notes for {source.title}</strong><p>{sourceMatch?"You already have a page linked to this resource.":"Start a page with a link back to this resource."}</p></div><button type="button" className={styles.smallButton} onClick={()=>sourceMatch?open(sourceMatch.id,false,true):newNote(source.title,undefined,source)}>{sourceMatch?"Open existing note":"Create linked note"}</button></div>}
    {status.kind==="error"&&<div role="alert" className={styles.alert}>{status.message} <button className={styles.smallButton} type="button" onClick={()=>flush()}>Retry save</button><button className={styles.smallButton} type="button" onClick={()=>makeFile(exportNotebookBackup(state),"elevateu-notebook-recovery.json","application/json")}>Save a recovery copy</button><button className={styles.smallButton} type="button" onClick={()=>{setShowVersion("reload");}}>Resolve save issue</button></div>}
    {unsavedContent&&<div role="alert" className={styles.alert}>An edit was too large or included unsupported content. The previous copy is unchanged. <button className={styles.smallButton} type="button" onClick={()=>makeFile(unsavedContent.text,"elevateu-unsaved-note.txt","text/plain;charset=utf-8")}>Save unsaved text</button></div>}
    {status.kind==="recovered"&&<div role="status" className={styles.alert}>Restored the most recent readable local copy. Export a backup before making more changes.</div>}
    {notice&&<p role="status" className={styles.notice}>{notice}<button className={styles.iconButton} type="button" aria-label="Dismiss notice" onClick={()=>setNotice("")}><X size={15} aria-hidden="true"/></button></p>}
    {!focus&&<div className={styles.mobileControls}>
      <button type="button" className={styles.smallButton} onClick={()=>setShowNav(!showNav)} aria-expanded={showNav}><Files size={16} aria-hidden="true"/>{showNav?"Close notebooks":"Notebooks and search"}</button>
      {note&&<button type="button" className={styles.smallButton} onClick={()=>setShowDetails(!showDetails)} aria-expanded={showDetails}><CircleHelp size={16} aria-hidden="true"/>{showDetails?"Close page tools":"Page tools"}</button>}
    </div>}
    <div className={styles.panes}>
      {!focus&&<aside className={styles.shelf} aria-label="Notebooks and pages" data-open={showNav}>
        <form className={styles.search} onSubmit={e=>e.preventDefault()}><Search size={17} aria-hidden="true"/><input ref={search} type="search" aria-label="Search all notes" placeholder="Find a note…" value={query} onChange={e=>setQuery(e.target.value)}/></form>
        <div role="group" aria-label="Notebook views" className={styles.tabs}>{(["pages","starred","trash"] as const).map(v=><button key={v} type="button" aria-pressed={view===v} onClick={()=>{setView(v);setQuery("");setTagFilter("");navigate(undefined,true);}}>{v==="pages"?"Pages":v==="starred"?"Starred":"Trash"}</button>)}</div>
        {view==="pages"&&<div className={styles.selectShelf}>
          <div className={styles.labelRow}><label htmlFor="notebook-book">Notebook</label><button type="button" className={styles.iconButton} aria-label="New notebook" title="New notebook" onClick={()=>setDialog("notebook")}><Plus size={16} aria-hidden="true"/></button></div>
          <select id="notebook-book" value={activeBook?.id??""} onChange={e=>{setBookId(e.target.value);setSectionId(undefined);navigate(undefined,true);}}>
            {state.notebooks.map(b=><option key={b.id} value={b.id}>{b.title}</option>)}
          </select>
          <div className={styles.labelRow}><label htmlFor="notebook-section">Section</label><button type="button" className={styles.iconButton} aria-label="New section" title="New section" onClick={()=>setDialog("section")}><FolderPlus size={16} aria-hidden="true"/></button></div>
          <select id="notebook-section" value={section?.id??""} onChange={e=>switchSection(e.target.value)}>
            {!sections.length&&<option value="">No sections yet</option>}{sections.map(s=><option key={s.id} value={s.id}>{s.title}</option>)}
          </select>
          <div className={styles.rename}><button type="button" onClick={()=>setDialog("renameNotebook")}>Rename notebook</button>{section&&<button type="button" onClick={()=>setDialog("renameSection")}>Rename section</button>}</div>
        </div>}
        {query.trim()&&view==="pages"&&<label className={styles.inlineChoice}><input type="checkbox" checked={searchAll} onChange={e=>setSearchAll(e.target.checked)}/> Search all notebooks</label>}
        {tags.length>0&&view!=="trash"&&<label className={styles.tagFilter}>Tag<select value={tagFilter} onChange={e=>setTagFilter(e.target.value)}><option value="">All tags</option>{tags.map(tag=><option key={tag}>{tag}</option>)}</select></label>}
        <div className={styles.listCaption}>{query||tagFilter?`${listing.length} ${listing.length===1?"result":"results"}`:view==="trash"?"Recently deleted":view==="starred"?"Starred pages":"Pages in this section"}</div>
        <ul className={styles.pageList}>
          {listing.map(n=><li key={n.id}><button type="button" data-active={note?.id===n.id} onClick={()=>open(n.id,false,Boolean(query||tagFilter))} aria-current={note?.id===n.id?"page":undefined}>
            {n.favorite?<Star size={15} aria-hidden="true"/>:<BookOpen size={15} aria-hidden="true"/>}<span><strong>{n.title}</strong><small>{query?textOnly(n.content).trim().slice(0,75)||headingDate(n.updatedAt):headingDate(n.updatedAt)}</small></span>
          </button></li>)}
        </ul>
        {listing.length===0&&<p className={styles.emptyList}>{query?"No matching pages. Try a shorter search.":view==="starred"?"Star a page to keep it here.":view==="trash"?"Your trash is empty.":"No pages in this section yet."}</p>}
        <div className={styles.shelfFooter}><button type="button" className={styles.smallButton} onClick={()=>setShowImport(true)}>Import or export</button></div>
      </aside>}
      <article className={styles.page} aria-label="Open notebook page">
        {note?<><div className={styles.pageMeta}>
          <span className={styles.breadcrumb}>{state.notebooks.find(b=>b.id===state.sections.find(s=>s.id===note.sectionId)?.notebookId)?.title}<ChevronRight size={13} aria-hidden="true"/>{state.sections.find(s=>s.id===note.sectionId)?.title}</span>
          <div className={styles.pageActions}>
            {!readerMode&&<button type="button" className={styles.iconButton} aria-pressed={note.favorite} aria-label={note.favorite?"Remove star":"Star this page"} title={note.favorite?"Remove star":"Star this page"} onClick={()=>edit({favorite:!note.favorite},true)}><Star size={18} fill={note.favorite?"currentColor":"none"} aria-hidden="true"/></button>}
            <button type="button" className={styles.iconButton} aria-pressed={focus} aria-label={focus?"Exit focus view":"Focus view"} title={focus?"Exit focus view":"Focus view"} onClick={()=>setFocus(!focus)}>{focus?<Minimize2 size={18} aria-hidden="true"/>:<Maximize2 size={18} aria-hidden="true"/>}</button>
          </div>
        </div>
        <div className={styles.pageTitle}>
          <input key={note.id+":"+currentTitle} ref={titleInput} className={styles.title} aria-label="Page title" maxLength={140} defaultValue={currentTitle} readOnly={readerMode} onBlur={e=>{const title=e.currentTarget.value.trim()||"Untitled note";if(title!==currentTitle)edit({title},true);else e.currentTarget.value=currentTitle;}} onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();e.currentTarget.blur();editorHost.current?.querySelector<HTMLElement>('[contenteditable="true"]')?.focus();}}}/>
          <span className={styles.saveStatus} role="status">{readerMode?"In trash":unsavedContent?.id===note.id?"Some edits aren’t saved":status.kind==="dirty"?"Saving…":status.kind==="error"?"Not saved":"Saved on this browser"}</span>
        </div>
        {readerMode?<div className={styles.sourceBanner}><Trash2 size={17} aria-hidden="true"/><div><strong>This page is in the trash</strong><p>Restore it to edit again.</p></div><button type="button" className={styles.smallButton} onClick={()=>{update(s=>restoreNotebookNote(s,note.id),true);setView("pages");}}>Restore</button><button type="button" className={styles.smallButton} onClick={()=>setDeleteConfirm(note.id)}>Delete permanently</button></div>:note.resource&&<Link className={styles.resource} href={note.resource.href} prefetch={false}><Link2 size={15} aria-hidden="true"/> {note.resource.title}</Link>}
        {(!readerMode||note.ink?.length)?<div className={styles.paperTabs} role="group" aria-label="Page surface">
          <button type="button" aria-pressed={!sketchpad} onClick={()=>setCanvas(undefined)}>Notes</button>
          <button type="button" aria-pressed={sketchpad} onClick={()=>setCanvas(note.id)}>Sketchpad{note.ink?.length?" · ink":""}</button>
        </div>:null}
        <div ref={editorHost} className={styles.editorArea} hidden={sketchpad}><NotebookEditor key={note.id} noteId={note.id} content={note.content} editable={!readerMode} contentVersion={editVersion+":"+externalVersion} onChange={content=>edit({content})} onWikiLink={id=>open(id,false,true)} knownNotes={allActive.map(({id,title})=>({id,title}))}/></div>
        {sketchpad&&<NotebookInk key={note.id+":"+externalVersion} strokes={note.ink??[]} disabled={readerMode} onChange={ink=>edit({ink},true)}/>}
        {!readerMode&&<footer className={styles.pageFooter}><span>Edited {headingDate(note.updatedAt)}</span></footer>}
        </>:<div className={styles.emptyPage}><div className={styles.emblem}><NotebookPen size={28} aria-hidden="true"/></div><h3>{selected?"This page isn’t available":view==="trash"?"Nothing to restore":"A page for whatever you’re studying"}</h3><p>{selected?"It may be in a different browser or account. Choose a page from your notebooks.":view==="trash"?"Deleted pages will appear here.":"Start blank or use a template for a lesson, past paper or worked example."}</p>{view!=="trash"&&<div className={styles.topActions}><button type="button" className={styles.command} onClick={()=>newNote()}>New blank page</button><button type="button" className={styles.smallButton} onClick={()=>setTemplate(true)}>Browse templates</button></div>}</div>}
      </article>
      {!focus&&note&&!readerMode&&<aside className={styles.inspector} aria-label="Notebook page tools" data-open={showDetails}>
        <div role="group" aria-label="Page tool" className={styles.tabs}>{(["outline","links","details","history"] as const).map(v=><button key={v} type="button" aria-pressed={detail===v} onClick={()=>setDetail(v)}>{v[0].toUpperCase()+v.slice(1)}</button>)}</div>
        {detail==="outline"&&<NotebookOutline content={note.content} onJump={h=>{
          setCanvas(undefined);
          requestAnimationFrame(()=>{const target=editorHost.current?.querySelector('[contenteditable]')?.querySelectorAll<HTMLElement>("h1,h2,h3,h4,h5,h6")[h.index];
          if(target){target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:"start"});}});
        }}/>}
        {detail==="links"&&<div className={styles.inspectorContent}>
          <h3>Linked pages</h3>{linked.length?<ul className={styles.referenceList}>{linked.map(n=><li key={n.id}><button type="button" onClick={()=>open(n.id,false,true)}>{n.title}</button></li>)}</ul>:<p>Link a page from the editor, or attach a reference below.</p>}
          <button type="button" className={styles.smallButton} onClick={()=>setAttach(!attach)} aria-expanded={attach}><Link2 size={15} aria-hidden="true"/> Attach a note</button>
          {attach&&<select aria-label="Choose a note to attach" value="" onChange={e=>{if(e.target.value){edit({links:[...new Set([...note.links,e.target.value])]},true);setAttach(false);}}}><option value="">Choose a page</option>{allActive.filter(n=>n.id!==note.id&&!note.links.includes(n.id)).map(n=><option key={n.id} value={n.id}>{n.title}</option>)}</select>}
          {note.links.length>0&&<ul className={styles.referenceList}>{note.links.map(id=><li key={id}><button type="button" aria-label={`Remove attached reference to ${allActive.find(n=>n.id===id)?.title??"unavailable page"}`} onClick={()=>edit({links:note.links.filter(x=>x!==id)},true)}>Remove: {allActive.find(n=>n.id===id)?.title??"Unavailable page"}</button></li>)}</ul>}
          <h3>Backlinks</h3>{backlinks.length?<ul className={styles.referenceList}>{backlinks.map(n=><li key={n.id}><button type="button" onClick={()=>open(n.id,false,true)}>{n.title}</button></li>)}</ul>:<p>No other page links here yet.</p>}
        </div>}
        {detail==="history"&&<div className={styles.inspectorContent}>
          <h3>Saved versions</h3><p>Save a copy before a big edit. Restoring keeps a copy of the current page.</p>
          <button type="button" className={styles.smallButton} onClick={()=>{const saved=update(s=>checkpointNotebookNote(s,note.id),true);if(saved)setNotice("Saved this version of the page.");}}><History size={14} aria-hidden="true"/> Save a version</button>
          {note.versions?.length?<ul className={styles.referenceList}>{note.versions.map((v,i)=><li key={v.id}><button type="button" onClick={()=>setShowVersion(v.id)}>{v.title}<small className="block">{headingDate(v.savedAt)} · Version {note.versions!.length-i}</small></button></li>)}</ul>:<p>No versions saved yet.</p>}
        </div>}
        {detail==="details"&&<div className={styles.inspectorContent}>
          <h3>Page details</h3>
          <form className={styles.tags} onSubmit={e=>{e.preventDefault();const input=e.currentTarget.elements.namedItem("tag") as HTMLInputElement;const tag=input.value.trim().replace(/^#+/,"");if(tag&&!note.tags.includes(tag))edit({tags:[...note.tags,tag]},true);input.value="";}}><input aria-label="New tag" name="tag" placeholder="Add tag" maxLength={32}/><button className={styles.iconButton} type="submit" aria-label="Add tag"><Plus size={16} aria-hidden="true"/></button></form>
          <ul className={styles.tagChips}>{note.tags.map(t=><li key={t}><button type="button" onClick={()=>edit({tags:note.tags.filter(x=>x!==t)},true)} aria-label={`Remove tag ${t}`}>#{t}<X size={13} aria-hidden="true"/></button></li>)}</ul>
          <label className={styles.move}>Move to section<select value={note.sectionId} onChange={e=>{const id=e.target.value;update(s=>moveNotebookNote(s,note.id,id),true);setBookId(state.sections.find(x=>x.id===id)?.notebookId);setSectionId(id);}}>{state.notebooks.map(b=><optgroup key={b.id} label={b.title}>{state.sections.filter(s=>s.notebookId===b.id).map(s=><option key={s.id} value={s.id}>{s.title}</option>)}</optgroup>)}</select></label>
          {!sourceDisabled&&source&&<button type="button" className={styles.smallButton} onClick={()=>edit({resource:source},true)}>Attach current resource</button>}
          <button type="button" className={styles.smallButton} onClick={async()=>{try{await navigator.clipboard.writeText(location.origin+notebookHref(note.id));setNotice("Copied a link for this browser. It doesn’t share the note.");}catch{setNotice("Select this page’s address in your browser to copy it.");}}}><Link2 size={14} aria-hidden="true"/> Copy local link</button>
          <button type="button" className={styles.smallButton} onClick={()=>{let id="";update(s=>{const result=duplicateNotebookNote(s,note.id);id=result.id;return result.state;},true);if(id)open(id);}}><Files size={14} aria-hidden="true"/> Duplicate page</button>
          <button type="button" className={styles.smallButton} onClick={()=>{
            const subjectKey=note.resource?.href.split("?")[0].split("/").slice(0,4).join("/");
            const result=addStudyInboxTask(scope,{title:"Review: "+note.title,sourceHref:notebookHref(note.id),...(subjectKey&&{subjectKey})});
            setNotice(result.ok?"Added a review task to your Study Inbox.":result.message);
          }}><FilePlus2 size={14} aria-hidden="true"/> Add review to Study Inbox</button>
          <button type="button" className={styles.smallButton} onClick={()=>makeFile(exportNotebookMarkdown(note,state),filename(note.title),"text/markdown;charset=utf-8")}><Download size={14} aria-hidden="true"/> Export Markdown</button>
          <button type="button" className={styles.smallButton} onClick={()=>window.print()}>Print this page</button>
          <button type="button" className={styles.smallButton} onClick={()=>{update(s=>trashNotebookNote(s,note.id),true);setView("trash");setNotice("Moved to the trash. You can restore it any time.");}}><Trash2 size={14} aria-hidden="true"/> Move to trash</button>
        </div>}
      </aside>}
    </div>
    <dialog ref={drawer} className={styles.dialog} onCancel={closeDialog} aria-labelledby="notebook-dialog-title">
      {dialog&&<form key={dialog} onSubmit={saveName}><h2 id="notebook-dialog-title">{({notebook:"New notebook",section:"New section",renameNotebook:"Rename notebook",renameSection:"Rename section"})[dialog]}</h2><label>Name<input name="name" autoFocus required maxLength={100} defaultValue={dialog==="renameNotebook"?activeBook?.title:dialog==="renameSection"?section?.title:undefined}/></label><div className={styles.topActions}><button type="button" className={styles.smallButton} onClick={closeDialog}>Cancel</button><button type="submit" className={styles.command}>Save name</button></div></form>}
      {template&&<><h2 id="notebook-dialog-title" className="sr-only">Start from a template</h2><NotebookTemplateChooser onChoose={(body,title)=>newNote(title,body)} onCancel={closeDialog}/></>}
      {deleteConfirm&&<><h2 id="notebook-dialog-title">Delete this page permanently?</h2><p>This can’t be undone. You can export it before deleting.</p><div className={styles.topActions}><button type="button" className={styles.smallButton} onClick={closeDialog}>Cancel</button><button type="button" className={styles.command} onClick={()=>{update(s=>deleteNotebookNote(s,deleteConfirm),true);navigate(undefined,true);closeDialog();setNotice("Page permanently deleted.");}}>Delete page</button></div></>}
      {showVersion==="reload"&&<><h2 id="notebook-dialog-title">Reload saved notes?</h2><p>Unsaved edits in this tab will be discarded. Export a recovery copy first if you want to keep them.</p><div className={styles.topActions}><button type="button" className={styles.smallButton} onClick={closeDialog}>Cancel</button><button type="button" className={styles.command} onClick={()=>{refresh();closeDialog();}}>Reload saved notes</button></div></>}
      {showVersion&&showVersion!=="reload"&&note&&<><h2 id="notebook-dialog-title">Restore this version?</h2><p>We’ll save the current version before restoring the one you selected.</p><div className={styles.topActions}><button type="button" className={styles.smallButton} onClick={closeDialog}>Cancel</button><button type="button" className={styles.command} onClick={()=>{update(s=>restoreNotebookNoteVersion(s,note.id,showVersion),true);setEditVersion(x=>x+1);closeDialog();}}>Restore version</button></div></>}
      {showImport&&<><h2 id="notebook-dialog-title">Import or export</h2><p>Backups contain all notebooks, including trash. Keep your copy somewhere private. Importing adds a separate copy.</p><div className={styles.importActions}><button type="button" className={styles.smallButton} onClick={()=>makeFile(exportNotebookBackup(state),"elevateu-notebook-backup.json","application/json")}>Export notebook backup</button><button type="button" className={styles.smallButton} onClick={()=>pickFile.current?.click()}>Import Markdown pages or a JSON backup</button><input ref={pickFile} type="file" accept=".md,.markdown,.json" multiple onChange={importFile} hidden/><button type="button" className={styles.smallButton} onClick={closeDialog}>Close</button></div></>}
    </dialog>
  </section>;
}
