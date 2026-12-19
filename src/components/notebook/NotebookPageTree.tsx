"use client";

import { BookOpen, ChevronDown, ChevronRight, Star } from "lucide-react";
import { useId, useState } from "react";
import type { NotebookNote } from "@/lib/notebook";
import { notebookPageBatch, notebookPageWindow } from "@/lib/notebookPageWindow";
import styles from "./MyNotebook.module.css";

export function NotebookPageTree({pages,active,openPage,flat=false,snippet,context}:{pages:NotebookNote[];active?:string;openPage:(id:string)=>void;flat?:boolean;snippet?:(page:NotebookNote)=>string;context?:string}){
  const [collapsed,setCollapsed]=useState<string[]>([]);
  const [paging,setPaging]=useState<{context?:string;counts:Record<string,number>}>({counts:{}});
  const prefix=useId();
  const byParent=new Map<string,NotebookNote[]>(),byId=new Map(pages.map(p=>[p.id,p]));
  const activePath=new Set<string>();
  let current=active?byId.get(active):undefined;
  while(current&&!activePath.has(current.id)){
    activePath.add(current.id);
    current=!flat&&current.parentId?byId.get(current.parentId):undefined;
  }
  for(const page of pages){
    const id=!flat&&page.parentId&&byId.has(page.parentId)?page.parentId:"";
    const siblings=byParent.get(id);
    if(siblings)siblings.push(page);else byParent.set(id,[page]);
  }
  function branch(parent:string,depth=0){
    if(depth>12)return null;
    const window=notebookPageWindow(byParent.get(parent)??[],paging.context===context?paging.counts[parent]??0:0,activePath);
    const more=window.remaining>0;
    const id=prefix+"-"+parent;
    return <ul id={id} className={depth?styles.subpages:styles.pageList}>{window.shown.map(page=>{
      const hasChildren=Boolean(byParent.get(page.id)?.length), expanded=!collapsed.includes(page.id);
      return <li key={page.id} data-shelf-page={page.id}>
        <div className={styles.treeRow} data-active={active===page.id}>
          {hasChildren&&<button type="button" className={styles.treeToggle} aria-expanded={expanded} aria-controls={prefix+"-"+page.id} aria-label={(expanded?"Collapse subpages of ":"Expand subpages of ")+page.title}
            onClick={()=>setCollapsed(old=>old.includes(page.id)?old.filter(id=>id!==page.id):[...old,page.id])}>{expanded?<ChevronDown size={15} aria-hidden="true"/>:<ChevronRight size={15} aria-hidden="true"/>}</button>}
          <button type="button" className={styles.treePage} aria-current={active===page.id?"page":undefined} onClick={()=>openPage(page.id)}>
            {page.favorite?<Star size={14} aria-hidden="true"/>:<BookOpen size={15} aria-hidden="true"/>}
            <span><strong>{page.title}</strong>{snippet&&<small>{snippet(page)}</small>}</span>
          </button>
        </div>
        {hasChildren&&expanded&&branch(page.id,depth+1)}
      </li>;
    })}{more&&<li><button type="button" className={styles.moreShelfPages} onClick={event=>{
      const root=event.currentTarget.closest("ul");
      const nextId=(byParent.get(parent)??[]).slice(window.count).find(row=>!activePath.has(row.id))?.id;
      setPaging(p=>({context,counts:{...(p.context===context?p.counts:{}),[parent]:window.count+notebookPageBatch}}));
      if(nextId)requestAnimationFrame(()=>root?.querySelector<HTMLButtonElement>(`[data-shelf-page="${CSS.escape(nextId)}"] button[aria-current], [data-shelf-page="${CSS.escape(nextId)}"] button:last-child`)?.focus());
    }}>Show more {depth?"subpages":"pages"} <small>({window.remaining} left)</small></button></li>}</ul>;
  }
  return branch("");
}
