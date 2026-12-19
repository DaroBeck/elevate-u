"use client";

import { ArrowLeft, BookOpen, ChevronDown, ChevronLeft, ChevronRight, Download, Lock, NotebookPen } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ResourceChapterSidebar, resourceChapterLayout } from "@/components/resources/ResourceChapterSidebar";
import { useStudyItem } from "@/components/study/useStudyItem";
import type { MembershipTier } from "@/lib/membership";
import { normaliseRichLinkTargets } from "@/lib/navigationTarget";
import { noteAssetPath } from "@/lib/revisionNoteAssets";
import type { revisionReaderData } from "@/lib/revisionNotes";
import { activeResourceChapter, documentResourceChapters, type ResourceChapter, type ResourceChapterSection } from "@/lib/resourceChapters";
import { readNotebookReaderPage, saveNotebookReaderPage } from "@/lib/notebookReaderPosition";
import { useNotesVariant } from "./NotesVariantControls";
import { noteVariantKey, type NoteVariant } from "@/lib/noteVariants";
import { notebookSourceEvent } from "@/lib/notebookSourceEvent";
import { notebookRevisionHref, notebookRevisionPage, revisionNotesReferenceHref } from "@/lib/notebookRevisionReference";
import type { SubjectDefaultOptions } from "@/lib/studySubjectDefaults";
import type { NoteNavigation } from "@/lib/revisionNoteNavigation";
import type { StudySubject } from "@/lib/studyWorkspace";

const prose =
  "text-sm leading-relaxed text-secondary [overflow-wrap:anywhere] [&_a]:text-accent [&_a]:underline [&_h3]:mt-5 [&_h3]:text-lg [&_h3]:font-bold [&_h3]:text-foreground [&_li]:my-1 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-2 [&_strong]:text-foreground [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5";

type ReaderProps = {

  reader: ReturnType<typeof revisionReaderData>;
  itemIds: string[];
  options: SubjectDefaultOptions;
  views: Record<string,{sections:ResourceChapterSection[];indices:number[]}>;
  tier: MembershipTier;
  downloadAccess: "allowed" | "plan" | "subject";
  studySubject: StudySubject;
  surface?: "course" | "notebook";
  notebookScope?: string;
};
export function RevisionNotesView({options,views,...props}: ReaderProps) {
  const choice=useNotesVariant(props.studySubject.path,options);
  const key=noteVariantKey(choice);
  const view=views[key] ?? {indices:[],sections:[]};
  return <SelectedNotes key={key} {...props} choice={choice} sections={view.sections} indices={view.indices}/>;
}
function SelectedNotes({reader,itemIds,sections,indices,downloadAccess,studySubject,choice,surface="course",notebookScope}: Omit<ReaderProps,"options"|"views"> & {
  sections:ResourceChapterSection[]; indices:number[]; choice:NoteVariant;
}) {
  const query=useSearchParams();
  const titleId=useId();
  const [arrival]=useState(()=>({ item:query.get("item"), page:notebookRevisionPage(query.get("notePage")) }));
  const [readingPosition,setReadingPosition]=useState<{index:number;page:number}>();
  const items = useMemo(() => reader.map((item, i) => ({
    id:itemIds[i], title:item.title, available:item.available && indices.includes(i),
  })), [itemIds,reader,indices]);
  const courseIndex=indices.find(i=>reader[i].courseReader && reader[i].available);
  const [index,selectIndex] = useStudyItem(items,studySubject,
    courseIndex ?? indices[0] ?? 0);
  const [selectedHeading,setSelectedHeading] = useState<ResourceChapter>();
  const [jump,setJump] = useState<{index:number; page:number; chapter:string}>();
  const selected=selectedHeading || !indices.includes(index) ? undefined : reader[index];
  const unlocked=Boolean(selected?.available);
  const documentSections=selected?.courseReader && unlocked
    ? documentResourceChapters(selected.navigation?.chapters ?? [],index) : undefined;
  const currentSections=documentSections ?? sections;
  const active=selectedHeading ?? (selected?.courseReader
    ? activeResourceChapter(currentSections,jump?.index===index ? jump.chapter : undefined,undefined)
    : activeResourceChapter(currentSections,undefined,index));
  const downloadable = Boolean(selected?.hasDownload && unlocked && downloadAccess === "allowed");
  const title = selected?.title || active?.title || "Revision notes";
  const typed = Boolean(selected?.html.replace(/<[^>]*>/g, "").trim() || /<img/i.test(selected?.html ?? ""));

  const arrivalPage = arrival.item === itemIds[index] && arrival.page && arrival.page <= (selected?.pages ?? 0) ? arrival.page : undefined;
  const initialPage = arrivalPage ?? 1;
  const positionKey = notebookScope ? "notes:"+studySubject.path+":"+noteVariantKey(choice)+":"+itemIds[index] : undefined;
  const page = readingPosition?.index === index ? readingPosition.page : initialPage;
  const reference = { coursePath: studySubject.path, variant: choice, itemId: unlocked ? itemIds[index] : undefined, page };
  const readerPane = <section className="order-2 min-w-0 rounded-2xl border border-white/10 bg-white/[0.025] md:order-none" aria-labelledby={titleId}>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-4 sm:px-6">
        <div><p className="mb-1 text-xs text-secondary">Revision notes reader</p>
          <h2 id={titleId} className="text-lg font-bold text-foreground">{title}</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
        {surface==="course" ? <Link href={notebookRevisionHref({...reference,sourceLabel:studySubject.name+" · "+studySubject.board+" revision notes"})}
          prefetch={false} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--surface-border)] px-3 text-sm font-semibold text-accent hover:bg-[var(--surface-strong)]">
          <NotebookPen className="size-4" aria-hidden="true"/>Open in My Notebook
        </Link> : <Link href={revisionNotesReferenceHref(reference) ?? studySubject.path + "/revision-notes"}
          prefetch={false} className="inline-flex min-h-11 items-center gap-1.5 px-1 text-sm font-semibold text-accent hover:underline">
          <ArrowLeft className="size-4" aria-hidden="true"/>Open full reader
        </Link>}
        {surface==="notebook"&&<button type="button" onClick={()=>{
          const href=revisionNotesReferenceHref(reference);
          if(href)window.dispatchEvent(new CustomEvent(notebookSourceEvent,{detail:{href,title:studySubject.name+" · "+title+(selected?.pages ? " · PDF page "+page : "")}}));
        }} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[var(--surface-border)] px-2 text-sm text-accent"><NotebookPen className="size-4" aria-hidden="true"/>{selected?.pages && unlocked ? "Save page reference" : "Save reading reference"}</button>}
        {downloadable && <a href={noteAssetPath(studySubject.path, index, "download")} download
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent px-3 text-sm font-semibold text-primary">
          <Download className="size-4" aria-hidden="true"/>Download PDF</a>}
        {!downloadable && unlocked && selected?.hasDownload && <span className="inline-flex items-center gap-2 text-xs text-secondary">
          <Lock className="size-3.5" aria-hidden="true" />{downloadAccess === "subject" ? <Link className="inline-flex min-h-11 items-center text-accent underline" href="/onboarding">Add this course to your account subjects to download</Link> : "PDF download is for Gold members after payment"}
        </span>}
        </div>
      </header>
      {selected && !unlocked ? (
        <div className="px-6 py-10 text-center">
          <Lock className="mx-auto mb-3 size-5 text-accent" aria-hidden="true"/>
          <h3 className="font-semibold text-foreground">Read all revision notes with Silver</h3>
          <p className="mt-2 text-sm text-secondary">{selected.courseReader ? "The full notes PDF is available with Silver and Gold." : "The first published subtopic is free to read."}</p>
          <Link href="/memberships" className="mt-4 inline-block text-sm font-semibold text-accent underline">View memberships</Link>
        </div>
      ) : unlocked && selected && (selected.pages > 0 || typed) ? (
        <>
          {selected.pages > 0 && <PageReader key={index + ":" + selected.pages} coursePath={studySubject.path} item={index} title={title} pages={selected.pages} navigation={selected.navigation} jump={jump?.index===index ? jump : undefined}
            initialPage={initialPage} explicitPage={arrivalPage} scope={notebookScope} positionKey={positionKey} onPage={(page,activelyChanged)=>{
              setReadingPosition(previous=>previous?.index===index && previous.page===page ? previous : {index,page});
              if(surface==="notebook"&&activelyChanged){
                const url=new URL(window.location.href);
                if(url.searchParams.get("item")&&url.searchParams.get("item")!==itemIds[index])return;
                url.searchParams.set("item",itemIds[index]);
                url.searchParams.set("notePage",String(page));
                if(url.search!==window.location.search)window.history.replaceState(null,"",url);
              }
            }}/>}
          {typed && (selected.pages > 0 ? <details className="px-4 py-4 sm:px-6">
            <summary className="cursor-pointer text-sm font-semibold text-foreground">Read text version</summary>
            <div className={`mt-3 ${prose}`} dangerouslySetInnerHTML={{__html:normaliseRichLinkTargets(selected.html)}}/>
          </details> : <div className={`min-h-64 px-4 py-5 sm:px-6 ${prose}`} dangerouslySetInnerHTML={{__html:normaliseRichLinkTargets(selected.html)}}/>)}
        </>
      ) : <div className="px-6 py-12 text-center">
        <BookOpen className="mx-auto mb-3 size-6 text-accent" aria-hidden="true"/>
        <h3 className="font-semibold text-foreground">No online notes here yet</h3>
        <p className="mt-2 text-sm text-secondary">{active?.children?.length ? "Choose a subtopic to see what’s available." : surface==="notebook" ? "Published notes will appear here when they’re available." : "This topic is listed so you can browse the course outline."}</p>
      </div>}
    </section>;
  const chapters=<ResourceChapterSidebar sections={currentSections} selected={active?.id} isLocked={i=>!reader[i]?.available} onSelect={chapter => {
      if (chapter.notesIndex === undefined) setSelectedHeading(chapter);
      else {
        setSelectedHeading(undefined);
        if (chapter.documentPage) {
          if (chapter.notesIndex!==index) selectIndex(chapter.notesIndex);
          setJump({index:chapter.notesIndex,page:chapter.documentPage,chapter:chapter.id});
        } else {
          setJump(undefined);
          selectIndex(chapter.notesIndex);
        }
      }
    }}/>;
  if (surface==="notebook") return <div className="grid min-w-0 gap-2">
    {currentSections.length>0 && <details className="group min-w-0 rounded-xl border border-[var(--surface-border)] bg-[var(--surface)]">
      <summary className="flex min-h-11 cursor-pointer items-center gap-2 px-3 text-sm font-semibold text-foreground">
        <BookOpen className="size-4 text-accent" aria-hidden="true"/>Chapters and topics
        <ChevronDown className="ml-auto size-4 group-open:rotate-180" aria-hidden="true"/>
      </summary>
      <div className="p-2 pt-0">{chapters}</div>
    </details>}
    {readerPane}
  </div>;
  return <div className={resourceChapterLayout}>{readerPane}{chapters}</div>;
}

function PageReader({ coursePath,item,title,pages,navigation,jump,initialPage,explicitPage,scope,positionKey,onPage }: {
  coursePath:string; item:number; title:string; pages:number; navigation?:NoteNavigation; jump?:{page:number};
  initialPage:number; explicitPage?:number; scope?:string; positionKey?:string; onPage:(page:number,activelyChanged:boolean)=>void;
}) {
  const [page,setPage]=useState(initialPage);
  const [size,setSize]=useState<"fit"|"large">("fit");
  const [failed,setFailed]=useState<Set<number>>(()=>new Set());
  const viewport=useRef<HTMLDivElement>(null);
  const layouts=useRef<Array<HTMLElement|null>>([]);
  const zoomAt=useRef<number|null>(null);
  const tail=useRef<HTMLDivElement>(null);
  const action="inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-lg border border-white/10 px-2 text-sm text-foreground disabled:opacity-40 hover:bg-white/5";

  function reportPage(to:number,activelyChanged:boolean) {
    onPage(to,activelyChanged);
    if (activelyChanged && scope && positionKey) {
      try { saveNotebookReaderPage(window.localStorage,scope,positionKey,to); } catch { /* storage can be disabled */ }
    }
  }

  function go(to:number, reveal=false, moveFocus=false, activelyChanged=true) {
    const box=viewport.current, target=layouts.current[to-1];
    if (!box || !target || to<1 || to>pages) return;
    box.scrollTo({top:box.scrollTop+target.getBoundingClientRect().top-box.getBoundingClientRect().top-10,behavior:"instant"});
    setPage(to);
    reportPage(to,activelyChanged);
    if (reveal) {
      const rect=box.getBoundingClientRect();
      if (rect.top>window.innerHeight-140 || rect.bottom<140) box.scrollIntoView({block:"start",behavior:"instant"});
    }
    if (moveFocus) target.focus({preventScroll:true});
  }

  useLayoutEffect(()=>{
    let resume=explicitPage;
    if (resume===undefined && scope && positionKey) {
      try { resume=readNotebookReaderPage(window.localStorage,scope,positionKey); } catch { /* first page is always available */ }
    }
    if (resume && resume <= pages) go(resume,false,false,false);
    else reportPage(initialPage,false);
    // The parent remounts per document; only an explicit jump should change an open reader.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);
  useLayoutEffect(()=>{
    if (jump) go(jump.page,true);
    // Only an explicit chapter selection requests a new jump.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[jump]);
  useLayoutEffect(()=>{
    if (zoomAt.current!==null) {
      go(zoomAt.current);
      zoomAt.current=null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[size]);

  useEffect(()=>{
    const box=viewport.current, last=layouts.current[pages-1], spacer=tail.current;
    if (!box || !last || !spacer) return;
    // Keep the final paper page reachable at the top, including short landscape pages.
    const resize=()=>{spacer.style.height=Math.max(0,box.clientHeight-last.offsetHeight-20)+"px";};
    const observer=new ResizeObserver(resize);
    observer.observe(box); observer.observe(last); resize();
    return ()=>observer.disconnect();
  },[pages]);

  function onScroll() {
    const box=viewport.current;
    if (!box) return;
    const edge=box.getBoundingClientRect().top+20;
    const current=layouts.current.findIndex(el=>el && el.getBoundingClientRect().bottom>edge);
    if (current>=0 && current+1!==page) {
      setPage(current+1);
      reportPage(current+1,true);
    }
  }

  return <div className="print:hidden">
    <div className="flex flex-wrap items-center gap-2 border-b border-white/10 px-3 py-2.5">
      <button type="button" className={action} aria-label="Previous page" disabled={page<=1} onClick={()=>go(page-1)}><ChevronLeft className="size-4" aria-hidden="true"/></button>
      <span className="min-w-20 text-center text-sm text-secondary" aria-live="polite">Page {page} of {pages}</span>
      <button type="button" className={action} aria-label="Next page" disabled={page>=pages} onClick={()=>go(page+1)}><ChevronRight className="size-4" aria-hidden="true"/></button>
      <button type="button" className={action+" ml-auto"} aria-pressed={size==="large"} onClick={()=>{zoomAt.current=page;setSize(s=>s==="large"?"fit":"large");}}>{size==="large"?"Fit width":"Zoom in"}</button>
    </div>
    <div ref={viewport} onScroll={onScroll} tabIndex={0} role="region" aria-label="Scrollable PDF pages" className="max-h-[min(75dvh,56rem)] min-w-0 scroll-mt-20 overflow-auto bg-black/20 p-2.5 sm:p-4">
      <div className={size==="large" ? "w-[155%] space-y-3" : "w-full space-y-3"}>
        {Array.from({length:pages},(_,i)=>{
          const n=i+1, layout=navigation?.pages[i];
          return <figure key={n} tabIndex={-1} ref={el=>{layouts.current[i]=el;}} aria-label={"Page "+n}
            className="relative mx-auto w-full bg-white shadow-lg" style={{aspectRatio:layout?.ratio ?? 0.707}}>
            {failed.has(n) ? <p role="status" className="p-3 text-sm text-slate-700">This preview page couldn’t load. Refresh to try again.</p> :
              // Images are private, membership-checked, and must not be routed through a public image cache.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={noteAssetPath(coursePath,item,"p"+n)} alt={title+", page "+n+" of "+pages} loading={n===1 || n===page ? "eager" : "lazy"}
                onError={()=>setFailed(old=>new Set(old).add(n))} draggable={false} className="absolute inset-0 size-full object-contain"/>}
            {!failed.has(n) && layout?.links.map(({to,box:[x,y,w,h]},link)=><button key={link} type="button"
              aria-label={"Jump to page "+to} title={"Jump to page "+to}
              onClick={()=>go(to,false,true)} style={{left:x*100+"%",top:y*100+"%",width:w*100+"%",height:h*100+"%"}}
              className="absolute rounded-sm hover:bg-blue-500/20 focus-visible:bg-blue-500/25 focus-visible:outline-2 focus-visible:outline-blue-700"/>)}
          </figure>;
        })}
        <div ref={tail} aria-hidden="true"/>
      </div>
    </div>
  </div>;
}
