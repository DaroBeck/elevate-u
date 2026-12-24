"use client";

import { notebookJsonBackupFileLimit } from "@/lib/notebookBackup";
import Link from "next/link";

import { BookOpenText, LibraryBig, CalendarDays, ChevronDown, ChevronRight, CircleHelp, Download, FilePlus2, Files, FolderPlus, History, Link2, Maximize2, Minimize2, Network, RotateCcw, NotebookPen, Plus, Search, Star, Trash2, X } from "lucide-react";
import { useDeferredValue, useEffect, useEffectEvent, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import type { JSONContent } from "@tiptap/react";
import {
  checkpointNotebookNote, createNotebook, createNotebookNote, createNotebookSection, createNotebookSubpage, deleteNotebookNote, duplicateNotebookNote,
  moveNotebookNote, notebookBacklinks, notebookNoteLinks, notebookParentChain, reparentNotebookNote, renameNotebook, renameNotebookSection,
  restoreNotebookNote, restoreNotebookNoteVersion, sanitizeNotebookContent, searchNotebookNotes, trashVisibleNotebookNote, updateNotebookNote,
} from "@/lib/notebook";
import { exportNotebookBackup, exportNotebookMarkdown, importNotebookMarkdown, mergeNotebookBackup, parseNotebookBackup } from "@/lib/notebookStorage";
import { exportNotebookZip, importNotebookZip } from "@/lib/notebookArchive";
import { notebookPdfNoteHref, readNotebookPdfNoteHref } from "@/lib/notebookPdfMarks";
import { isNotebookId, notebookHref } from "@/lib/notebookContext";
import { NotebookPrivateSync } from "./NotebookPrivateSync";
import { NotebookPlanReview } from "./NotebookPlanReview";
import { appendNotebookPdfQuote, retargetCopiedPdfLinks, type NotebookPdfQuote } from "@/lib/notebookCitations";
import { collectNotebookWorkspaceBundle, duplicateNotebookWorkspaceParts, notebookWorkspaceBundleLimit, notebookWorkspaceCanvasKey, readNotebookWorkspaceBundle, restoreNotebookWorkspaceParts } from "@/lib/notebookWorkspaceBundle";
import { useNotebookSession } from "./useNotebookSession";
import { revealNotebookToggleAncestors } from "./notebookEditing";
import { NotebookEditor } from "./NotebookEditor";
import { NotebookCollections } from "./NotebookCollections";
import { NotebookAttachments } from "./NotebookAttachments";
import { NotebookDatabase } from "./NotebookDatabase";
import { NotebookCanvas } from "./NotebookCanvas";
import { NotebookGraph, NotebookQuickSwitcher } from "./NotebookDiscovery";
import { NotebookReader } from "./NotebookReader";
import { NotebookRecall } from "./NotebookRecall";
import { NotebookReviewQueue } from "./NotebookReviewQueue";
import { rateNotebookRecall, type NotebookRecallRating } from "@/lib/notebookRecall";
import { NotebookVersionDiff } from "./NotebookVersionDiff";
import { NotebookPageTree } from "./NotebookPageTree";
import { readNotebookRecent, rememberNotebookRecent } from "@/lib/notebookRecent";
import { isPersonalNotebookTemplate, savePersonalNotebookTemplate } from "@/lib/notebookPersonalTemplates";
import { getOrCreateNotebookDay, localNotebookDay } from "@/lib/notebookDaily";
import { addNotebookExample } from "@/lib/notebookExample";
import { deleteNotebookDatabase } from "@/lib/notebookDatabase";
import { deleteNotebookAttachments } from "@/lib/notebookAttachments";
import { handwritingKey } from "@/lib/notebookHandwriting";
import { NotebookInk } from "./NotebookInk";
import { NotebookOutline, NotebookTemplateChooser } from "./NotebookStudyTools";
import { NotebookHelp } from "./NotebookHelp";
import { NotebookAssetFinder } from "./NotebookAssetFinder";
import { NotebookOrganization } from "./NotebookOrganization";
import { orderedNotebookPages } from "@/lib/notebookOrganization";
import { ensureNotebookSubjectShelf, notebookCourseFromResource, notebookLinkedPagesElsewhere, notebookNoteCourses, notebookShelfSubject, notebookSubjectShelves, type NotebookSubjectShelf } from "@/lib/notebookSubjectShelves";
import { clearNotebookPaperCapture, readNotebookPaperCapture, type NotebookPaperCapture } from "@/lib/notebookPaperCapture";
import { clearNotebookStudyCapture, readNotebookStudyCapture, type NotebookStudyCapture } from "@/lib/notebookStudyCapture";
import { notebookRevisionHref } from "@/lib/notebookRevisionReference";
import { NotebookDeskShelves, NotebookLibrary } from "./NotebookDeskShelf";
import { correctionPaperTarget } from "@/lib/notebookPaperCorrections";
import { NotebookPaperReader } from "./NotebookPaperReader";
import { NotebookPaperWork } from "./NotebookPaperWork";
import { notebookSourceEvent } from "@/lib/notebookSourceEvent";
import { NotebookSourceList, notebookReadBesideHref } from "./NotebookSourceList";
import { notebookSourceReference, withNotebookSource, NOTEBOOK_SOURCE_LIMIT } from "@/lib/notebookSources";
import styles from "./MyNotebook.module.css";
import deskStyles from "./NotebookDeskShelf.module.css";

type Source = {href:string;title:string};
type View = "pages"|"starred"|"trash";
type DialogMode = "notebook"|"section"|"renameNotebook"|"renameSection";
type Surface="notes"|"ink"|"attachments"|"canvas"|"database"|"recall"|"reader"|"paper";
const surfaces:readonly [Surface,string][]=[["notes","Notes"],["ink","Sketchpad"],["canvas","Idea Canvas"],["database","Database"],["attachments","Attachments"],["recall","Study cards"],["reader","Read"]];
type Detail = "outline"|"links"|"details"|"history";
type Props={scope:string; initialNoteId?:string; source?:Source; subjects?:readonly {path:string;name:string;board:string;level:string}[];attachmentLink?:boolean;revisionReader?:ReactNode;revisionCourse?:string;captureMode?:string};
const textOnly=(node:JSONContent):string=>node.text??(node.content??[]).map(textOnly).join(" ");
const JSONContentToLines=(node:JSONContent):string=>(node.type==="doc"?node.content??[]:[node]).map(part=>textOnly(part).trim()).filter(Boolean).join("\n");
const headingDate=(time:number)=>new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"short",year:"numeric"}).format(time);
const makeFile=(data:BlobPart,title:string,mime:string)=>{
  const link=document.createElement("a");
  link.href=URL.createObjectURL(new Blob([data],{type:mime}));
  link.download=title;
  document.body.append(link);link.click();link.remove();
  const url=link.href;setTimeout(()=>URL.revokeObjectURL(url),500);
};
const filename=(title:string)=>(title.toLowerCase().replace(/[^a-z0-9]+/gi,"-").replace(/^-+|-+$/g,"").slice(0,70)||"note")+".md";

export function MyNotebook({scope, initialNoteId, source, subjects=[], attachmentLink, revisionReader, revisionCourse, captureMode}:Props) {
  const {state,status,update,commit,flush,refresh,externalVersion}=useNotebookSession(scope);
  const [selected,setSelected]=useState(initialNoteId);
  const [bookId,setBookId]=useState<string>();
  const [sectionId,setSectionId]=useState<string>();
  const [view,setView]=useState<View>("pages");
  const [query,setQuery]=useState("");
  const deferredQuery=useDeferredValue(query);
  const [tagFilter,setTagFilter]=useState("");
  const [searchAll,setSearchAll]=useState(true);
  const [showNav,setShowNav]=useState(false);
  const [showDetails,setShowDetails]=useState(false);
  const [detail,setDetail]=useState<Detail>("outline");
  const [focus,setFocus]=useState(false);
  const [surface,setSurface]=useState<{noteId:string;kind:Surface}|undefined>(()=>attachmentLink&&initialNoteId?{noteId:initialNoteId,kind:"attachments"}:undefined);
  const [graph,setGraph]=useState(false);
  const [collections,setCollections]=useState(false);
  const [quick,setQuick]=useState(false);
  const [showHelp,setShowHelp]=useState(false);
  const [showReview,setShowReview]=useState(false);
  const [findFiles,setFindFiles]=useState(false);
  const [organize,setOrganize]=useState(false);
  const [showLibrary,setShowLibrary]=useState(false);
  const [libraryCourse,setLibraryCourse]=useState("");
  const [hideReference,setHideReference]=useState(false);
  const [referenceFocus,setReferenceFocus]=useState<"notes"|"resource">("resource");
  const [paperReference,setPaperReference]=useState<{noteId:string;source:Source}>();
  const [referenceKind,setReferenceKind]=useState<"revision"|"paper">("revision");
  const [pendingCapture,setPendingCapture]=useState<{paper:NotebookPaperCapture;study?:never}|{study:NotebookStudyCapture;paper?:never}>();
  const [captureShelf,setCaptureShelf]=useState<string>();
  const [recentOpened,setRecentOpened]=useState<string[]>(()=>typeof window==="undefined"?[]:readNotebookRecent(scope));
  const [compare,setCompare]=useState<string>();
  const [overview,setOverview]=useState(!initialNoteId&&!source&&!revisionCourse&&!captureMode);
  const [overviewAt,setOverviewAt]=useState<number>(0);
  const [subPageParent,setSubPageParent]=useState<string>();
  const [notice,setNotice]=useState("");
  const [unsavedContent,setUnsavedContent]=useState<{id:string;text:string}>();
  const [dialog,setDialog]=useState<DialogMode>();
  const [template,setTemplate]=useState(false);
  const [personalTemplates,setPersonalTemplates]=useState(false);
  const [saveTemplate,setSaveTemplate]=useState<string>();
  const [recallDraft,setRecallDraft]=useState<{noteId:string;text:string;sequence:number}>();
  const [citationVersion,setCitationVersion]=useState(0);
  const [copyingPage,setCopyingPage]=useState(false);
  const [attach,setAttach]=useState(false);
  const [deleteConfirm,setDeleteConfirm]=useState<string>();
  const [showImport,setShowImport]=useState(false);
  const [bundleWorking,setBundleWorking]=useState(false);
  const [editVersion,setEditVersion]=useState(0);
  const [showVersion,setShowVersion]=useState<string>();
  const search=useRef<HTMLInputElement>(null);
  const shelfNav=useRef<HTMLElement>(null);
  const libraryPanel=useRef<HTMLDivElement>(null);
  const editorHost=useRef<HTMLDivElement>(null);
  const revisionDock=useRef<HTMLElement>(null);
  const titleInput=useRef<HTMLInputElement>(null);
  const pickFile=useRef<HTMLInputElement>(null);
  const drawer=useRef<HTMLDialogElement>(null);
  const moreTools=useRef<HTMLDetailsElement>(null);
  const workspaceDialog=Boolean(dialog||template||deleteConfirm||showImport||showVersion||graph||collections||subPageParent||saveTemplate||findFiles||organize);
  const activeById=state?.notes.find(p=>p.id===selected);
  const noteSection=state?.sections.find(s=>s.id===activeById?.sectionId);
  const activeBook=state?.notebooks.find(n=>n.id===(bookId??noteSection?.notebookId))??state?.notebooks[0];
  const sections=state?.sections.filter(x=>x.notebookId===activeBook?.id)??[];
  const section=sections.find(s=>s.id===(sectionId??noteSection?.id))??sections[0];
  const allActive=state?.notes.filter(n=>!n.archivedAt)??[];
  const templateNotes=allActive.filter(n=>isPersonalNotebookTemplate(n.tags));
  const sectionKey=section?.id, activeBookKey=activeBook?.id;
  const remainingCourses=state?.sections.flatMap(section=>{
    const path=section.coursePath??section.restoredCoursePath;
    if(!path||subjects.some(subject=>subject.path===path))return [];
    const subject=notebookShelfSubject(path);
    return subject?[subject]:[];
  })??[];
  const shelfList=state?notebookSubjectShelves(state,[...subjects,...remainingCourses]):[];
  const assignedCourse=section?.coursePath??section?.restoredCoursePath;
  const linkedElsewhere=state&&assignedCourse&&!query&&!tagFilter&&view==="pages"
    ? notebookLinkedPagesElsewhere(state,assignedCourse,section?.id) : [];

  const listing=state && view==="pages"&&!deferredQuery.trim()&&!tagFilter ? orderedNotebookPages(state,sectionKey) : state ? searchNotebookNotes(state,deferredQuery,{
    ...(view==="trash"?{onlyTrash:true}:view==="starred"?{favorite:true}:deferredQuery.trim()||tagFilter
      ? (searchAll?{}:{notebookId:activeBookKey})
      : {sectionId:sectionKey}),
    ...(tagFilter?{tag:tagFilter}:{}),
  }):[];
  const first=!selected&&view!=="trash"&&!source?listing[0]:undefined;
  if(!overview&&selected===undefined&&first)setSelected(first.id);
  const note=overview?undefined:activeById??first;
  const recentByDate=allActive.slice().sort((a,b)=>b.updatedAt-a.updatedAt);
  const tags=Array.from(new Set(allActive.flatMap(n=>n.tags))).sort();
  const sourceMatch=source&&recentByDate.find(n=>n.resource?.href===source.href);
  const readerMode=Boolean(note?.archivedAt);
  const pageSurface=surface&&surface.noteId===note?.id?surface.kind:note?.paperWork?"paper":"notes";
  const ancestors=note&&state?notebookParentChain(state,note.id):[];
  const comparing=allActive.find(n=>n.id===compare&&n.id!==note?.id);
  const recentNotes=[...new Set([...recentOpened,...recentByDate.map(n=>n.id)])].slice(0,30);

  useEffect(()=>{
    const frame=requestAnimationFrame(()=>setOverviewAt(Date.now()));
    return ()=>cancelAnimationFrame(frame);
  },[]);
  useEffect(()=>{
    const frame=requestAnimationFrame(()=>{
      const paper=readNotebookPaperCapture(scope);
      const study=readNotebookStudyCapture(scope);
      setPendingCapture(captureMode==="study"&&study?{study}:paper?{paper}:study?{study}:undefined);
      setCaptureShelf(undefined);
    });
    return ()=>cancelAnimationFrame(frame);
  },[captureMode,scope]);

  useEffect(()=>{
    const openSearch=(e:KeyboardEvent)=>{
      if(e.defaultPrevented || document.querySelector("dialog:modal"))return;
      if((e.metaKey||e.ctrlKey)&&e.shiftKey&&e.key.toLowerCase()==="f"){
        e.preventDefault();setShowNav(true);setFocus(false);
        requestAnimationFrame(()=>search.current?.focus());
      }
      if((e.metaKey||e.ctrlKey)&&!e.shiftKey&&e.key.toLowerCase()==="k"&&!(e.target instanceof HTMLElement&&e.target.closest('input,textarea,select,[contenteditable]'))){
        e.preventDefault();setQuick(true);
      }
      if(e.key==="Escape"&&!e.defaultPrevented&&moreTools.current?.open){
        moreTools.current.open=false;moreTools.current.querySelector("summary")?.focus();e.preventDefault();
      }
      if(e.key==="Escape"&&focus&&!e.defaultPrevented)setFocus(false);
    };
    const onBack=()=>{
      const params=new URLSearchParams(location.search),id=params.get("noteId");
      if(isNotebookId(id)){
        setSelected(id);setOverview(false);
        if(isNotebookId(params.get("attachment")))setSurface({noteId:id,kind:"attachments"});
      }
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

  function navigate(id?:string,replace=false,citation?:{attachmentId:string;page:number}) {
    setSelected(id);
    const current=new URL(location.href);
    if(id!==current.searchParams.get("noteId")){
      current.searchParams.delete("attachment");current.searchParams.delete("pdfPage");
    }
    if(id)current.searchParams.set("noteId",id);else current.searchParams.delete("noteId");
    if(citation&&id){
      current.searchParams.set("attachment",citation.attachmentId);current.searchParams.set("pdfPage",String(citation.page));
    }
    const url=current.pathname+current.search;
    if(url!==location.pathname+location.search) {
      if(replace)window.history.replaceState(null,"",url);else window.history.pushState(null,"",url);
    }
  }
  function open(id:string,focusTitle=false,switchShelf=false,href?:string) {
    const target=state?.notes.find(n=>n.id===id);
    if(switchShelf&&!target){setNotice("That note isn’t available in this browser.");return;}
    if(!flush())return;
    if(target&&switchShelf){
      const shelf=state?.sections.find(x=>x.id===target.sectionId);
      setBookId(shelf?.notebookId);setSectionId(shelf?.id);setView(target.archivedAt?"trash":"pages");setTagFilter("");setQuery("");
    }
    const citation=href?.startsWith("/hub?")?readNotebookPdfNoteHref(new URLSearchParams(href.slice(5)),id):undefined;
    navigate(id,false,citation??undefined);
    if(citation){
      setSurface({noteId:id,kind:"attachments"});
      setCitationVersion(v=>v+1);
    }
    setOverview(false);
    setRecentOpened(rememberNotebookRecent(scope,id));
    setShowNav(false);
    if(focusTitle)requestAnimationFrame(()=>{titleInput.current?.focus();titleInput.current?.select();});
  }
  function switchSection(id:string) {
    if(!flush())return;
    setOverview(false);setSectionId(id);setView("pages");setTagFilter("");setQuery("");navigate(undefined,true);
  }
  function showLibraryPanel(open=true){
    setShowLibrary(open);setShowNav(false);
    if(open)requestAnimationFrame(()=>libraryPanel.current?.focus());
  }
  function chooseShelf(shelf:NotebookSubjectShelf){
    let book:string|undefined, target:string|undefined;
    const saved=commit(current=>{
      const next=ensureNotebookSubjectShelf(current,shelf.subject);
      book=next.notebookId;target=next.sectionId;return next.state;
    });
    if(!saved||!target){setNotice("Couldn’t open that shelf. Check there is room for another section.");return;}
    setBookId(book);switchSection(target);setShowNav(false);
    setLibraryCourse(shelf.subject?shelf.key:"");
  }
  function newNote(title="Untitled note",body?:JSONContent,resource?:Source) {
    let noteId="",targetShelf:string|undefined,targetBook:string|undefined;
    const saved=commit(current=>{
      let working=current;
      let target:string|undefined=section?.id;
      const course=notebookCourseFromResource(resource?.href);
      if(course||!target){
        const resolved=ensureNotebookSubjectShelf(current,subjects.find(s=>s.path===course)??course);
        working=resolved.state;target=resolved.sectionId;
      }
      if(!target)return current;
      const result=createNotebookNote(working,target,title,resource);
      noteId=result.id;
      if(!noteId)return current;
      targetShelf=target;
      targetBook=working.sections.find(s=>s.id===target)?.notebookId;
      return body?updateNotebookNote(result.state,noteId,{content:body}):result.state;
    });
    if(!saved||!noteId){setNotice("Couldn’t save the page. Check storage and available space, then try again.");return;}
    setBookId(targetBook);setSectionId(targetShelf);
    setView("pages");setTagFilter("");setQuery("");setShowLibrary(false);
    open(noteId,true);setTemplate(false);
  }
  function addPageSource(raw:string,title:string) {
    if(!note||readerMode)return false;
    let href=raw.trim();
    if(/^https?:/i.test(href)){
      try{
        const input=new URL(href);
        if((input.origin!==location.origin&&input.origin!=="https://elevate-u-one.vercel.app")||input.username||input.password)throw Error("other site");
        href=input.pathname+input.search;
      }catch{setNotice("Paste a course or resource page from ElevateU.");return false;}
    }
    const reference=notebookSourceReference(href,title);
    if(!reference){setNotice("Use an ElevateU course or resource page, not a download or file link.");return false;}
    const result:{kind:"saved"|"exists"|"full"|"missing"}={kind:"missing"};
    const saved=commit(state=>{
      const current=state.notes.find(item=>item.id===note.id&&!item.archivedAt);
      if(!current)return state;
      if(current.sources?.some(item=>item.href===reference.href)||notebookSourceReference(current.resource?.href)?.href===reference.href){result.kind="exists";return state;}
      if((current.sources?.length??0)>=NOTEBOOK_SOURCE_LIMIT){result.kind="full";return state;}
      result.kind="saved";
      return updateNotebookNote(state,current.id,{sources:withNotebookSource(current.sources,reference.href,reference.title)});
    });
    if(!saved||result.kind==="missing"){setNotice("Couldn’t save the resource link.");return false;}
    if(result.kind==="full"){setNotice("The reading list is full. Remove a link before adding another.");return false;}
    setNotice(result.kind==="exists"?"This resource is already linked.":"Added to this page’s reading list.");
    if(result.kind==="saved")requestAnimationFrame(()=>document.getElementById("notebook-reading-list")?.setAttribute("open",""));
    return true;
  }
  const handleReaderCitation=useEffectEvent((event:Event)=>{
    if(!(event instanceof CustomEvent)||typeof event.detail?.href!=="string"||typeof event.detail?.title!=="string")return;
    if(note&&!readerMode)addPageSource(event.detail.href,event.detail.title);
    else if(!note){
      const reference=notebookSourceReference(event.detail.href,event.detail.title);
      if(reference)newNote(reference.title,undefined,reference);
    }
  });
  useEffect(()=>{
    if(!revisionReader)return;
    window.addEventListener(notebookSourceEvent,handleReaderCitation);
    return ()=>window.removeEventListener(notebookSourceEvent,handleReaderCitation);
  },[revisionReader]);
  function finishCapture(){
    if(!pendingCapture)return;
    if(pendingCapture.paper)clearNotebookPaperCapture(pendingCapture.paper.id,scope);
    else clearNotebookStudyCapture(scope,pendingCapture.study.id);
    const waitingPaper=pendingCapture.paper?undefined:readNotebookPaperCapture(scope);
    const waitingStudy=pendingCapture.study?null:readNotebookStudyCapture(scope);
    setPendingCapture(waitingPaper?{paper:waitingPaper}:waitingStudy?{study:waitingStudy}:undefined);
    setCaptureShelf(undefined);
    const current=new URL(location.href);
    current.searchParams.delete("paperCapture");current.searchParams.delete("studyCapture");
    window.history.replaceState(null,"",current.pathname+current.search);
  }
  function saveCapture(){
    if(!pendingCapture)return;
    const paper=pendingCapture.paper,study=pendingCapture.study;
    const draft=paper??study!;
    const resource=paper?.source??study!.resource;
    const course=study?.subjectPath??notebookCourseFromResource(resource.href);
    const target=captureShelf??course;
    let id="",book:string|undefined,shelf:string|undefined,wasArchived=false;
    const saved=commit(current=>{
      const existing=current.notes.find(n=>n.captureId===draft.id);
      if(existing){wasArchived=existing.archivedAt!==null;id=existing.id;shelf=existing.sectionId;book=current.sections.find(s=>s.id===shelf)?.notebookId;return current;}
      const resolved=ensureNotebookSubjectShelf(current,target==="general"?undefined:subjects.find(s=>s.path===target)??target);
      if(!resolved.sectionId)return current;
      const added=createNotebookNote(resolved.state,resolved.sectionId,draft.title,resource);
      if(!added.id)return current;
      id=added.id;book=resolved.notebookId;shelf=resolved.sectionId;
      const content=study?.content??{type:"doc",content:[
        {type:"heading",attrs:{level:2},content:[{type:"text",text:"What I’ll work on next"}]},
        {type:"paragraph"},
      ]};
      return updateNotebookNote(added.state,id,{content,captureId:draft.id,...(paper?{paperWork:paper,tags:["paper attempt"]}:{tags:[study?.kind==="question"?"saved question":study?.kind==="correction"?"correction desk":"blurt"]})});
    });
    if(!saved||!id){setNotice("Couldn’t save this page. Your work is still waiting to be added.");return;}
    setBookId(book);setSectionId(shelf);setShowLibrary(false);setView(wasArchived?"trash":"pages");setQuery("");setTagFilter("");
    finishCapture();open(id);
    if(paper)setSurface({noteId:id,kind:"paper"});
    setNotice(wasArchived?"This copy is already in the trash. Restore it to keep editing.":"Saved to My Notebook.");
  }
  function rateReviewCard(noteId:string,cardId:string,rating:NotebookRecallRating){
    let changed=false;
    const when=Date.now();
    const saved=commit(current=>{
      const page=current.notes.find(item=>item.id===noteId&&item.archivedAt===null);
      const cards=page?.recall??[];
      const target=cards.find(card=>card.id===cardId&&card.dueAt<=when);
      if(!page||!target)return current;
      changed=true;
      return updateNotebookNote(current,page.id,{recall:cards.map(card=>card.id===target.id?rateNotebookRecall(card,rating,when):card)},when);
    });
    return saved&&changed;
  }
  function openToday(){
    let id:string|undefined, sectionKey:string|undefined, notebookKey:string|undefined, created=false;
    const saved=commit(s=>{
      const result=getOrCreateNotebookDay(s,localNotebookDay(new Date()));
      id=result.id;sectionKey=result.sectionId;
      notebookKey=result.state.sections.find(row=>row.id===sectionKey)?.notebookId;
      created=Boolean(result.created);return result.state;
    });
    if(!saved||!id){setNotice("Couldn’t open a daily note. Check notebook storage.");return;}
    setBookId(notebookKey);setSectionId(sectionKey);setView("pages");setTagFilter("");setQuery("");open(id,created);
  }
  function openExample(){
    let page:string|undefined, book:string|undefined, shelf:string|undefined;
    const saved=update(s=>{const result=addNotebookExample(s);page=result.id;book=result.bookId;shelf=result.sectionId;return result.state;},true);
    if(!page){setNotice("No room to add an example notebook.");return;}
    if(saved){setBookId(book);setSectionId(shelf);setView("pages");setQuery("");setTagFilter("");open(page);setNotice("Example notebook added. Feel free to edit the example pages.");}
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
  function closeDialog(){setDialog(undefined);setTemplate(false);setDeleteConfirm(undefined);setShowImport(false);setShowVersion(undefined);setGraph(false);setCollections(false);setSubPageParent(undefined);setSaveTemplate(undefined);setFindFiles(false);setOrganize(false);}
  function createSubPage(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(!subPageParent)return;
    const title=String(new FormData(e.currentTarget).get("title")??"").trim();
    if(!title)return;
    let id="";
    const ok=update(s=>{const newPage=createNotebookSubpage(s,subPageParent,title);id=newPage.id;return newPage.state;},true);
    if(!id){setNotice("Couldn’t add another subpage at this depth.");return;}
    if(ok){open(id,true);setView("pages");setQuery("");setTagFilter("");closeDialog();}
  }
  async function deleteEntirePage(id:string){
    let removed=false;
    const saved=commit(s=>{const next=deleteNotebookNote(s,id);removed=s!==next;return next;},{forgetPrevious:true});
    if(!saved||!removed){setNotice("The page could not be deleted. No attachments or boards were removed.");return;}
    let purged=true;
    try{await deleteNotebookAttachments(scope,id);}catch{purged=false;}
    purged=deleteNotebookDatabase(scope,id)&&purged;
    try{localStorage.removeItem(notebookWorkspaceCanvasKey(scope,id));localStorage.removeItem(handwritingKey(scope,id));}catch{purged=false;}
    closeDialog();navigate(undefined,true);
    setNotice(purged?"Page permanently deleted. Its subpages were not deleted.":"Page deleted, but some browser-only files or tools couldn’t be cleared.");
  }
  async function duplicateFullPage(){
    if(!note||readerMode||copyingPage)return;
    setCopyingPage(true);
    try{
      let id="";
      const saved=commit(current=>{
        const duplicated=duplicateNotebookNote(current,note.id);
        id=duplicated.id;
        if(!id)return current;
        const copy=duplicated.state.notes.find(n=>n.id===id);
        return copy?updateNotebookNote(duplicated.state,id,{content:retargetCopiedPdfLinks(copy.content,note.id,id)}):duplicated.state;
      });
      if(!saved||!id){setNotice("Couldn’t duplicate that page. The original is unchanged.");return;}
      const copies=await duplicateNotebookWorkspaceParts(scope,note.id,id);
      open(id);
      setNotice(copies.failures?"Page copied, but some files or tools could not be copied. The original is unchanged.":"Page copied with its local files and tools.");
    }finally{setCopyingPage(false);}
  }
  function citePdfText(quote:NotebookPdfQuote){
    if(!note||readerMode)return;
    let added=false;
    const saved=commit(current=>{
      const active=current.notes.find(page=>page.id===note.id);
      const body=active&&appendNotebookPdfQuote(active.content,note.id,quote);
      if(!body||!sanitizeNotebookContent(body))return current;
      added=true;
      return updateNotebookNote(current,note.id,{content:body});
    });
    if(saved&&added){setEditVersion(v=>v+1);setSurface({noteId:note.id,kind:"notes"});setNotice(`Quote added with a link back to PDF page ${quote.page}.`);}
    else setNotice("Couldn’t add that quote. The existing note is unchanged.");
  }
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
    if(!files.length||bundleWorking)return;
    if(files.length===1&&files[0].name.toLowerCase().endsWith(".elevateu")){
      setBundleWorking(true);
      try{
        const parsed=await readNotebookWorkspaceBundle(files[0]);
        if(!parsed.ok){setNotice(parsed.error);return;}
        let ids=new Map<string,string>(), books=new Map<string,string>(), problem:string|undefined;
        const saved=commit(current=>{const result=mergeNotebookBackup(current,parsed.state);ids=result.noteIds;books=result.bookIds;problem=result.error;return result.state;});
        if(!saved||problem){setNotice(problem??"Not enough browser storage. The workspace was not imported.");return;}
        const restored=await restoreNotebookWorkspaceParts(scope,parsed.parts,ids,parsed.collections,books);
        const extras=[restored.attachments&&`${restored.attachments} ${restored.attachments===1?"file":"files"}`,restored.boards&&`${restored.boards} ${restored.boards===1?"canvas":"canvases"}`,restored.databases&&`${restored.databases} ${restored.databases===1?"database":"databases"}`,restored.handwritings&&`${restored.handwritings} handwritten ${restored.handwritings===1?"page":"pages"}`,restored.collections&&`${restored.collections} ${restored.collections===1?"collection":"collections"}`].filter(Boolean).join(", ");
        setNotice(`Imported ${ids.size} pages${extras?", "+extras:""}. ${restored.failures?`${restored.failures} browser storage writes failed; keep your backup.`:"Existing pages are unchanged."}`);
      }catch{setNotice("The restore was interrupted. Existing pages were not overwritten. Keep this file so you can recover any missing items.");}finally{setBundleWorking(false);setShowImport(false);}
      return;
    }
    const sizeLimit=files.length===1&&/\.zip$/i.test(files[0].name)?16_000_000:files.length===1&&/\.json$/i.test(files[0].name)?notebookJsonBackupFileLimit:4_000_000;
    if(files.length>24||files.reduce((bytes,f)=>bytes+f.size,0)>sizeLimit){setNotice(`Choose up to 24 files, under ${sizeLimit/1_000_000} MB total.`);return;}
    try {
      const archives=files.filter(file=>/\.(?:json|zip)$/i.test(file.name));
      if(archives.length){
        if(files.length!==1){setNotice("Import one backup at a time, separately from Markdown pages.");return;}
        const file=archives[0];
        const result=/\.zip$/i.test(file.name)?await importNotebookZip(await file.arrayBuffer()):parseNotebookBackup(await file.text());
        if(!result.ok){setNotice(result.error);return;}
        let count=0;let problem:string|undefined;
        const saved=commit(s=>{const result2=mergeNotebookBackup(s,result.state);count=result2.imported.notes;problem=result2.error;return result2.state;});
        setNotice(problem??(saved?`Imported ${count} ${count===1?"page":"pages"}. Existing notebooks are unchanged.`:"The pages could not be imported. Existing notes are unchanged."));
      }else{
        const converted: {title:string;content:JSONContent}[]=[];
        for(const file of files){
          if(!/\.(?:md|markdown)$/i.test(file.name)){setNotice("Choose Markdown (.md) files or a JSON notebook backup.");return;}
          const result=importNotebookMarkdown(await file.text());
          if(!result.ok){setNotice(file.name+": "+result.error);return;}
          converted.push({title:result.title||file.name.replace(/\.(?:md|markdown)$/i,""),content:result.content});
        }
        if(section){
          let firstId="",allFit=true;
          const saved=commit(s=>{
            let next=s;
            for(const value of converted){
              const created=createNotebookNote(next,section.id,value.title);
              if(!created.id){allFit=false;return s;}
              firstId||=created.id;
              next=updateNotebookNote(created.state,created.id,{content:value.content});
            }
            return next;
          });
          if(allFit&&saved){setView("pages");setTagFilter("");setQuery("");open(firstId);setNotice(`Imported ${converted.length} Markdown ${converted.length===1?"page":"pages"} into ${section.title}.`);}
          else setNotice(allFit?"The pages could not be imported. Existing notes are unchanged.":"There isn’t room for all the pages. Import a smaller batch.");
        }else {setNotice("Choose a notebook section before importing multiple Markdown pages.");return;}
      }
      setShowImport(false);
    }catch{setNotice("Couldn’t read that file. Try a local Markdown page or notebook backup.");}
  }
  if(!state)return <section className="hub-card p-5"><h2 className="text-2xl font-bold">My Notebook</h2>{status.kind==="error"?<><p role="alert" className="mt-2 text-sm">{status.message}</p><button className="hub-soft mt-3 min-h-11" type="button" onClick={refresh}>Try again</button></>:<p role="status" className="mt-2 text-secondary">Opening your notebook…</p>}</section>;

  async function exportWorkspace(){
    setBundleWorking(true);
    try{
      if(!state||!flush())throw Error("Finish saving any pending edits before exporting the workspace.");
      const archive=await collectNotebookWorkspaceBundle(scope,state);
      makeFile(archive,"elevateu-workspace.elevateu","application/octet-stream");
      setNotice("Downloaded a private workspace backup.");
    }catch(error){setNotice(error instanceof Error?error.message:"Couldn’t export this workspace.");}
    finally{setBundleWorking(false);setShowImport(false);}
  }
  const captureCourse=pendingCapture?.study?.subjectPath??notebookCourseFromResource(pendingCapture?.paper?.source.href);
  const captureTarget=captureShelf??captureCourse??"general";
  const besidePrimary=note?.resource?notebookReadBesideHref(note.resource.href,note.id):undefined;
  const knownCaptureSubject=shelfList.some(s=>s.key===captureCourse);
  const visibleSurfaces=note?.paperWork?[["paper","Paper work"] as const,...surfaces]:surfaces;
  const linked=note?notebookNoteLinks(state,note.id):[];
  const backlinks=note?notebookBacklinks(state,note.id):[];
  const sourceDisabled=Boolean(note?.resource);
  const currentTitle=note?.title??"";
  const selectedVersion=note?.versions?.find(v=>v.id===showVersion);
  const activePaper=paperReference?.noteId===note?.id ? paperReference?.source : undefined;
  const showPaper=Boolean(activePaper&&(!revisionReader||referenceKind==="paper"));
  const hasCompanion=Boolean(activePaper||revisionReader);
  const companionOpen=hasCompanion&&!hideReference&&pageSurface==="notes"&&!overview&&Boolean(note);
  function showPaperBeside(next:Source){
    if(!note||!correctionPaperTarget(next.href))return;
    setPaperReference({noteId:note.id,source:next});setReferenceKind("paper");
    setHideReference(false);setReferenceFocus("resource");setSurface({noteId:note.id,kind:"notes"});
    requestAnimationFrame(()=>revisionDock.current?.focus({preventScroll:true}));
  }
  const referencePanel=hasCompanion&&<section ref={revisionDock} id="notebook-desk-resource" tabIndex={-1} data-companion-pane="resource" className={deskStyles.library+" "+deskStyles.reference} aria-label="Study resource">
    <div className={deskStyles.shelfButtons}>
      <button type="button" aria-expanded={!hideReference} onClick={()=>setHideReference(!hideReference)}>{hideReference?"Show resource":"Hide resource"}</button>
      {note&&pageSurface==="notes"&&<button type="button" onClick={()=>{setReferenceFocus("notes");requestAnimationFrame(()=>editorHost.current?.querySelector<HTMLElement>('[contenteditable="true"]')?.focus());}}>Back to writing</button>}
      {!note&&revisionCourse&&<button type="button" onClick={()=>newNote("Revision notes",undefined,{href:source?.href??revisionCourse+"/revision-notes",title:"Revision Notes"})}>Take a note</button>}
      {activePaper&&revisionReader&&<button type="button" onClick={()=>setReferenceKind(showPaper?"revision":"paper")}>{showPaper?"Show revision notes":"Show question paper"}</button>}
      {showPaper?<button type="button" onClick={()=>{setPaperReference(undefined);setReferenceKind("revision");setReferenceFocus("notes");}}>Close paper</button>:<Link href={notebookHref(note?.id)} prefetch={false} scroll={false}>Close reader</Link>}
    </div>
    {revisionReader&&<div hidden={hideReference||showPaper}>{revisionReader}</div>}
    {activePaper&&<div hidden={hideReference||!showPaper}><NotebookPaperReader scope={scope} source={activePaper} onSave={addPageSource}/></div>}
  </section>;
  return <section className={styles.workspace} aria-label="My Notebook" data-focus={focus} data-companion={companionOpen}>
    <header className={styles.heading}>
      <div className={styles.emblem}><NotebookPen size={25} aria-hidden="true"/></div>
      <div className={styles.headingCopy}><h2>My Notebook</h2><p>On My Desk · Saved on this device by default</p></div>
      <div className={styles.topActions}>
        <button type="button" className={styles.command} onClick={()=>newNote()}><Plus size={16} aria-hidden="true"/> New page</button>
        <button type="button" className={styles.smallButton} onClick={()=>setQuick(true)} title="Quick switcher (Ctrl or Command + K outside the editor)"><Search size={16} aria-hidden="true"/> Find a page</button>
        <button type="button" className={styles.iconButton} onClick={()=>setShowHelp(true)} aria-label="Notebook help" title="Notebook help"><CircleHelp size={18} aria-hidden="true"/></button>
        <div className={styles.desktopActions}>
          <button type="button" className={styles.smallButton} onClick={()=>setTemplate(true)}><FilePlus2 size={16} aria-hidden="true"/> Templates</button>
          <button type="button" className={styles.smallButton} onClick={()=>setGraph(true)}><Network size={16} aria-hidden="true"/> Note map</button>
          <button type="button" className={styles.smallButton} onClick={openToday}><CalendarDays size={16} aria-hidden="true"/> Today’s note</button>
        </div>
        <details className={styles.mobileActions} ref={moreTools}>
          <summary className={styles.smallButton}>More <ChevronDown size={15} aria-hidden="true"/></summary>
          <div className={styles.actionsMenu}>
            <button type="button" className={styles.smallButton} onClick={()=>{if(moreTools.current)moreTools.current.open=false;setTemplate(true);}}><FilePlus2 size={16} aria-hidden="true"/> Templates</button>
            <button type="button" className={styles.smallButton} onClick={()=>{if(moreTools.current)moreTools.current.open=false;setGraph(true);}}><Network size={16} aria-hidden="true"/> Note map</button>
            <button type="button" className={styles.smallButton} onClick={()=>{if(moreTools.current)moreTools.current.open=false;openToday();}}><CalendarDays size={16} aria-hidden="true"/> Today’s note</button>
          </div>
        </details>
      </div>
    </header>
    <div className={styles.backupCue}><p>Keep a copy of your own writing and work. Reading references are saved as links, not Library files.</p><button type="button" className={styles.smallButton} onClick={()=>setShowImport(true)}><Download size={16} aria-hidden="true"/> Back up my work</button></div>
    {scope!=="visitor"&&<NotebookPrivateSync scope={scope} flush={flush} refresh={refresh}/>}
    {pendingCapture&&<section className={deskStyles.capture} aria-label="Add this work to My Notebook">
      <h3>{pendingCapture.paper?"Save your paper work":pendingCapture.study.kind==="question"?"Save a question reference":pendingCapture.study.kind==="correction"?"Save to Correction Desk":"Save this Blurt"}</h3>
      <p>{pendingCapture.paper?.title??pendingCapture.study?.title}</p>
      <small>{pendingCapture.paper?"Your answers and any annotations are included. The original paper stays in the Library.":pendingCapture.study.kind==="question"?"The page links to the exact question. No exam content is copied.":pendingCapture.study.kind==="correction"?"Your answers and reflection sit side by side, with a link to the original question. No exam content is copied.":"Only what you wrote and your session details are included."}</small>
      <label>Save to<select aria-label="Save to shelf" value={captureTarget} onChange={e=>setCaptureShelf(e.target.value)}>
        {shelfList.map(s=><option key={s.key} value={s.key}>{s.title}</option>)}
        {captureCourse&&!knownCaptureSubject&&<option value={captureCourse}>This resource’s subject</option>}
      </select></label>
      <div className={deskStyles.shelfButtons}><button className={deskStyles.save} type="button" onClick={saveCapture}>Save to My Notebook</button><button type="button" onClick={finishCapture}>Don’t add to Notebook</button></div>
    </section>}
    {source&&<div className={styles.sourceBanner}><BookOpenText size={18} aria-hidden="true"/><div><strong>Notes for {source.title}</strong><p>{sourceMatch?"You already have a page linked to this resource.":"Start a page with a link back to this resource."}</p></div><button type="button" className={styles.smallButton} onClick={()=>sourceMatch?open(sourceMatch.id,false,true):newNote(source.title,undefined,source)}>{sourceMatch?"Open existing note":"Create linked note"}</button></div>}
    {status.kind==="error"&&<div role="alert" className={styles.alert}>{status.message} <button className={styles.smallButton} type="button" onClick={()=>flush()}>Retry save</button><button className={styles.smallButton} type="button" onClick={()=>makeFile(exportNotebookBackup(state,undefined,false),"elevateu-notebook-recovery.json","application/json")}>Save a recovery copy</button><button className={styles.smallButton} type="button" onClick={()=>{setShowVersion("reload");}}>Resolve save issue</button></div>}
    {unsavedContent&&<div role="alert" className={styles.alert}>An edit was too large or included unsupported content. The previous copy is unchanged. <button className={styles.smallButton} type="button" onClick={()=>makeFile(unsavedContent.text,"elevateu-unsaved-note.txt","text/plain;charset=utf-8")}>Save unsaved text</button></div>}
    {status.kind==="recovered"&&<div role="status" className={styles.alert}>Restored the most recent readable local copy. Export a backup before making more changes.</div>}
    {notice&&<p role="status" className={styles.notice}><span>{notice}</span><button className={styles.iconButton} type="button" aria-label="Dismiss notice" onClick={()=>setNotice("")}><X size={15} aria-hidden="true"/></button></p>}
    {!focus&&<div className={styles.mobileControls}>
      <button type="button" className={styles.smallButton} onClick={()=>setShowNav(!showNav)} aria-expanded={showNav}><Files size={16} aria-hidden="true"/>{showNav?"Close notebooks":"Notebooks and search"}</button>
      {note&&<button type="button" className={styles.smallButton} onClick={()=>setShowDetails(!showDetails)} aria-expanded={showDetails}><CircleHelp size={16} aria-hidden="true"/>{showDetails?"Close page tools":"Page tools"}</button>}
    </div>}
    <div className={styles.panes}>
      {!focus&&<aside ref={shelfNav} className={styles.shelf} aria-label="Notebooks and pages" data-open={showNav}>
        <button type="button" className={styles.overviewLink} aria-current={overview?"page":undefined} onClick={()=>{if(!flush())return;setOverviewAt(Date.now());setOverview(true);setShowNav(false);}}><NotebookPen size={16} aria-hidden="true"/> Notebook overview</button>
        <NotebookDeskShelves shelves={shelfList} current={section?.id} onChoose={chooseShelf}/>
        <button type="button" className={styles.overviewLink} aria-expanded={showLibrary} onClick={()=>showLibraryPanel(!showLibrary)}><LibraryBig size={16} aria-hidden="true"/> Library links</button>
        <button type="button" className={styles.overviewLink} onClick={()=>setCollections(true)}><Files size={16} aria-hidden="true"/> Collections</button>
        <button type="button" className={styles.overviewLink} aria-pressed={!overview&&view==="pages"&&tagFilter==="correction desk"&&searchAll}
          onClick={()=>{if(!flush())return;setShowLibrary(false);setOverview(false);setView("pages");setQuery("");setSearchAll(true);setTagFilter("correction desk");navigate(undefined,true);}}>
          <NotebookPen size={16} aria-hidden="true"/> Correction Desk
        </button>
        <form className={styles.search} onSubmit={e=>e.preventDefault()}><Search size={17} aria-hidden="true"/><input ref={search} type="search" aria-label="Search all notes" placeholder="Find a note…" value={query} onChange={e=>setQuery(e.target.value)}/></form>
        <div className={deskStyles.shelfButtons}><button type="button" onClick={()=>setFindFiles(true)}>Find files</button><button type="button" onClick={()=>setOrganize(true)}>Organise</button></div>
        {query&&<small className={styles.searchHint}>Try #tags, “quoted phrases”, has:cards or is:daily.</small>}
        <div role="group" aria-label="Notebook views" className={styles.tabs}>{(["pages","starred","trash"] as const).map(v=><button key={v} type="button" aria-pressed={view===v} onClick={()=>{if(!flush())return;setOverview(false);setView(v);setQuery("");setTagFilter("");navigate(undefined,true);}}>{v==="pages"?"Pages":v==="starred"?"Starred":"Trash"}</button>)}</div>
        {view==="pages"&&<div className={styles.selectShelf}>
          <div className={styles.labelRow}><label htmlFor="notebook-book">Notebook</label><button type="button" className={styles.iconButton} aria-label="New notebook" title="New notebook" onClick={()=>setDialog("notebook")}><Plus size={16} aria-hidden="true"/></button></div>
          <select id="notebook-book" value={activeBook?.id??""} onChange={e=>{if(!flush())return;setOverview(false);setBookId(e.target.value);setSectionId(undefined);navigate(undefined,true);}}>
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
        {!listing.length&&tagFilter==="correction desk"&&<p className={styles.searchHint}>No corrections yet. Save one from a Question Bank scorecard.</p>}
        <NotebookPageTree pages={listing} active={note?.id} openPage={id=>open(id,false,Boolean(query||tagFilter))} flat={Boolean(query||tagFilter||view!=="pages")} context={JSON.stringify([section?.id,view,query,tagFilter,searchAll])}
          snippet={n=>query?textOnly(n.content).trim().slice(0,75)||headingDate(n.updatedAt):headingDate(n.updatedAt)}/>
        {listing.length===0&&<p className={styles.emptyList}>{query?"No matching pages. Try a shorter search.":view==="starred"?"Star a page to keep it here.":view==="trash"?"Your trash is empty.":"No pages in this section yet."}</p>}
        {linkedElsewhere.length>0&&<details className={deskStyles.linkedElsewhere}><summary>{linkedElsewhere.length} linked {linkedElsewhere.length===1?"page":"pages"} filed elsewhere</summary>
          <ul>{linkedElsewhere.slice(0,8).map(page=><li key={page.id}><button type="button" onClick={()=>open(page.id,false,true)}>{page.title}</button></li>)}</ul>
          {linkedElsewhere.length>8&&<small>Showing the eight most recently edited.</small>}
        </details>}
        <div className={styles.shelfFooter}><button type="button" className={styles.smallButton} onClick={()=>setShowImport(true)}>Import or export</button></div>
      </aside>}
      <article className={styles.page} aria-label="Open notebook page">
        {showLibrary&&<div ref={libraryPanel} tabIndex={-1} className={deskStyles.libraryDock}><NotebookLibrary shelves={shelfList} course={libraryCourse||assignedCourse} onChoose={setLibraryCourse} onWrite={(title,resource)=>newNote(title,undefined,resource)} onAddSource={note&&!readerMode?addPageSource:undefined} onClose={()=>showLibraryPanel(false)} revisionLink={path=><Link href={notebookRevisionHref({coursePath:path,noteId:note?.id,sourceLabel:"Revision Notes"})} prefetch={false}>Read beside notes</Link>}/></div>}
        {(!note||pageSurface!=="notes"||overview)&&referencePanel}
        {overview?<div className={styles.overview}>
          <h3>{allActive.length?"Back at your desk":"Open your notebook"}</h3><p>{allActive.length?"Pick up where you left off or open a shelf.":"Start with a blank page or try an example. Your writing stays in this browser."}</p>
          <div className={styles.overviewStats}><span><strong>{state.notebooks.length}</strong> notebooks</span><span><strong>{allActive.length}</strong> active pages</span><span><strong>{allActive.filter(p=>p.favorite).length}</strong> starred</span></div>
          <div className={styles.topActions}><button type="button" className={styles.command} onClick={openToday}><CalendarDays size={16} aria-hidden="true"/> Today’s note</button><button type="button" className={styles.smallButton} onClick={()=>setCollections(true)}>Open collections</button></div>
          <div className={deskStyles.quickShelves} aria-label="Jump to a shelf">
            {shelfList.slice(0,7).map(shelf=><button type="button" key={shelf.key} onClick={()=>chooseShelf(shelf)}>
              <BookOpenText size={18} aria-hidden="true"/><span>{shelf.kind==="general"?"General":shelf.subject?.name}<small>{shelf.kind==="general"?"Notes without a subject":shelf.subject?.board+" · "+shelf.subject?.level}</small></span><strong aria-label={shelf.noteCount+" pages"}>{shelf.noteCount}</strong>
            </button>)}
            {shelfList.length>7&&<button type="button" onClick={()=>{setShowNav(true);requestAnimationFrame(()=>shelfNav.current?.querySelector<HTMLSelectElement>("nav select")?.focus());}}><Files size={18} aria-hidden="true"/> All shelves</button>}
          </div>
          {!allActive.length&&<button type="button" className={styles.smallButton} onClick={openExample}>Try an example notebook</button>}
          <h4>Continue writing</h4>{recentNotes.length?<ul className={styles.referenceList}>{recentNotes.slice(0,6).map(id=>allActive.find(p=>p.id===id)).map(p=>p&&<li key={p.id}><button type="button" onClick={()=>open(p.id,false,true)}>{p.title}</button></li>)}</ul>:<p>No active pages yet.</p>}
          <div className={deskStyles.overviewReview}><h4>Review due</h4><Link href="/flashcards">Open Flashcards</Link><button type="button" className={styles.smallButton} onClick={()=>setShowReview(true)}><RotateCcw size={16} aria-hidden="true"/> Review due cards</button></div>{allActive.some(n=>n.recall?.some(c=>!c.suspended&&c.dueAt<=overviewAt))?<ul className={styles.referenceList}>{allActive.filter(n=>n.recall?.some(c=>!c.suspended&&c.dueAt<=overviewAt)).slice(0,8).map(p=><li key={p.id}><button type="button" onClick={()=>{open(p.id,false,true);setSurface({noteId:p.id,kind:"recall"});}}>{p.title} · {p.recall?.filter(c=>!c.suspended&&c.dueAt<=overviewAt).length} due</button></li>)}</ul>:<p>No study cards due. Add a few cards from any page to get started.</p>}
        </div>:note?<><div className={styles.pageMeta}>
          <span className={styles.breadcrumb}>{state.notebooks.find(b=>b.id===state.sections.find(s=>s.id===note.sectionId)?.notebookId)?.title}<ChevronRight size={13} aria-hidden="true"/>{state.sections.find(s=>s.id===note.sectionId)?.title}{ancestors.map(parent=><span className={styles.ancestor} key={parent.id}><ChevronRight size={13} aria-hidden="true"/><button type="button" onClick={()=>open(parent.id,false,true)}>{parent.title}</button></span>)}</span>
          <div className={styles.pageActions}>
            {!readerMode&&<button type="button" className={styles.iconButton} aria-pressed={note.favorite} aria-label={note.favorite?"Remove star":"Star this page"} title={note.favorite?"Remove star":"Star this page"} onClick={()=>edit({favorite:!note.favorite},true)}><Star size={18} fill={note.favorite?"currentColor":"none"} aria-hidden="true"/></button>}
            <button type="button" className={styles.iconButton} aria-pressed={focus} aria-label={focus?"Exit focus view":"Focus view"} title={focus?"Exit focus view":"Focus view"} onClick={()=>setFocus(!focus)}>{focus?<Minimize2 size={18} aria-hidden="true"/>:<Maximize2 size={18} aria-hidden="true"/>}</button>
          </div>
        </div>
        <div className={styles.pageTitle}>
          <input key={note.id+":"+currentTitle} ref={titleInput} className={styles.title} aria-label="Page title" maxLength={140} defaultValue={currentTitle} readOnly={readerMode} onBlur={e=>{const title=e.currentTarget.value.trim()||"Untitled note";if(title!==currentTitle)edit({title},true);else e.currentTarget.value=currentTitle;}} onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();e.currentTarget.blur();editorHost.current?.querySelector<HTMLElement>('[contenteditable="true"]')?.focus();}}}/>
          <span className={styles.saveStatus} role="status">{readerMode?"In trash":unsavedContent?.id===note.id?"Some edits aren’t saved":status.kind==="dirty"?"Saving…":status.kind==="error"?"Not saved":"Saved on this browser"}</span>
        </div>
        {readerMode?<div className={styles.sourceBanner}><Trash2 size={17} aria-hidden="true"/><div><strong>This page is in the trash</strong><p>Restore it to edit again.</p></div><button type="button" className={styles.smallButton} onClick={()=>{update(s=>restoreNotebookNote(s,note.id),true);setView("pages");}}>Restore</button><button type="button" className={styles.smallButton} onClick={()=>setDeleteConfirm(note.id)}>Delete permanently</button></div>:note.resource&&<div className={deskStyles.shelfButtons}><Link className={styles.resource} href={note.resource.href} prefetch={false}><Link2 size={15} aria-hidden="true"/> {note.resource.title}</Link>
          {besidePrimary&&!revisionReader&&<Link href={besidePrimary} prefetch={false}>Read beside this page</Link>}
          {correctionPaperTarget(note.resource.href)&&<button type="button" onClick={()=>showPaperBeside(note.resource!)}>Read paper beside my notes</button>}
        </div>}
        {!readerMode&&<NotebookSourceList key={note.id} noteId={note.id} sources={note.sources??[]} onAdd={addPageSource} onRemove={href=>edit({sources:(note.sources??[]).filter(item=>item.href!==href)},true)} onBrowse={()=>showLibraryPanel()} onReadPaper={showPaperBeside}/>}
        {!readerMode&&<label className={styles.surfacePicker}>On this page
          <select aria-label="Page surface" value={pageSurface} onChange={e=>setSurface({noteId:note.id,kind:e.target.value as Surface})}>
            {visibleSurfaces.map(([kind,label])=><option key={kind} value={kind}>{label}</option>)}
          </select>
        </label>}
        {!readerMode&&<div className={styles.paperTabs} role="group" aria-label="Page surface">
          {visibleSurfaces.map(([kind,label])=><button key={kind} type="button" aria-pressed={pageSurface===kind} onClick={()=>setSurface({noteId:note.id,kind})}>{label}{kind==="ink"&&note.ink?.length?" · ink":""}</button>)}
        </div>}
        {pageSurface==="notes"&&hasCompanion&&hideReference&&<button className={styles.smallButton} type="button" onClick={()=>{setHideReference(false);setReferenceFocus("resource");requestAnimationFrame(()=>revisionDock.current?.focus());}}>Show resource</button>}
        {companionOpen&&<div className={styles.companionSwitch} role="group" aria-label="Notebook reading layout">
          <button type="button" className={styles.smallButton} aria-pressed={referenceFocus==="resource"} aria-controls="notebook-desk-resource" onClick={()=>setReferenceFocus("resource")}>Resource</button>
          <button type="button" className={styles.smallButton} aria-pressed={referenceFocus==="notes"} aria-controls="notebook-desk-notes" onClick={()=>setReferenceFocus("notes")}>My notes</button>
        </div>}
        {pageSurface==="paper"&&note.paperWork&&correctionPaperTarget(note.paperWork.source.href)&&<button type="button" className={styles.smallButton} onClick={()=>showPaperBeside(note.paperWork!.source)}>Read paper beside my notes</button>}
        {pageSurface==="paper"&&note.paperWork&&<NotebookPaperWork key={note.id+":"+note.paperWork.id} scope={scope} work={note.paperWork} corrections={note.paperCorrections} onSaveCorrections={value=>commit(current=>updateNotebookNote(current,note.id,{paperCorrections:value}))}/>}
        <div className={styles.pageWorkArea} data-split={Boolean((comparing||companionOpen)&&pageSurface==="notes")} data-reading={companionOpen?referenceFocus:undefined}>
          <div ref={editorHost} id="notebook-desk-notes" data-companion-pane="notes" className={styles.editorArea} hidden={pageSurface!=="notes"}><NotebookEditor key={note.id} noteId={note.id} content={note.content} editable={!readerMode} contentVersion={editVersion+":"+externalVersion} onChange={content=>edit({content})} onWikiLink={(id,href)=>open(id,false,true,href)} onRecallSelection={text=>{setRecallDraft(prior=>({noteId:note.id,text,sequence:(prior?.sequence??0)+1}));setSurface({noteId:note.id,kind:"recall"});}} knownNotes={allActive.map(({id,title})=>({id,title}))}/></div>
          {pageSurface==="notes"&&referencePanel}
          {comparing&&!hasCompanion&&pageSurface==="notes"&&<section className={styles.compare} aria-label="Reference page"><header><h3>{comparing.title}</h3><button type="button" className={styles.iconButton} aria-label="Close reference page" onClick={()=>setCompare(undefined)}><X size={15} aria-hidden="true"/></button></header><NotebookEditor key={"reference:"+comparing.id} noteId={comparing.id} content={comparing.content} contentVersion={comparing.updatedAt} editable={false} onChange={()=>{}} onWikiLink={(id,href)=>open(id,false,true,href)}/></section>}
        </div>
        {pageSurface==="ink"&&<NotebookInk key={note.id+":"+externalVersion} strokes={note.ink??[]} disabled={readerMode} onChange={ink=>edit({ink},true)}/>}
        {pageSurface==="attachments"&&!readerMode&&<NotebookAttachments key={scope+":"+note.id+":"+citationVersion} scope={scope} noteId={note.id} onQuote={citePdfText}/>}
        {pageSurface==="canvas"&&!readerMode&&<NotebookCanvas key={scope+":"+note.id} storageKey={notebookWorkspaceCanvasKey(scope,note.id)} notes={allActive} onOpenNote={id=>open(id,false,true)} onCreateNote={(title,body)=>{let id="";const saved=commit(current=>{const result=createNotebookNote(current,note.sectionId,title);id=result.id;return id?updateNotebookNote(result.state,id,{content:{type:"doc",content:body.split(/\r?\n/).map(line=>line?{type:"paragraph",content:[{type:"text",text:line}]}:{type:"paragraph"})}}):current;});return saved&&id?id:undefined;}}/>}
        {pageSurface==="database"&&!readerMode&&<NotebookDatabase key={scope+":"+note.id} scope={scope} noteId={note.id} subjects={subjects.map(s=>s.name)} notes={allActive} onOpenNote={id=>open(id,false,true)}/>}
        {pageSurface==="reader"&&<NotebookReader key={note.id+":"+scope} scope={scope} title={note.title} content={note.content}/>}
        {pageSurface==="recall"&&!readerMode&&<Link className={styles.smallButton} href={"/flashcards?note="+encodeURIComponent(note.id)}>Make an original flashcard from this note</Link>}
        {pageSurface==="recall"&&!readerMode&&<NotebookRecall key={note.id+":"+(recallDraft?.noteId===note.id?recallDraft.sequence:0)} cards={note.recall??[]} onChange={recall=>edit({recall},true)} sourceText={JSONContentToLines(note.content)} draftAnswer={recallDraft?.noteId===note.id?recallDraft.text:undefined} onClearDraft={()=>setRecallDraft(undefined)}/>}
        {!readerMode&&<footer className={styles.pageFooter}><NotebookPlanReview key={note.id} scope={scope} noteId={note.id}/><span>Edited {headingDate(note.updatedAt)}</span></footer>}
        </>:<div className={styles.emptyPage}><div className={styles.emblem}><NotebookPen size={28} aria-hidden="true"/></div><h3>{selected?"This page isn’t available":view==="trash"?"Nothing to restore":"A page for whatever you’re studying"}</h3><p>{selected?"It may be in a different browser or account. Choose a page from your notebooks.":view==="trash"?"Deleted pages will appear here.":"Start blank or use a template for a lesson, past paper or worked example."}</p>{view!=="trash"&&<div className={styles.topActions}><button type="button" className={styles.command} onClick={()=>newNote()}>New blank page</button><button type="button" className={styles.smallButton} onClick={()=>setTemplate(true)}>Browse templates</button><button type="button" className={styles.smallButton} onClick={openExample}>Try an example notebook</button></div>}</div>}
      </article>
      {!focus&&note&&!readerMode&&<aside className={styles.inspector} aria-label="Notebook page tools" data-open={showDetails}>
        <div role="group" aria-label="Page tool" className={styles.tabs}>{(["outline","links","details","history"] as const).map(v=><button key={v} type="button" aria-pressed={detail===v} onClick={()=>setDetail(v)}>{v[0].toUpperCase()+v.slice(1)}</button>)}</div>
        {detail==="outline"&&<NotebookOutline content={note.content} onJump={h=>{
          setSurface({noteId:note.id,kind:"notes"});
          requestAnimationFrame(()=>{const target=editorHost.current?.querySelector('[contenteditable]')?.querySelectorAll<HTMLElement>("h1,h2,h3,h4,h5,h6")[h.index];
          if(target){revealNotebookToggleAncestors(target);requestAnimationFrame(()=>{target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:"start"});});}});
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
          <button type="button" className={styles.smallButton} onClick={()=>setSaveTemplate(note.id)}><Files size={14} aria-hidden="true"/> Save as a template</button>
          <button type="button" className={styles.smallButton} onClick={()=>setSubPageParent(note.id)}><FilePlus2 size={14} aria-hidden="true"/> New subpage</button>
          <label className={styles.move}>Parent page<select value={note.parentId??""} onChange={e=>{
            const value=e.target.value||undefined;
            let changed=false;
            const saved=update(s=>{const next=reparentNotebookNote(s,note.id,value);changed=next!==s;return next;},true);
            if(changed&&saved&&value){const parent=state.notes.find(n=>n.id===value);const target=state.sections.find(section=>section.id===parent?.sectionId);setBookId(target?.notebookId);setSectionId(target?.id);}
            if(!changed&&value!==note.parentId)setNotice("This page can’t be moved under that parent.");
          }}><option value="">Top-level page</option>{allActive.filter(n=>n.id!==note.id&&!notebookParentChain(state,n.id).some(p=>p.id===note.id)).map(n=><option key={n.id} value={n.id}>{n.title}</option>)}</select></label>
          <label className={styles.move}>Reference beside this page<select value={compare??""} onChange={e=>{setCompare(e.target.value||undefined);setSurface({noteId:note.id,kind:"notes"});}}><option value="">None</option>{allActive.filter(n=>n.id!==note.id).map(n=><option key={n.id} value={n.id}>{n.title}</option>)}</select></label>
          <form className={styles.tags} onSubmit={e=>{e.preventDefault();const input=e.currentTarget.elements.namedItem("tag") as HTMLInputElement;const tag=input.value.trim().replace(/^#+/,"");if(tag&&!note.tags.includes(tag))edit({tags:[...note.tags,tag]},true);input.value="";}}><input aria-label="New tag" name="tag" placeholder="Add tag" maxLength={32}/><button className={styles.iconButton} type="submit" aria-label="Add tag"><Plus size={16} aria-hidden="true"/></button></form>
          <ul className={styles.tagChips}>{note.tags.map(t=><li key={t}><button type="button" onClick={()=>edit({tags:note.tags.filter(x=>x!==t)},true)} aria-label={`Remove tag ${t}`}>#{t}<X size={13} aria-hidden="true"/></button></li>)}</ul>
          <label className={styles.move}>Move to section<select value={note.sectionId} onChange={e=>{const id=e.target.value;update(s=>moveNotebookNote(s,note.id,id),true);setBookId(state.sections.find(x=>x.id===id)?.notebookId);setSectionId(id);}}>{state.notebooks.map(b=><optgroup key={b.id} label={b.title}>{state.sections.filter(s=>s.notebookId===b.id).map(s=><option key={s.id} value={s.id}>{s.title}</option>)}</optgroup>)}</select></label>
          {!sourceDisabled&&source&&<button type="button" className={styles.smallButton} onClick={()=>edit({resource:source},true)}>Attach current resource</button>}
          <button type="button" className={styles.smallButton} onClick={async()=>{try{await navigator.clipboard.writeText(location.origin+notebookHref(note.id));setNotice("Copied a link for this browser. It doesn’t share the note.");}catch{setNotice("Select this page’s address in your browser to copy it.");}}}><Link2 size={14} aria-hidden="true"/> Copy local link</button>
          <button type="button" className={styles.smallButton} disabled={copyingPage} onClick={()=>void duplicateFullPage()}><Files size={14} aria-hidden="true"/> {copyingPage?"Copying page…":"Duplicate page and files"}</button>
          <button type="button" className={styles.smallButton} onClick={()=>makeFile(exportNotebookMarkdown(note,state),filename(note.title),"text/markdown;charset=utf-8")}><Download size={14} aria-hidden="true"/> Export Markdown</button>
          <button type="button" className={styles.smallButton} onClick={()=>window.print()}>Print this page</button>
          <button type="button" className={styles.smallButton} onClick={()=>{const target={id:note.id,title:note.title};if(!window.confirm(`Move “${target.title}” and its subpages to Trash? You can restore them later.`))return;let changed=false;const saved=commit(s=>{const next=trashVisibleNotebookNote(s,target);changed=s!==next;return next;});if(saved&&changed){setView("trash");setNotice(`Moved “${target.title}” to Trash.`);}else if(saved)setNotice("That page changed in another tab. Review it before trying again.");}}><Trash2 size={14} aria-hidden="true"/> Move to trash</button>
        </div>}
      </aside>}
    </div>
    {quick&&<NotebookQuickSwitcher state={state} recentNoteIds={recentNotes} onOpenNote={id=>open(id,false,true)} onClose={()=>setQuick(false)}/>}
    {showReview&&<NotebookReviewQueue notes={allActive} onRate={rateReviewCard} onClose={()=>{setShowReview(false);setOverviewAt(Date.now());}}
      filters={shelfList.map(shelf=>({id:shelf.key,label:shelf.title,noteIds:allActive.filter(item=>
        item.sectionId===shelf.sectionId||shelf.kind==="subject"&&notebookNoteCourses(item).includes(shelf.key)).map(item=>item.id)}))}
      onOpenNote={id=>open(id,false,true)}/>}
    {showHelp&&<NotebookHelp onClose={()=>setShowHelp(false)}
      onGeneral={()=>{chooseShelf(shelfList[0]);requestAnimationFrame(()=>document.querySelector<HTMLButtonElement>('button[aria-label="Notebook help"]')?.focus());}}
      onSubjects={()=>{setFocus(false);setShowNav(true);requestAnimationFrame(()=>(shelfNav.current?.querySelector<HTMLSelectElement>('nav select')??search.current)?.focus());}}
      onTemplates={()=>setTemplate(true)} onQuickSwitch={()=>setQuick(true)}/>}
    <dialog ref={drawer} data-wide={graph||collections||organize||findFiles} className={styles.dialog} onCancel={event=>{if(bundleWorking)event.preventDefault();else closeDialog();}} aria-labelledby="notebook-dialog-title">
      {notice&&(showImport||deleteConfirm||saveTemplate)&&<p role="status" className={styles.notice}>{notice}</p>}
      {findFiles&&<><header className={styles.dialogHeading}><h2 id="notebook-dialog-title">Find files</h2><button type="button" className={styles.iconButton} aria-label="Close file finder" onClick={closeDialog}><X size={16} aria-hidden="true"/></button></header><NotebookAssetFinder scope={scope} notes={allActive} onOpen={(id,file,page)=>{closeDialog();open(id,false,true,notebookPdfNoteHref(id,file,page??1)??undefined);}}/></>}
      {organize&&<><header className={styles.dialogHeading}><h2 id="notebook-dialog-title">Organise notebooks</h2><button type="button" className={styles.iconButton} aria-label="Close organiser" onClick={closeDialog}><X size={16} aria-hidden="true"/></button></header><NotebookOrganization state={state} onChange={commit} initialNotebookId={activeBook?.id} initialSectionId={section?.id} initialNoteId={note?.id} onOpenNote={id=>{closeDialog();open(id,false,true);}}/></>}
      {collections&&<><header className={styles.dialogHeading}><h2 id="notebook-dialog-title">Collections</h2><button type="button" className={styles.iconButton} aria-label="Close collections" onClick={closeDialog}><X size={16} aria-hidden="true"/></button></header><NotebookCollections state={state} scope={scope} subjects={subjects} onOpenNote={id=>{closeDialog();open(id,false,true);}}/></>}
      {graph&&<><header className={styles.dialogHeading}><h2 id="notebook-dialog-title">Note map</h2><button type="button" className={styles.iconButton} aria-label="Close note map" onClick={closeDialog}><X size={16} aria-hidden="true"/></button></header><NotebookGraph state={state} noteId={note?.id} onOpenNote={id=>{closeDialog();open(id,false,true);}}/></>}
      {subPageParent&&<form onSubmit={createSubPage}><h2 id="notebook-dialog-title">New subpage</h2><label>Page title<input name="title" autoFocus required maxLength={140}/></label><div className={styles.topActions}><button type="button" className={styles.smallButton} onClick={closeDialog}>Cancel</button><button type="submit" className={styles.command}>Create subpage</button></div></form>}
      {dialog&&<form key={dialog} onSubmit={saveName}><h2 id="notebook-dialog-title">{({notebook:"New notebook",section:"New section",renameNotebook:"Rename notebook",renameSection:"Rename section"})[dialog]}</h2><label>Name<input name="name" autoFocus required maxLength={100} defaultValue={dialog==="renameNotebook"?activeBook?.title:dialog==="renameSection"?section?.title:undefined}/></label><div className={styles.topActions}><button type="button" className={styles.smallButton} onClick={closeDialog}>Cancel</button><button type="submit" className={styles.command}>Save name</button></div></form>}
      {template&&<><h2 id="notebook-dialog-title" className="sr-only">Start from a template</h2>
        <div role="group" aria-label="Template source" className={styles.tabs}><button type="button" aria-pressed={!personalTemplates} onClick={()=>setPersonalTemplates(false)}>Study templates</button><button type="button" aria-pressed={personalTemplates} onClick={()=>setPersonalTemplates(true)}>My templates ({templateNotes.length})</button></div>
        {personalTemplates?<div className={styles.inspectorContent}><p>Reuse pages you saved as templates. The new page is a copy; editing it won’t change the template.</p>
          {templateNotes.length?<ul className={styles.referenceList}>{templateNotes.map(p=><li key={p.id}><button type="button" onClick={()=>newNote(p.title,p.content)}>{p.title}</button></li>)}</ul>:<p>No templates saved. Open any note’s Details and choose Save as a template.</p>}
          <button type="button" className={styles.smallButton} onClick={closeDialog}>Close</button>
        </div>:<NotebookTemplateChooser onChoose={(body,title)=>newNote(title,body)} onCancel={closeDialog}/>}
      </>}
      {saveTemplate&&<form onSubmit={e=>{
        e.preventDefault();const title=String(new FormData(e.currentTarget).get("name")??"");
        let id:string|undefined;
        const saved=commit(s=>{const result=savePersonalNotebookTemplate(s,saveTemplate,title);id=result.id;return result.state;});
        if(saved&&id){closeDialog();setNotice("Saved in My templates. The original note is unchanged.");}
        else setNotice("Couldn’t save this as a template.");
      }}><h2 id="notebook-dialog-title">Save a reusable template</h2><p>Copies the note’s text and links, not your attachments or study history.</p><label>Template name<input name="name" autoFocus required maxLength={140} defaultValue={note?.title}/></label><div className={styles.topActions}><button type="button" className={styles.smallButton} onClick={closeDialog}>Cancel</button><button type="submit" className={styles.command}>Save template</button></div></form>}
      {deleteConfirm&&<><h2 id="notebook-dialog-title">Delete this page permanently?</h2><p>This removes the selected page and its attachments. Its subpages are not deleted. You can export a copy first.</p><div className={styles.topActions}><button type="button" className={styles.smallButton} onClick={closeDialog}>Cancel</button><button type="button" className={styles.command} onClick={()=>void deleteEntirePage(deleteConfirm)}>Delete page</button></div></>}
      {showVersion==="reload"&&<><h2 id="notebook-dialog-title">Reload saved notes?</h2><p>Unsaved edits in this tab will be discarded. Export a recovery copy first if you want to keep them.</p><div className={styles.topActions}><button type="button" className={styles.smallButton} onClick={closeDialog}>Cancel</button><button type="button" className={styles.command} onClick={()=>{refresh();closeDialog();}}>Reload saved notes</button></div></>}
      {showVersion&&showVersion!=="reload"&&note&&selectedVersion&&<><h2 id="notebook-dialog-title">Review this saved version</h2><NotebookVersionDiff current={note} saved={selectedVersion}/><p>We’ll save the current version before restoring the one you selected.</p><div className={styles.topActions}><button type="button" className={styles.smallButton} onClick={closeDialog}>Cancel</button><button type="button" className={styles.command} onClick={()=>{update(s=>restoreNotebookNoteVersion(s,note.id,showVersion),true);setEditVersion(x=>x+1);closeDialog();}}>Restore version</button></div></>}
      {showImport&&<><h2 id="notebook-dialog-title">Import or export</h2><p>Backups contain your private notes and work, not the original ElevateU Library files. Saved page references stay as links. A workspace backup also includes your attachments, handwritten pages, canvases, databases and trash, up to {notebookWorkspaceBundleLimit/1_000_000} MB. Imports add a separate copy.</p>{bundleWorking&&<p role="status">Preparing the workspace file…</p>}<div className={styles.importActions}><button type="button" className={styles.command} disabled={bundleWorking} onClick={()=>void exportWorkspace()}>Export full workspace</button><button type="button" className={styles.smallButton} disabled={bundleWorking} onClick={()=>makeFile(exportNotebookBackup(state,undefined,false),"elevateu-notebook-backup.json","application/json")}>Export notebook backup (JSON)</button><button type="button" className={styles.smallButton} disabled={bundleWorking} onClick={()=>{try{const archive=exportNotebookZip(state);makeFile(archive,"elevateu-notebooks.zip","application/zip");}catch{setNotice("Couldn’t build the ZIP. Try exporting a JSON backup.");}}}>Export notebook vault (ZIP)</button><button type="button" className={styles.smallButton} disabled={bundleWorking} onClick={()=>pickFile.current?.click()}>Import workspace, Markdown, JSON or ZIP</button><input ref={pickFile} type="file" accept=".md,.markdown,.json,.zip,.elevateu" multiple onChange={importFile} hidden/><button type="button" className={styles.smallButton} disabled={bundleWorking} onClick={closeDialog}>Close</button></div></>}
    </dialog>
  </section>;
}
