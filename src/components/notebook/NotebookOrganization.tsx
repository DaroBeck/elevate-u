"use client";

import { ArrowDown, ArrowUp, ChevronRight, FolderOpen, ListOrdered, Trash2 } from "lucide-react";
import { Fragment, useId, useRef, useState, type ReactNode } from "react";
import { notebookParentChain, type NotebookState } from "../../lib/notebook";
import {
  canDeleteEmptyNotebook, canDeleteEmptyNotebookSection, deleteEmptyNotebook, deleteEmptyNotebookSection,
  moveNotebookSection, orderedNotebookPages, orderedNotebookSiblings, reorderNotebook, reorderNotebookPage,
  reorderNotebookSection, type NotebookDirection,
} from "../../lib/notebookOrganization";
import styles from "./NotebookOrganization.module.css";

export type NotebookOrganizationProps = {
  state: NotebookState;
  /** Apply the update synchronously against latest state. Return false if it could not be saved. */
  onChange: (update: (latest: NotebookState) => NotebookState) => boolean | void;
  onOpenNote?: (id: string) => void;
  initialNotebookId?: string;
  initialSectionId?: string;
  initialNoteId?: string;
};
type Organizable = { id: string; title: string };
type DeleteChoice = { kind: "notebook" | "section"; id: string; title: string };
type OrderListProps<Item extends Organizable> = {
  items: Item[];
  kind: "Notebook" | "Section" | "Page";
  onReorder: (item: Item, direction: NotebookDirection, next: number) => void;
  active?: string;
  onPick?: (id: string) => void;
  pickUsesSelection?: boolean;
  empty: string;
  extra?: (item: Item) => ReactNode;
};
function OrderList<Item extends Organizable>({ items, kind, onReorder, active, onPick, pickUsesSelection = true, empty, extra }: OrderListProps<Item>) {
  const listId = useId();
  if (!items.length) return <p className={styles.empty}>{empty}</p>;
  function move(item: Item, next: number, direction: NotebookDirection, button: HTMLButtonElement) {
    if (next < 0 || next >= items.length) return;
    const wasFocused = document.activeElement === button;
    const id = button.id;
    onReorder(item, direction, next);
    if (wasFocused) requestAnimationFrame(() => {
      if (document.activeElement === document.body) document.getElementById(id)?.focus();
    });
  }
  return <ol className={styles.list} aria-label={kind + " order"}>
    {items.map((item, index) => <li key={item.id} className={styles.row} data-active={active === item.id && pickUsesSelection}>
      {onPick
        ? <button type="button" className={styles.titleButton} onClick={() => onPick(item.id)}
            aria-pressed={pickUsesSelection ? active === item.id : undefined}
            aria-label={pickUsesSelection ? undefined : "Open " + item.title}>
            {item.title}
          </button>
        : <span className={styles.title}>{item.title}</span>}
      <div className={styles.rowActions}>
        {extra?.(item)}
        <button id={listId + "-up-" + item.id} type="button" className={styles.icon} aria-label={"Move " + item.title + " up"}
          aria-disabled={index === 0} onClick={event => move(item, index - 1, -1, event.currentTarget)}>
          <ArrowUp size={16} aria-hidden="true"/>
        </button>
        <button id={listId + "-down-" + item.id} type="button" className={styles.icon} aria-label={"Move " + item.title + " down"}
          aria-disabled={index === items.length - 1} onClick={event => move(item, index + 1, 1, event.currentTarget)}>
          <ArrowDown size={16} aria-hidden="true"/>
        </button>
      </div>
    </li>)}
  </ol>;
}

export function NotebookOrganization({ state, onChange, onOpenNote, initialNotebookId, initialSectionId, initialNoteId }: NotebookOrganizationProps) {
  const heading = useId(), notebooksHeading = useId(), sectionsHeading = useId(), pagesHeading = useId();
  const openedPage = state.notes.find(note => note.id === initialNoteId && note.archivedAt === null);
  const originalSection = state.sections.find(section => section.id === (initialSectionId ?? openedPage?.sectionId));
  const [bookPick, setBookPick] = useState(initialNotebookId ?? originalSection?.notebookId);
  const [sectionPick, setSectionPick] = useState(originalSection?.id);
  const [parentPick, setParentPick] = useState(openedPage?.parentId);
  const [destination, setDestination] = useState("");
  const [confirmation, setConfirmation] = useState<DeleteChoice>();
  const [notice, setNotice] = useState<{text:string;error?:boolean}>();
  const group = useRef<HTMLElement>(null);
  const confirmTrigger = useRef<HTMLButtonElement>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);

  const book = state.notebooks.find(item => item.id === bookPick) ?? state.notebooks[0];
  const sections = state.sections.filter(item => item.notebookId === book?.id);
  const section = sections.find(item => item.id === sectionPick) ?? sections[0];
  const pages = orderedNotebookPages(state, section?.id);
  const parent = pages.find(page => page.id === parentPick);
  const siblings = orderedNotebookSiblings(state, section?.id, parent?.id);
  const rootParents = new Set(pages.map(page => page.parentId).filter(Boolean));
  const otherNotebooks = state.notebooks.filter(item => item.id !== book?.id);
  const targetNotebook = otherNotebooks.find(item => item.id === destination);
  const canDeleteBook = book ? canDeleteEmptyNotebook(state, book.id) : false;
  const canDeleteSection = section ? canDeleteEmptyNotebookSection(state, section.id) : false;
  const sectionHasTrash = state.notes.some(page => page.sectionId === section?.id && page.archivedAt !== null);

  function doChange(action: (latest: NotebookState) => NotebookState, feedback: string) {
    let changed = false;
    const saved = onChange(latest => {
      const result = action(latest);
      changed = result !== latest;
      return result;
    });
    if (saved === false) {
      setNotice({ text: "Couldn’t save that change. Your earlier notebook order is still saved.", error: true });
      return false;
    }
    if (!changed) {
      setNotice({ text: "Nothing changed. Check the latest notebook contents and try again.", error: true });
      return false;
    }
    setNotice({ text: feedback });
    return true;
  }
  function pickBook(id: string) {
    setBookPick(id); setSectionPick(undefined); setParentPick(undefined); setDestination(""); setConfirmation(undefined);
  }
  function pickSection(id: string) {
    setSectionPick(id); setParentPick(undefined); setDestination(""); setConfirmation(undefined);
  }
  function askDelete(event: React.MouseEvent<HTMLButtonElement>, choice: DeleteChoice) {
    confirmTrigger.current = event.currentTarget;
    setConfirmation(choice);
    requestAnimationFrame(() => cancelButton.current?.focus());
  }
  function cancelDelete() {
    setConfirmation(undefined);
    requestAnimationFrame(() => confirmTrigger.current?.focus());
  }
  function confirmDelete() {
    if (!confirmation) return;
    const choice = confirmation;
    const completed = doChange(
      current => choice.kind === "notebook" ? deleteEmptyNotebook(current, choice.id) : deleteEmptyNotebookSection(current, choice.id),
      "Removed empty " + choice.kind + ": " + choice.title + ".",
    );
    setConfirmation(undefined);
    if (!completed) requestAnimationFrame(() => confirmTrigger.current?.focus());
    if (completed) {
      setSectionPick(undefined); setParentPick(undefined); setDestination("");
      if (choice.kind === "notebook") setBookPick(undefined);
      requestAnimationFrame(() => group.current?.focus());
    }
  }
  function moveSection() {
    if (!section || !targetNotebook) return;
    if (doChange(latest => moveNotebookSection(latest, section.id, targetNotebook.id), "Moved " + section.title + " to " + targetNotebook.title + ".")) {
      setBookPick(targetNotebook.id);
      setSectionPick(section.id);
      setDestination("");
      setConfirmation(undefined);
    }
  }
  const chain = parent ? [...notebookParentChain(state, parent.id), parent] : [];

  return <section className={styles.organization} aria-labelledby={heading} ref={group} tabIndex={-1} onKeyDown={event => {
    if (event.key === "Escape" && confirmation) {
      event.preventDefault();
      event.stopPropagation();
      cancelDelete();
    }
  }}>
    <header className={styles.intro}>
      <span className={styles.iconTile}><ListOrdered size={18} aria-hidden="true"/></span>
      <div><h2 id={heading}>Organise notebook</h2><p>Set the order of your notebooks, sections and pages. Moves keep all your notes and subpages.</p></div>
    </header>
    {notice && <p className={styles.notice} role={notice.error ? "alert" : "status"}>{notice.text}</p>}
    <div className={styles.panels}>
      <section className={styles.panel} aria-labelledby={notebooksHeading}>
        <h3 id={notebooksHeading}>Notebooks <small>{state.notebooks.length}</small></h3>
        <p className={styles.caption}>Choose a notebook to organise its sections.</p>
        <OrderList items={state.notebooks} kind="Notebook" active={book?.id} onPick={pickBook} empty="No notebooks yet."
          onReorder={(item, direction, next) => {
            if (doChange(latest => reorderNotebook(latest, item.id, direction), item.title + " is now notebook " + (next + 1) + ".")) setBookPick(book?.id);
          }}/>
        {book && <div className={styles.footer}>
          <button type="button" className={styles.secondary} disabled={!canDeleteBook}
            onClick={event => askDelete(event, {kind:"notebook",id:book.id,title:book.title})}>
            <Trash2 size={15} aria-hidden="true"/> Remove empty notebook
          </button>
          {!canDeleteBook && <p>Move or remove its sections first.</p>}
        </div>}
      </section>
      <section className={styles.panel} aria-labelledby={sectionsHeading}>
        <h3 id={sectionsHeading}>Sections <small>{sections.length}</small></h3>
        <p className={styles.caption}>{book ? "In " + book.title : "Open a notebook first."}</p>
        <OrderList items={sections} kind="Section" active={section?.id} onPick={pickSection} empty="No sections in this notebook."
          onReorder={(item, direction, next) => {
            if (doChange(latest => reorderNotebookSection(latest, item.id, direction), item.title + " is now section " + (next + 1) + ".")) setSectionPick(section?.id);
          }}/>
        {section && <div className={styles.footer}>
          {otherNotebooks.length > 0 && <div className={styles.destination}>
            <label>Move section to
              <select value={targetNotebook?.id ?? ""} onChange={event => setDestination(event.target.value)}>
                <option value="">Choose a notebook</option>
                {otherNotebooks.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
              </select>
            </label>
            <button type="button" className={styles.secondary} disabled={!targetNotebook} onClick={moveSection}>Move section</button>
          </div>}
          <button type="button" className={styles.secondary} disabled={!canDeleteSection} onClick={event => askDelete(event,{kind:"section",id:section.id,title:section.title})}><Trash2 size={15} aria-hidden="true"/> Remove empty section</button>
          {!canDeleteSection && <p>{sectionHasTrash ? "This section still has pages in Trash." : "Move its pages elsewhere first."}</p>}
        </div>}
      </section>
      <section className={styles.panel} aria-labelledby={pagesHeading}>
        <h3 id={pagesHeading}>Pages and subpages <small>{siblings.length}</small></h3>
        <p className={styles.caption}>{section ? "In " + section.title + ". Arrows reorder pages at the same level." : "Choose a section first."}</p>
        {section && <>
          {chain.length > 0 && <nav className={styles.breadcrumbs} aria-label="Subpage location">
            <button type="button" onClick={() => setParentPick(undefined)}>Top-level pages</button>
            {chain.map(item => <Fragment key={item.id}>
              <ChevronRight size={13} aria-hidden="true"/>
              {item.id === parent?.id ? <span aria-current="location">{item.title}</span> : <button type="button" onClick={() => setParentPick(item.id)}>{item.title}</button>}
            </Fragment>)}
          </nav>}
          <OrderList items={siblings} kind="Page" onPick={onOpenNote} pickUsesSelection={false} empty={parent ? "No subpages here yet." : "No active pages in this section."}
            extra={item => rootParents.has(item.id) ? <button type="button" className={styles.icon} aria-label={"Arrange subpages of " + item.title}
              onClick={() => setParentPick(item.id)}><FolderOpen size={16} aria-hidden="true"/></button> : null}
            onReorder={(item, direction, next) => doChange(latest => reorderNotebookPage(latest, item.id, direction), item.title + " is now " + (parent ? "subpage " : "page ") + (next + 1) + " at this level.")}/>
          <p className={styles.caption}>Pages in Trash aren’t rearranged.</p>
        </>}
      </section>
    </div>
    {confirmation && <div className={styles.confirm} role="group" aria-label={"Confirm empty " + confirmation.kind + " deletion"}>
      <p>Remove <strong>{confirmation.title}</strong>? Only an empty {confirmation.kind} can be removed here.</p>
      <div>
        <button type="button" className={styles.secondary} onClick={cancelDelete} ref={cancelButton}>Cancel</button>
        <button type="button" className={styles.deleteButton} onClick={confirmDelete}>Delete empty {confirmation.kind}</button>
      </div>
    </div>}
  </section>;
}

export default NotebookOrganization;
