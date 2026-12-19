"use client";

import { BookOpen, ChevronDown, ChevronRight, Star } from "lucide-react";
import { useState } from "react";
import type { NotebookNote } from "@/lib/notebook";
import styles from "./MyNotebook.module.css";

export function NotebookPageTree({pages,active,openPage,flat=false,snippet}:{pages:NotebookNote[];active?:string;openPage:(id:string)=>void;flat?:boolean;snippet?:(page:NotebookNote)=>string}){
  const [collapsed,setCollapsed]=useState<string[]>([]);
  const byParent=new Map<string,NotebookNote[]>();
  const known=new Set(pages.map(p=>p.id));
  for(const page of pages){
    const id=!flat&&page.parentId&&known.has(page.parentId)?page.parentId:"";
    const siblings=byParent.get(id);
    if(siblings)siblings.push(page);else byParent.set(id,[page]);
  }
  function branch(parent:string,depth=0){
    if(depth>12)return null;
    return <ul className={depth?styles.subpages:styles.pageList}>{(byParent.get(parent)??[]).map(page=>{
      const hasChildren=Boolean(byParent.get(page.id)?.length), expanded=!collapsed.includes(page.id);
      return <li key={page.id}>
        <div className={styles.treeRow} data-active={active===page.id}>
          {hasChildren?<button type="button" className={styles.treeToggle} aria-expanded={expanded} aria-label={(expanded?"Collapse subpages of ":"Expand subpages of ")+page.title}
            onClick={()=>setCollapsed(old=>old.includes(page.id)?old.filter(id=>id!==page.id):[...old,page.id])}>{expanded?<ChevronDown size={15} aria-hidden="true"/>:<ChevronRight size={15} aria-hidden="true"/>}</button>:null}
          <button type="button" className={styles.treePage} aria-current={active===page.id?"page":undefined} onClick={()=>openPage(page.id)}>
            {page.favorite?<Star size={14} aria-hidden="true"/>:<BookOpen size={14} aria-hidden="true"/>}
            <span><strong>{page.title}</strong>{snippet&&<small>{snippet(page)}</small>}</span>
          </button>
        </div>
        {hasChildren&&expanded&&branch(page.id,depth+1)}
      </li>;
    })}</ul>;
  }
  return branch("");
}
