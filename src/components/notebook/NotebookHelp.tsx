"use client";

import { BookOpen, FilePlus2, LibraryBig, Search, ShieldCheck, X } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import styles from "./NotebookHelp.module.css";

type Props = {
  onClose: () => void;
  onGeneral: () => void;
  onSubjects: () => void;
  onTemplates: () => void;
  onQuickSwitch: () => void;
};

const shortcuts = [
  { purpose:"Find a page from My Notebook", where:"Outside the editor", keys:["Ctrl / ⌘","K"] },
  { purpose:"Search all Notebook pages", where:"Anywhere in My Notebook", keys:["Ctrl / ⌘","Shift","F"] },
  { purpose:"Find text on the current page", where:"While editing a page", keys:["Ctrl / ⌘","F"] },
  { purpose:"Toggle bold", where:"While editing a page", keys:["Ctrl / ⌘","B"] },
  { purpose:"Add or edit a link", where:"While editing a page", keys:["Ctrl / ⌘","K"] },
  { purpose:"Open the insert menu", where:"At the start of an editor block", keys:["/"] },
  { purpose:"Link another page", where:"Type a page title after these characters", keys:["[["] },
] as const;

export function NotebookHelp({onClose,onGeneral,onSubjects,onTemplates,onQuickSwitch}:Props) {
  const modal=useRef<HTMLDialogElement>(null);
  const heading=useRef<HTMLHeadingElement>(null);
  const leftForAction=useRef(false);
  const id=useId();

  useEffect(()=>{
    const dialog=modal.current;
    if(!dialog)return;
    const opener=document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if(!dialog.open)dialog.showModal();
    heading.current?.focus();
    return ()=>{
      if(dialog.open)dialog.close();
      if(!leftForAction.current&&opener?.isConnected)opener.focus();
    };
  },[]);

  function open(action:()=>void) {
    leftForAction.current=true;
    // Close the native layer before a shortcut opens a different dialog.
    modal.current?.close();
    onClose();
    action();
  }
  function dismiss() {
    leftForAction.current=false;
    onClose();
  }
  const actions=[
    {title:"Open General shelf",description:"Keep notes that don’t belong to a particular course.",icon:BookOpen,callback:onGeneral},
    {title:"Browse subject shelves",description:"Keep notes with the exact course you’re studying.",icon:LibraryBig,callback:onSubjects},
    {title:"Browse templates",description:"Start with a layout for a lesson, a worked example or a paper review.",icon:FilePlus2,callback:onTemplates},
    {title:"Open the page switcher",description:"Search titles, notes and tags, or jump to a recent or starred page.",icon:Search,callback:onQuickSwitch},
  ];
  return <dialog ref={modal} className={styles.help} aria-labelledby={id} onCancel={event=>{event.preventDefault();dismiss();}}
    onKeyDown={event=>{
      if(event.key==="Escape"){event.preventDefault();event.stopPropagation();dismiss();}
    }}>
    <div className={styles.top}>
      <div>
        <p className={styles.kicker}>My Desk</p>
        <h2 id={id} ref={heading} tabIndex={-1}>Notebook help</h2>
        <p>Choose where to start, or look up a shortcut.</p>
      </div>
      <button type="button" className={styles.close} onClick={dismiss} aria-label="Close Notebook help"><X size={19} aria-hidden="true"/></button>
    </div>
    <section className={styles.start} aria-label="Notebook starting points">
      <h3>Get started</h3>
      <ul>{actions.map(({title,description,icon:Icon,callback})=><li key={title}>
        <button type="button" className={styles.action} onClick={()=>open(callback)}>
          <Icon size={19} aria-hidden="true"/>
          <span><strong>{title}</strong><small>{description}</small></span>
        </button>
      </li>)}</ul>
    </section>
    <details className={styles.details} open>
      <summary>Keyboard shortcuts</summary>
      <dl>{shortcuts.map(shortcut=><div className={styles.shortcut} key={shortcut.purpose}>
        <dt>{shortcut.purpose}<small>{shortcut.where}</small></dt>
        <dd>{shortcut.keys.map(key=><kbd key={key}>{key}</kbd>)}</dd>
      </div>)}</dl>
      <p>In the page switcher, use the arrow keys to choose a page, Enter to open and Escape to close.</p>
    </details>
    <aside className={styles.privacy} aria-label="Notebook privacy">
      <ShieldCheck size={18} aria-hidden="true"/>
      <div><h3>Private by default</h3>
        <p>Notes are saved here unless you choose Private sync for your own account. A copied local link doesn’t share the note. Use <strong>Import or export</strong> to save a private backup before clearing site data or switching browsers.</p>
        <p>Linking to a paper or resource in the Library doesn’t copy the original PDF into your notebook. Files you attach yourself are separate.</p>
      </div>
    </aside>
  </dialog>;
}
