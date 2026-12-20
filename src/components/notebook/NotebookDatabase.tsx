"use client";

import { Archive, CalendarDays, ChevronDown, ClipboardCopy, Columns3, Download, Filter, LayoutGrid, Link2, ListPlus, MoreHorizontal, Plus, Search, Table2, Trash2, Undo2, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { addStudyInboxTask } from "@/lib/studyInboxStorage";
import {
  databaseBackupLimit, databaseBoard, databaseDateGroups, databaseKindLabel, databaseLimits, databaseStorageKey, databaseText, databaseToCsv, databaseViewMatches,
  defaultDatabaseOptions, displayDatabaseCell, exportDatabaseBackup, importDatabaseBackup, newDatabaseId, normalizeDatabaseCell,
  normalized, notebookDatabaseChangeEvent, notebookDatabaseKinds, openDatabaseView, parseDatabaseSnapshot, readDatabaseView, isDatabaseId, sanitizeDatabaseColumn, sanitizeDatabaseRow, sanitizeNotebookDatabase, visibleDatabaseRows,
  type DatabaseColumn, type DatabaseFilter, type DatabaseNotebookPage, type DatabaseRow, type DatabaseSavedView, type DatabaseValue, type DatabaseView, type NotebookDatabaseKind, type NotebookDatabaseState,
} from "@/lib/notebookDatabase";
import styles from "./NotebookDatabase.module.css";

const changeEvent = notebookDatabaseChangeEvent;
const unavailable = "DATABASE_STORAGE_UNAVAILABLE";
const rowTransfer = "application/x-elevateu-database-row";
const formatDate = (date: string) => new Intl.DateTimeFormat("en-GB", { weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(date+"T12:00:00.000Z"));
const localToday = () => { const date = new Date(); return [date.getFullYear(), String(date.getMonth()+1).padStart(2,"0"), String(date.getDate()).padStart(2,"0")].join("-"); };
const serverSnapshot = () => null;
function subscribe(listener: () => void) {
  window.addEventListener(changeEvent, listener); window.addEventListener("storage", listener);
  return () => { window.removeEventListener(changeEvent, listener); window.removeEventListener("storage", listener); };
}
const views = [
  ["table", "Table", Table2], ["board", "Board", LayoutGrid], ["dates", "By date", CalendarDays],
] as const;
const allowedOps = [
  ["contains", "Contains"], ["equals", "Is exactly"], ["blank", "Is empty"], ["filled", "Is filled"],
] as const;
type Transform = (state: NotebookDatabaseState) => NotebookDatabaseState | undefined;
type Feedback = { text: string; error?: boolean };
type UndoDatabase = { label: string; revision: number; before: NotebookDatabaseState };

export function NotebookDatabase({ noteId, scope, subjects = [], notes = [], onOpenNote }: {
  noteId: string;
  scope: string;
  subjects?: readonly string[];
  notes?: readonly DatabaseNotebookPage[];
  onOpenNote?: (noteId:string) => void;
}) {
  const key = databaseStorageKey(scope, noteId), titleId = useId();
  const raw = useSyncExternalStore(subscribe, useCallback(() => {
    try { return localStorage.getItem(key); } catch { return unavailable; }
  }, [key]), serverSnapshot);
  const envelope = raw === unavailable ? undefined : parseDatabaseSnapshot(raw);
  const [query, setQuery] = useState("");
  const [showFilter, setShowFilter] = useState(false);
  const [modal, setModal] = useState<"fields" | "files" | "views">();
  const [rowEditor, setRowEditor] = useState<{ row: DatabaseRow; original?: string }>();
  const [feedback, setFeedback] = useState<Feedback>();
  const [undo, setUndo] = useState<UndoDatabase>();
  const [focusLane, setFocusLane] = useState<string>();
  const [confirmation, setConfirmation] = useState<NotebookDatabaseState>();
  const uploadRef = useRef<HTMLInputElement>(null);
  const state = envelope?.state;
  const pages = notes.filter(note => isDatabaseId(note.id) && note.id !== noteId);
  const relationTitles = new Map(pages.map(({id,title})=>[id,title]));

  function announce(text: string, error = false) { setFeedback({ text, error }); }
  function apply(transform: Transform, message?: string, undoLabel?: string, expected?: number) {
    try {
      const current = parseDatabaseSnapshot(localStorage.getItem(key));
      if (!current) { announce("Couldn’t read this database. A damaged copy won’t be overwritten.", true); return false; }
      if (expected !== undefined && expected !== current.revision) {
        announce("The database changed in another tab. No data was overwritten.", true); setUndo(undefined); return false;
      }
      const next = transform(current.state);
      if (!next) return false;
      const valid = sanitizeNotebookDatabase(next);
      if (!valid) { announce("That change doesn’t fit the database. Nothing was saved.", true); return false; }
      const revision = current.revision+1;
      const serialized = JSON.stringify({ revision, state: valid });
      if (serialized.length > databaseLimits.importSize) { announce("This database is full. Back it up before removing data.", true); return false; }
      localStorage.setItem(key, serialized);
      window.dispatchEvent(new Event(changeEvent));
      setUndo(undoLabel ? { label: undoLabel, before: current.state, revision } : undefined);
      announce(message ?? "Saved on this browser.");
      return true;
    } catch { announce("Couldn’t save on this browser. The database was not changed.", true); return false; }
  }

  if (!state) return <section className={styles.workspace} aria-labelledby={titleId}>
    <h2 id={titleId}>Study database</h2>
    <p role="alert">This browser couldn’t open your database. Your existing copy has not been changed.</p>
    {raw && raw !== unavailable && <button type="button" className={styles.button} onClick={() => download(raw, "notebook-database-recovery.json", "application/json")}>Save recovery copy</button>}
  </section>;

  const rows = visibleDatabaseRows(state, query, relationTitles), optionColumns = state.columns.filter(column => column.options);
  const dateColumns = state.columns.filter(column => column.kind === "date");
  const board = databaseBoard(state, rows);
  const groups = databaseDateGroups(state, rows);
  const boardField = state.columns.find(column => column.id === state.boardColumn);
  const savedView=state.savedViews?.find(item=>item.id===state.activeView);
  const viewChanged=Boolean(savedView&&!databaseViewMatches(state,savedView));
  function chooseSavedView(id:string, close=false){
    if(apply(latest=>openDatabaseView(latest,id||undefined),id?"Saved view opened.":"Working view selected.")){
      setQuery(""); if(close)setModal(undefined);
    }
  }
  function upsertView(title:string, original?:DatabaseSavedView, fromCurrent=true){
    return apply(latest=>{
      const clean=databaseText(title,50);
      if(!clean){announce("Name the view before saving.",true);return;}
      const items=latest.savedViews??[];
      if(items.some(item=>item.id!==original?.id&&normalized(item.title)===normalized(clean))){
        announce("A view with that name already exists.",true);return;
      }
      if(!original&&items.length>=databaseLimits.savedViews){announce("This database has reached the saved view limit.",true);return;}
      const existing=original&&items.find(item=>item.id===original.id);
      if(original&&(!existing||JSON.stringify(existing)!==JSON.stringify(original))){
        announce("This saved view changed in another tab. Reopen the latest copy.",true);return;
      }
      const id=existing?.id??newDatabaseId();
      const snapshot:DatabaseSavedView={...(fromCurrent||!existing?readDatabaseView(latest):existing),id,title:clean};
      return {...latest,savedViews:existing?items.map(item=>item.id===id?snapshot:item):[...items,snapshot],
        activeView:fromCurrent?id:latest.activeView};
    },original?fromCurrent?"Saved view updated.":"Saved view renamed.":"Current layout saved as a view.");
  }
  function removeView(item:DatabaseSavedView){
    apply(latest=>{
      if(JSON.stringify(latest.savedViews?.find(entry=>entry.id===item.id))!==JSON.stringify(item)){
        announce("This view changed in another tab. Nothing was deleted.",true);return;
      }
      return {...latest,savedViews:latest.savedViews?.filter(view=>view.id!==item.id),activeView:latest.activeView===item.id?undefined:latest.activeView};
    },"Saved view removed. Your rows were kept.","Restore view");
  }

  function addRow(values: Record<string, DatabaseValue> = {}) {
    setFeedback(undefined); setRowEditor({ row: { id: newDatabaseId(), title: "", values } });
  }
  function editRow(row: DatabaseRow) { setFeedback(undefined);setRowEditor({ row, original: JSON.stringify(row) }); }
  function saveRow(row: DatabaseRow) {
    if (apply(latest => {
      const candidate = sanitizeDatabaseRow(row, latest.columns);
      if (!candidate) { announce("Give this row a name before saving.", true); return; }
      const existing = latest.rows.find(item => item.id === row.id);
      if (rowEditor?.original !== undefined && JSON.stringify(existing) !== rowEditor.original) {
        announce("This row changed in another tab. Close it and reopen the latest copy.", true); return;
      }
      if (!existing && latest.rows.length >= databaseLimits.rows) { announce("This database has reached its row limit.", true); return; }
      return { ...latest, rows: existing ? latest.rows.map(item => item.id === row.id ? candidate : item) : [...latest.rows, candidate] };
    }, rowEditor?.original ? "Row updated." : "Row added.")) setRowEditor(undefined);
  }
  function deleteRow(row: DatabaseRow) {
    if (apply(latest => {
      const latestRow = latest.rows.find(item => item.id === row.id);
      if (JSON.stringify(latestRow) !== rowEditor?.original) { announce("This row changed. Reopen it before deleting.", true); return; }
      return { ...latest, rows: latest.rows.filter(item => item.id !== row.id) };
    }, "Row removed.", "Restore row")) setRowEditor(undefined);
  }
  function updateCell(rowId: string, columnId: string, input: unknown) {
    apply(latest => {
      const column = latest.columns.find(field => field.id === columnId);
      if (!column || !latest.rows.some(row => row.id === rowId)) { announce("This row or field no longer exists.", true); return; }
      const value = normalizeDatabaseCell(column, input);
      return { ...latest, rows: latest.rows.map(row => {
        if (row.id !== rowId) return row;
        const values = { ...row.values };
        if (value === undefined) delete values[column.id];
        else values[column.id] = value;
        return { ...row, values };
      }) };
    });
  }
  function openImported(file: File | undefined) {
    if (!file) return;
    if (file.size > databaseBackupLimit) { announce("This backup is too large to restore.", true); return; }
    void file.text().then(text => {
      const imported = importDatabaseBackup(text);
      if (imported) setConfirmation(imported);
      else announce("That isn’t a valid Study Database backup. Nothing changed.", true);
    }).catch(() => announce("Couldn’t read the selected file.", true));
  }
  function setView(next: DatabaseView) { apply(latest => ({ ...latest, view: next })); }
  function setFilter(value: DatabaseFilter | undefined) { apply(latest => ({ ...latest, filter: value })); }
  const choices = <>{state.columns.map(column => <option key={column.id} value={column.id}>{column.title}</option>)}</>;
  const subjectValues = [...new Set([...subjects, ...state.rows.flatMap(row => state.columns.flatMap(column => column.kind === "subject" && typeof row.values[column.id] === "string" ? [row.values[column.id] as string] : []))])];

  return <section className={styles.workspace} aria-labelledby={titleId}>
    <header className={styles.header}>
      <div className={styles.titleBlock}>
        <span className={styles.eyebrow}><Table2 size={14} aria-hidden /> Study database</span>
        <h2 id={titleId}>{state.title}</h2>
        <p>Group study tasks, track progress, or plan what’s due.</p>
      </div>
      <div className={styles.actions}>
        <button type="button" className={styles.button} onClick={() => setModal("fields")}><Columns3 size={16} aria-hidden /> Fields</button>
        <button type="button" className={styles.button} onClick={() => setModal("files")}><MoreHorizontal size={16} aria-hidden /> Backup & export</button>
        <button type="button" className={styles.primary} disabled={state.rows.length >= databaseLimits.rows} onClick={() => addRow()}><Plus size={17} aria-hidden /> Add row</button>
      </div>
    </header>
    <div className={styles.toolbar}>
      <div className={styles.views} role="group" aria-label="Database view">
        {views.map(([view, label, Icon]) => <button key={view} type="button" aria-pressed={state.view === view} onClick={() => setView(view)}><Icon size={15} aria-hidden /> {label}</button>)}
      </div>
      <div className={styles.actions}>
        <label className={styles.search}><Search size={15} aria-hidden /><span className="sr-only">Search database</span>
          <input type="search" value={query} maxLength={140} placeholder="Find a row" onChange={e => setQuery(e.target.value)} />
        </label>
        <button type="button" className={styles.button} aria-expanded={showFilter} onClick={() => setShowFilter(!showFilter)}><Filter size={15} aria-hidden /> Filter{state.filter ? " · 1" : ""}</button>
      </div>
    </div>
    <div className={styles.savedBar}>
      <label>Saved view<select aria-label="Saved view" value={state.activeView??""} onChange={e=>chooseSavedView(e.target.value)}>
        <option value="">Working view</option>{state.savedViews?.map(item=><option key={item.id} value={item.id}>{item.title}</option>)}
      </select></label>
      <button type="button" className={styles.button} onClick={()=>{setFeedback(undefined);setModal("views");}}>Manage views</button>
      {savedView&&viewChanged&&<><span className={styles.savedChange}>Unsaved view changes</span>
        <button type="button" className={styles.button} onClick={()=>upsertView(savedView.title,savedView)}>Save view changes</button></>}
    </div>
    {showFilter && <div className={styles.filterPanel} aria-label="Database filters">
      <label>Filter by<select aria-label="Filter by" value={state.filter?.column ?? ""} onChange={e => setFilter(e.target.value ? { column: e.target.value, op: "contains", value: "" } : undefined)}>
        <option value="">No filter</option><option value="name">Name</option>{choices}
      </select></label>
      {state.filter && <>
        <label>Condition<select aria-label="Condition" value={state.filter.op} onChange={e => setFilter({ ...state.filter!, op: e.target.value as DatabaseFilter["op"] })}>
          {allowedOps.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>
        {(state.filter.op === "equals" || state.filter.op === "contains") && <label>Filter value<input key={state.filter.column} value={state.filter.value ?? ""} onChange={e => setFilter({ ...state.filter!, value: e.target.value })} maxLength={100}/></label>}
        <button type="button" className={styles.button} onClick={() => setFilter(undefined)}>Clear filter</button>
      </>}
      <label>Sort by<select aria-label="Sort by" value={state.sort?.column ?? ""} onChange={e => {const column=e.target.value;apply(latest => ({ ...latest, sort: column ? { column, descending: false } : undefined }));}}>
        <option value="">Added order</option><option value="name">Name</option>{choices}
      </select></label>
      {state.sort && <button type="button" className={styles.button} onClick={() => apply(latest => latest.sort ? ({ ...latest, sort: { ...latest.sort, descending: !latest.sort.descending } }) : latest)}>{state.sort.descending ? "Descending" : "Ascending"} <ChevronDown size={14} aria-hidden /></button>}
    </div>}
    {!state.rows.length && <div className={styles.empty}>
      <ListPlus size={25} aria-hidden /><h3>No rows yet</h3><p>Start with something concrete, like “Finish Paper 2 corrections”. Your rows appear in every view.</p>
      <button type="button" className={styles.button} onClick={() => addRow()}>Add first row</button>
    </div>}
    {Boolean(state.rows.length && !rows.length) && <div className={styles.empty}>
      <h3>No matching rows</h3><p>Try a different search or clear the filter.</p>
      <button type="button" className={styles.button} onClick={() => { setQuery(""); setFilter(undefined); }}>Reset filters</button>
    </div>}
    {Boolean(rows.length) && state.view === "table" && <div className={styles.tableScroll} tabIndex={0} aria-label="Scrollable study table">
      <table className={styles.table}>
        <caption className="sr-only">{state.title} editable study database</caption>
        <thead><tr><th scope="col" aria-sort={state.sort?.column === "name" ? state.sort.descending ? "descending" : "ascending" : undefined}>
          <button type="button" onClick={() => apply(latest => ({ ...latest, sort: {column:"name",descending:latest.sort?.column==="name"?!latest.sort.descending:false} }))}>Name</button>
        </th>{state.columns.map(column => <th key={column.id} scope="col" aria-sort={state.sort?.column === column.id ? state.sort.descending ? "descending" : "ascending" : undefined}>
          <button type="button" title={databaseKindLabel[column.kind] + " · sort"} onClick={() => apply(latest => ({ ...latest, sort: {column:column.id,descending:latest.sort?.column===column.id?!latest.sort.descending:false} }))}>{column.title}</button>
        </th>)}</tr></thead>
        <tbody>{rows.map(row => <tr key={row.id}>
          <th scope="row"><button type="button" className={styles.rowName} onClick={() => editRow(row)} aria-label={"Edit row: " + row.title}>{row.title}</button></th>
          {state.columns.map(column => <td key={column.id}><InlineField field={column} value={row.values[column.id]} row={row} subjects={subjectValues} pages={pages} onOpenNote={onOpenNote} onChange={value => updateCell(row.id, column.id, value)} /></td>)}
        </tr>)}</tbody>
      </table>
    </div>}
    {Boolean(state.rows.length) && state.view === "board" && <div>
      {boardField ? <>
        <div className={styles.viewTools}><label>Group by<select aria-label="Group by" value={boardField.id} onChange={e => {const id=e.target.value; apply(latest => ({ ...latest, boardColumn: id }));}}>
          {optionColumns.map(column => <option key={column.id} value={column.id}>{column.title}</option>)}
        </select></label><p>Drag on desktop or use the field selector on a card.</p></div>
        <div className={styles.board} aria-label="Study board">{board.map(lane => <section key={lane.option} data-drag-target={focusLane === lane.option} aria-label={lane.option || "Unassigned"} onDragOver={e => {
          if (!e.dataTransfer.types.includes(rowTransfer)) return;
          e.preventDefault(); e.dataTransfer.dropEffect = "move"; setFocusLane(lane.option);
        }} onDragLeave={e => { if (!(e.relatedTarget instanceof Node) || !e.currentTarget.contains(e.relatedTarget)) setFocusLane(undefined); }}
        onDrop={e => {
          const id=e.dataTransfer.getData(rowTransfer);
          if (!rows.some(row => row.id===id)) return;
          e.preventDefault(); setFocusLane(undefined); updateCell(id, boardField.id, lane.option);
        }}>
          <header><h3>{lane.option || "Unassigned"}</h3><span aria-label={lane.rows.length + " rows"}>{lane.rows.length}</span></header>
          {lane.rows.map(row => <article className={styles.card} key={row.id} draggable onDragStart={e => { e.dataTransfer.effectAllowed="move"; e.dataTransfer.setData(rowTransfer,row.id); }} onDragEnd={() => setFocusLane(undefined)}>
            <button type="button" className={styles.rowName} onClick={() => editRow(row)} aria-label={"Edit row: " + row.title}>{row.title}</button>
            <RowMetadata row={row} fields={state.columns} exclude={boardField.id} pages={pages} onOpenNote={onOpenNote}/>
            <InlineField field={boardField} row={row} value={row.values[boardField.id]} subjects={subjectValues} onChange={value => updateCell(row.id, boardField.id, value)}/>
          </article>)}
          <button type="button" className={styles.laneAdd} disabled={state.rows.length >= databaseLimits.rows} onClick={() => addRow(lane.option ? {[boardField.id]:lane.option} : {})}><Plus size={14} aria-hidden /> Add to {lane.option || "Unassigned"}</button>
        </section>)}</div>
      </> : <div className={styles.empty}><h3>Choose how to group your board</h3><p>Add a Status or Priority field first.</p><button className={styles.button} type="button" onClick={() => setModal("fields")}>Edit fields</button></div>}
    </div>}
    {Boolean(state.rows.length) && state.view === "dates" && <div>
      {state.dateColumn ? <>
        <div className={styles.viewTools}><label>Date field<select aria-label="Date field" value={state.dateColumn} onChange={e => { const id=e.target.value;apply(latest => ({ ...latest, dateColumn: id })); }}>
          {dateColumns.map(column => <option key={column.id} value={column.id}>{column.title}</option>)}
        </select></label><p>Earliest dates first. Undated rows stay at the end.</p></div>
        <div className={styles.dateList}>{groups.map(([date, group]) => <section key={date}>
          <header><h3>{date ? formatDate(date) : "No date"}</h3>{date===localToday()&&<span>Today</span>}</header>
          <ul>{group.map(row => <li key={row.id}>
            <button type="button" className={styles.rowName} onClick={() => editRow(row)} aria-label={"Edit row: "+row.title}>{row.title}</button>
            <RowMetadata row={row} fields={state.columns} exclude={state.dateColumn} pages={pages} onOpenNote={onOpenNote}/>
          </li>)}</ul>
        </section>)}</div>
      </> : <div className={styles.empty}><h3>Add a Date field</h3><p>Use it for deadlines, lessons or review dates.</p><button className={styles.button} type="button" onClick={() => setModal("fields")}>Edit fields</button></div>}
    </div>}
    <footer className={styles.footer}>
      <span>{rows.length === state.rows.length ? state.rows.length + (state.rows.length === 1 ? " row" : " rows") : rows.length + " of " + state.rows.length + " rows"} · This browser only</span>
      <div role={feedback?.error ? "alert" : "status"}>{feedback?.text}</div>
      {undo && <button type="button" className={styles.button} onClick={() => apply(() => undo.before, "Change undone.", undefined, undo.revision)}><Undo2 size={14} aria-hidden /> {undo.label}</button>}
    </footer>
    {rowEditor && <DatabaseDialog title={rowEditor.original?"Edit row":"New row"} onClose={() => setRowEditor(undefined)}>
      <RowForm row={rowEditor.row} fields={state.columns} subjects={subjectValues} pages={pages} existing={Boolean(rowEditor.original)} feedback={feedback}
        onSave={saveRow} onDelete={deleteRow} onClose={() => setRowEditor(undefined)}
        onInbox={rowEditor.original?row => {
          const result=addStudyInboxTask(scope,{title:row.title.slice(0,100),sourceHref:"/hub?view=notebook&noteId="+encodeURIComponent(noteId)});
          announce(result.ok?"Added to Study Inbox. This row stayed in your database.":result.message,!result.ok);
        }:undefined}/>
    </DatabaseDialog>}
    {modal === "fields" && <DatabaseDialog title="Database fields" onClose={() => setModal(undefined)}>
      <SchemaForm state={state} revision={envelope!.revision} feedback={feedback?.error?feedback.text:undefined} onClose={() => setModal(undefined)} onSave={(title, columns, expected) => {
        return apply(latest => {
          const valid=columns.map(sanitizeDatabaseColumn);
          if(valid.some(column=>!column)||new Set(columns.map(column=>normalized(column.title))).size!==columns.length){ announce("Give every field a different, non-empty name.",true); return; }
          return { ...latest, title, columns: valid as DatabaseColumn[] };
        },"Database fields updated.","Undo field changes",expected);
      }} />
    </DatabaseDialog>}
    {modal === "views" && <DatabaseDialog title="Manage saved views" onClose={()=>setModal(undefined)}>
      <SavedViewForm items={state.savedViews??[]} active={state.activeView} feedback={feedback} onSave={name=>upsertView(name)}
        onRename={(item,name)=>upsertView(name,item,false)} onOpen={item=>chooseSavedView(item.id,true)}
        onUpdate={item=>upsertView(item.title,item)} onRemove={removeView}/>
    </DatabaseDialog>}
    {modal === "files" && <DatabaseDialog title="Database backup and export" onClose={() => {setModal(undefined);setConfirmation(undefined);}}>
      <p>Database backups are separate from your Notebook page backup. Keep a JSON copy if you want to restore your fields, rows and view settings later.</p>
      <div className={styles.fileActions}>
        <button type="button" className={styles.button} onClick={() => download("\ufeff"+databaseToCsv(state,rows,relationTitles),"study-database.csv","text/csv;charset=utf-8")}><Download size={16} aria-hidden /> Download visible rows as CSV</button>
        <button type="button" className={styles.button} onClick={() => {
          void navigator.clipboard?.writeText(databaseToCsv(state,rows,relationTitles)).then(() => announce("Visible rows copied."), () => announce("Clipboard isn’t available. Download the CSV instead.",true));
          if(!navigator.clipboard)announce("Clipboard isn’t available. Download the CSV instead.",true);
        }}><ClipboardCopy size={16} aria-hidden /> Copy visible rows</button>
        <button type="button" className={styles.button} onClick={() => download(exportDatabaseBackup(state),"study-database.json","application/json")}><Archive size={16} aria-hidden /> Download JSON backup</button>
        <button type="button" className={styles.button} onClick={() => uploadRef.current?.click()}>Restore a JSON backup</button>
        <input hidden ref={uploadRef} type="file" accept=".json,application/json" onChange={e => {openImported(e.target.files?.[0]); e.target.value="";}}/>
      </div>
      {confirmation && <div className={styles.confirm}>
        <strong>Replace this database?</strong><p>{confirmation.title} · {confirmation.rows.length} rows and {confirmation.columns.length} fields. This replaces the database on this page, not the page itself.</p>
        <button type="button" className={styles.button} onClick={() => setConfirmation(undefined)}>Keep current database</button>
        <button type="button" className={styles.primary} onClick={() => {
          if (apply(() => confirmation,"Database restored from backup.","Undo restore")) { setConfirmation(undefined);setModal(undefined);setQuery(""); }
        }}>Replace database</button>
      </div>}
      {feedback&&<p role={feedback.error?"alert":"status"}>{feedback.text}</p>}
    </DatabaseDialog>}
  </section>;
}

function InlineField({ field, value, row, subjects, pages=[], onOpenNote, onChange }: {
  field: DatabaseColumn; value: DatabaseValue | undefined; row: DatabaseRow; subjects: readonly string[]; pages?: readonly DatabaseNotebookPage[]; onOpenNote?: (id:string)=>void; onChange: (value: unknown) => void;
}) {
  const label = field.title + " for " + row.title;
  if (field.kind === "relation") return <div className={styles.relation}>
    <FieldInput field={field} value={value} label={label} subjects={subjects} pages={pages} onChange={onChange}/>
    <RelationLink id={value} pages={pages} onOpenNote={onOpenNote}/>
  </div>;
  if (field.kind === "checkbox" || field.options) return <FieldInput field={field} value={value} label={label} subjects={subjects} onChange={onChange} />;
  return <InlineTextField key={JSON.stringify(value ?? null)} field={field} value={value} label={label} subjects={subjects} onChange={onChange}/>;
}
function InlineTextField({ field, value, label, subjects, onChange }: {
  field: DatabaseColumn; value: DatabaseValue | undefined; label: string; subjects: readonly string[]; onChange: (value: unknown) => void;
}) {
  const [draft, setDraft] = useState(value);
  const canceled = useRef(false);
  return <div onBlur={e => {
    if (e.currentTarget.contains(e.relatedTarget)) return;
    if (canceled.current) { canceled.current=false; setDraft(value); return; }
    if (JSON.stringify(normalizeDatabaseCell(field,draft))!==JSON.stringify(value)) onChange(draft);
    else setDraft(value);
  }} onKeyDown={e => {
    if (e.key==="Escape") { canceled.current=true; (e.target as HTMLElement).blur(); e.stopPropagation(); }
    if (e.key==="Enter") { e.preventDefault(); (e.target as HTMLElement).blur(); }
  }}>
    <FieldInput field={field} value={draft} label={label} subjects={subjects} onChange={setDraft as (value:unknown)=>void}/>
  </div>;
}

function FieldInput({ field, value, label, subjects, pages=[], onChange }: {
  field: DatabaseColumn; value: DatabaseValue | undefined; label: string; subjects: readonly string[]; pages?: readonly DatabaseNotebookPage[]; onChange: (value: unknown) => void;
}) {
  const suggestion = useId();
  if(field.kind==="relation")return <select className={styles.fieldInput} aria-label={label}
    value={typeof value==="string"?value:""} onChange={e=>onChange(e.target.value)}>
    <option value="">None</option>
    {typeof value==="string"&&value&&!pages.some(page=>page.id===value)&&<option value={value}>Missing page</option>}
    {pages.map(page=><option key={page.id} value={page.id}>{page.title}</option>)}
  </select>;
  if (field.kind === "checkbox") return <input className={styles.checkbox} type="checkbox" checked={value === true} aria-label={label} onChange={e => onChange(e.target.checked)}/>;
  if (field.options) return <select className={styles.fieldInput} aria-label={label} value={typeof value === "string" ? value : ""} onChange={e => onChange(e.target.value)}>
    <option value="">Not set</option>{field.options.map(option => <option key={option} value={option}>{option}</option>)}
  </select>;
  const type = field.kind === "date" ? "date" : field.kind === "number" ? "number" : "text";
  return <>
    <input className={styles.fieldInput} aria-label={label} type={type} value={displayDatabaseCell(value)} maxLength={databaseLimits.characters}
      step={type==="number"?"any":undefined} min={type==="number"?-1e12:undefined} max={type==="number"?1e12:undefined}
      list={field.kind==="subject"&&subjects.length?suggestion:undefined}
      placeholder={field.kind==="tags"?"Comma-separated tags":undefined} onChange={e => onChange(e.currentTarget.value)} />
    {field.kind==="subject"&&Boolean(subjects.length)&&<datalist id={suggestion}>{subjects.map(s => <option key={s} value={s}/>)}</datalist>}
  </>;
}

function RelationLink({ id, pages, onOpenNote }: { id: DatabaseValue|undefined; pages: readonly DatabaseNotebookPage[]; onOpenNote?: (id:string)=>void }) {
  if(!isDatabaseId(id))return null;
  const page=pages.find(item=>item.id===id);
  if(!page)return null;
  return onOpenNote?<button type="button" className={styles.relationLink} aria-label={"Open notebook page: "+page.title} onClick={()=>onOpenNote(id)}><Link2 size={14} aria-hidden /> {page.title}</button>
    : <Link className={styles.relationLink} aria-label={"Open notebook page: "+page.title} href={"/hub?view=notebook&noteId="+encodeURIComponent(id)}><Link2 size={14} aria-hidden /> {page.title}</Link>;
}
function RowMetadata({ row, fields, exclude, pages, onOpenNote }: { row: DatabaseRow; fields: DatabaseColumn[]; exclude?: string; pages:readonly DatabaseNotebookPage[]; onOpenNote?: (id:string)=>void }) {
  const shown = fields.filter(field => field.id!==exclude && row.values[field.id]!==undefined).slice(0,4);
  return shown.length ? <ul className={styles.badges} aria-label="Row details">{shown.map(field => <li key={field.id}>
    <span className="sr-only">{field.title}: </span>{field.kind==="date" ? formatDate(row.values[field.id] as string) : field.kind==="relation"?
      (pages.some(page=>page.id===row.values[field.id])?<RelationLink id={row.values[field.id]} pages={pages} onOpenNote={onOpenNote}/>:"Missing page") :
      displayDatabaseCell(row.values[field.id],field)}
  </li>)}</ul> : null;
}

function RowForm({ row, fields, subjects, pages, existing, feedback, onSave, onDelete, onClose, onInbox }: {
  row: DatabaseRow; fields: DatabaseColumn[]; subjects: readonly string[]; pages: readonly DatabaseNotebookPage[]; existing: boolean;
  onSave: (row: DatabaseRow) => void; onDelete: (row: DatabaseRow) => void; onClose: () => void; onInbox?: (row: DatabaseRow) => void; feedback?: Feedback;
}) {
  const [title, setTitle] = useState(row.title);
  const [values, setValues] = useState<Record<string, DatabaseValue | undefined>>({...row.values});
  const [remove, setRemove] = useState(false);
  function submit(event: FormEvent) {
    event.preventDefault();
    onSave({ ...row, title, values: Object.fromEntries(Object.entries(values).filter((entry): entry is [string, DatabaseValue] => entry[1] !== undefined)) });
  }
  return <form className={styles.dialogForm} onSubmit={submit}>
    <label>Row name<input required maxLength={140} value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Redo cell structure questions" autoFocus /></label>
    <div className={styles.rowFormFields}>{fields.map(field => <label key={field.id}>{field.title}
      <FieldInput label={field.title} field={field} value={values[field.id]} subjects={subjects} pages={pages} onChange={value => setValues(previous => ({ ...previous, [field.id]: value as DatabaseValue }))} />
    </label>)}</div>
    {feedback && <p role={feedback.error?"alert":"status"}>{feedback.text}</p>}
    {remove && <div className={styles.confirm}>
      <strong>Remove this row?</strong>
      <button type="button" className={styles.button} onClick={() => setRemove(false)}>Keep row</button>
      <button type="button" className={styles.danger} onClick={() => onDelete(row)}>Remove row</button>
    </div>}
    <div className={styles.dialogActions}>
      {existing && <button type="button" className={styles.button} onClick={() => setRemove(true)}><Trash2 size={15} aria-hidden /> Delete</button>}
      {onInbox && <button type="button" className={styles.button} onClick={() => onInbox(row)}><ListPlus size={15} aria-hidden /> Add to Study Inbox</button>}
      <button type="button" className={styles.button} onClick={onClose}>Cancel</button>
      <button type="submit" className={styles.primary}>Save row</button>
    </div>
  </form>;
}

type EditableColumn = DatabaseColumn & { optionsText?: string };
function SchemaForm({ state, revision, feedback, onSave, onClose }: {
  state: NotebookDatabaseState; revision: number; feedback?: string;
  onSave: (title:string, columns:DatabaseColumn[], expected:number) => boolean; onClose: () => void;
}) {
  const [title, setTitle] = useState(state.title);
  const [columns, setColumns] = useState<EditableColumn[]>(state.columns.map(column => ({...column,optionsText:column.options?.join(", ")})));
  const [accepted, setAccepted] = useState(false);
  const initialRevision=useRef(revision);
  const compiled = columns.map(column => ({
    id:column.id,title:column.title,kind:column.kind,
    ...(column.kind==="status"||column.kind==="priority" ? {options:(column.optionsText??"").split(",")} : {}),
  }));
  const legal = compiled.map(sanitizeDatabaseColumn);
  const losses = state.rows.reduce((total,row)=>total+state.columns.filter(before => {
    const current = legal.find(column=>column?.id===before.id);
    const original = row.values[before.id];
    return original!==undefined && (!current || normalizeDatabaseCell(current, original)===undefined);
  }).length,0);
  function move(index: number, delta: number) {
    setColumns(previous => {
      const result = [...previous], other = index+delta;
      if (other>=0 && other<result.length) [result[index],result[other]]=[result[other],result[index]];
      return result;
    });
  }
  function patch(id: string, next: Partial<EditableColumn>) { setAccepted(false);setColumns(previous => previous.map(column => column.id===id ? {...column,...next} : column)); }
  return <form className={styles.dialogForm} onSubmit={e => { e.preventDefault(); if (losses && !accepted) return; if(onSave(title,compiled,initialRevision.current))onClose(); }}>
    <label>Database name<input autoFocus required maxLength={100} value={title} onChange={e => setTitle(e.target.value)}/></label>
    <p className={styles.schemaHint}>Name is always the first field. Other fields can be added, reordered, changed or removed.</p>
    <ol className={styles.columns}>{columns.map((field,index) => <li key={field.id}>
      <div className={styles.columnInputs}>
        <label>Field name<input required maxLength={44} value={field.title} onChange={e => patch(field.id,{title:e.target.value})}/></label>
        <label>Type<select aria-label="Type" value={field.kind} onChange={e => {
          const kind=e.target.value as NotebookDatabaseKind; patch(field.id,{kind,optionsText:defaultDatabaseOptions(kind).join(", ")});
        }}>{notebookDatabaseKinds.map(kind => <option key={kind} value={kind}>{databaseKindLabel[kind]}</option>)}</select></label>
      </div>
      {(field.kind==="status"||field.kind==="priority")&&<label>Options, separated by commas
        <input maxLength={500} value={field.optionsText??""} onChange={e => patch(field.id,{optionsText:e.target.value})} placeholder={defaultDatabaseOptions(field.kind).join(", ")}/></label>}
      <div className={styles.actions}>
        <button className={styles.button} type="button" disabled={index===0} aria-label={"Move "+(field.title||"field")+" up"} onClick={() => move(index,-1)}>↑</button>
        <button className={styles.button} type="button" disabled={index===columns.length-1} aria-label={"Move "+(field.title||"field")+" down"} onClick={() => move(index,1)}>↓</button>
        <button className={styles.button} type="button" aria-label={"Remove "+(field.title||"field")} onClick={() => { setAccepted(false);setColumns(previous => previous.filter(item => item.id!==field.id)); }}><Trash2 size={16} aria-hidden /></button>
      </div>
    </li>)}</ol>
    <button className={styles.button} type="button" disabled={columns.length>=databaseLimits.fields} onClick={() => {
      setColumns(previous => [...previous,{id:newDatabaseId(),title:"",kind:"text"}]);
    }}><Plus size={15} aria-hidden /> Add field</button>
    {Boolean(losses) && <label className={styles.confirm}>
      <input type="checkbox" checked={accepted} onChange={e => setAccepted(e.target.checked)} />
      I understand these field changes will clear {losses} {losses===1?"value":"values"}.
    </label>}
    {feedback && <p role="alert">{feedback}</p>}
    <div className={styles.dialogActions}>
      <button className={styles.button} type="button" onClick={onClose}>Cancel</button>
      <button className={styles.primary} type="submit" disabled={Boolean(losses&&!accepted)}>Save fields</button>
    </div>
  </form>;
}

function DatabaseDialog({ title, onClose, children }: { title:string; onClose:()=>void; children:ReactNode }) {
  const ref=useRef<HTMLDialogElement>(null);
  const id=useId();
  useEffect(() => {
    const dialog=ref.current, from=document.activeElement instanceof HTMLElement?document.activeElement:null;
    if(dialog&&!dialog.open)dialog.showModal();
    return () => { if(dialog?.open)dialog.close();from?.focus({preventScroll:true}); };
  },[]);
  return <dialog ref={ref} className={styles.dialog} aria-labelledby={id} onCancel={e => {e.preventDefault();onClose();}}>
    <header><h2 id={id}>{title}</h2><button type="button" className={styles.button} onClick={onClose} aria-label="Close dialog"><X size={18} aria-hidden /></button></header>
    {children}
  </dialog>;
}

function download(text: string, name: string, type: string) {
  const url=URL.createObjectURL(new Blob([text],{type})), link=document.createElement("a");
  link.href=url; link.download=name;document.body.append(link);link.click();link.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000);
}

function SavedViewForm({items,active,feedback,onSave,onOpen,onRename,onUpdate,onRemove}:{
  items:readonly DatabaseSavedView[];active?:string;feedback?:Feedback;
  onSave:(title:string)=>boolean;onOpen:(item:DatabaseSavedView)=>void;onRename:(item:DatabaseSavedView,title:string)=>boolean;
  onUpdate:(item:DatabaseSavedView)=>boolean;onRemove:(item:DatabaseSavedView)=>void;
}) {
  const [title,setTitle]=useState("");
  const [rename,setRename]=useState<{id:string;title:string}>();
  return <div className={styles.savedManager}>
    <p>Save a layout, filters, sort and grouping together. All views share the same rows and fields.</p>
    <form className={styles.savedForm} onSubmit={e=>{e.preventDefault();if(onSave(title))setTitle("");}}>
      <label>New view name<input aria-label="New view name" value={title} required maxLength={50} placeholder="e.g. Biology deadlines" onChange={e=>setTitle(e.target.value)}/></label>
      <button type="submit" className={styles.primary} disabled={items.length>=databaseLimits.savedViews}>Save new view</button>
    </form>
    {items.length?<ul>{items.map(item=><li key={item.id}>
      {rename?.id===item.id?<form className={styles.savedForm} onSubmit={e=>{e.preventDefault();if(onRename(item,rename.title))setRename(undefined);}}>
        <label>Rename view<input aria-label="Rename view" value={rename.title} required maxLength={50} onChange={e=>setRename({...rename,title:e.target.value})}/></label>
        <button className={styles.button} type="submit">Save name</button>
        <button className={styles.button} type="button" onClick={()=>setRename(undefined)}>Cancel</button>
      </form>:<>
        <p><strong>{item.title}</strong>{item.id===active&&<span> · Open</span>}</p>
        <p>{item.view==="board"?"Board":item.view==="dates"?"By date":"Table"}{item.filter?" · Filtered":""}{item.sort?" · Sorted":""}</p>
        <div className={styles.actions}>
          <button type="button" className={styles.button} aria-label={"Open view: "+item.title} onClick={()=>onOpen(item)}>Open</button>
          <button type="button" className={styles.button} aria-label={"Rename view: "+item.title} onClick={()=>setRename({id:item.id,title:item.title})}>Rename</button>
          {item.id===active&&<button className={styles.button} type="button" onClick={()=>onUpdate(item)}>Update from current layout</button>}
          <button type="button" className={styles.button} aria-label={"Remove view: "+item.title} onClick={()=>onRemove(item)}><Trash2 size={15} aria-hidden /></button>
        </div>
      </>}
    </li>)}</ul>:<p>No saved views yet.</p>}
    {feedback&&<p role={feedback.error?"alert":"status"}>{feedback.text}</p>}
  </div>;
}
