"use client";

import { useId, useRef, useState } from "react";
import { CalendarDays, CheckCircle2, Download, FileUp, Info, Link2, Search, ShieldCheck } from "lucide-react";
import Link from "next/link";
import type { StudySubject } from "@/lib/studyWorkspace";
import {
  SCHOOL_IMPORT_CSV_TEMPLATE, SCHOOL_IMPORT_MAX_BYTES, SCHOOL_IMPORT_SOURCES,
  matchImportedSchoolSubject, parseSchoolImport, schoolImportKey, validSchoolDate,
  type SchoolImportResult, type SchoolImportRow, type SchoolImportSource,
} from "@/lib/schoolImport";
import { SchoolTimetableImport } from "./SchoolTimetableImport";
import { localSchoolZone, validSchoolClock } from "@/lib/schoolImportTime";
import { importSchoolAssignments, readSchoolAssignmentExternalIds, type SchoolAssignmentDraft } from "@/lib/studentAssignmentsStorage";

const card = "hub-card min-w-0 p-4 sm:p-5";
const input = "block min-h-11 w-full min-w-0 rounded-xl border border-[var(--surface-border-strong)] bg-primary px-3 py-2 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-accent";
const button = "hub-soft inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-accent";
const strongButton = button + " border border-accent bg-accent/10 text-accent";
const label = "grid min-w-0 gap-1.5 text-xs font-semibold";

export function SchoolImports({owner, subjects}: {owner: string; subjects: readonly StudySubject[]}) {
  // A different authenticated profile gets a fresh, uncommitted preview.
  return <SchoolImportModes key={owner} owner={owner} subjects={subjects}/>;
}

function SchoolImportModes({owner,subjects}:{owner:string;subjects:readonly StudySubject[]}){
  const [mode,setMode]=useState<"deadlines"|"timetable">("deadlines");
  return <div className="grid gap-3 min-w-0">
    <div role="group" aria-label="School import type" className="hub-card flex flex-wrap gap-2 p-2">
      <button className={mode==="deadlines"?strongButton:button} type="button" aria-pressed={mode==="deadlines"} onClick={()=>setMode("deadlines")}>Homework deadlines</button>
      <button className={mode==="timetable"?strongButton:button} type="button" aria-pressed={mode==="timetable"} onClick={()=>setMode("timetable")}>Weekly timetable</button>
    </div>
    {mode==="deadlines"?<SchoolImportWorkspace owner={owner} subjects={subjects}/>:<SchoolTimetableImport owner={owner} subjects={subjects}/>}
  </div>;
}

function SchoolImportWorkspace({owner, subjects}: {owner: string; subjects: readonly StudySubject[]}) {
  const id = useId();
  const [source, setSource] = useState<SchoolImportSource>("Google Classroom");
  const [paste, setPaste] = useState("");
  const [preview, setPreview] = useState<SchoolImportResult>();
  const [fileName, setFileName] = useState("");
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [existing, setExisting] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState("");
  const [permission, setPermission] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [reading, setReading] = useState(false);
  const generation = useRef(0);
  const [deviceZone] = useState(localSchoolZone);
  const selectedSource = SCHOOL_IMPORT_SOURCES.find(s => s.id === source)!;
  const getExisting = () => new Set(readSchoolAssignmentExternalIds(owner).map(entry => schoolImportKey(entry as Pick<SchoolImportRow, "source" | "externalId">)));
  const resetPreview = () => {
    generation.current++;
    setReading(false); setPreview(undefined); setFileName(""); setChecked(new Set()); setExisting(new Set());
    setQuery(""); setPermission(false); setStatus(""); setError("");
  };
  function changeSource(value: SchoolImportSource) {
    resetPreview(); setPaste(""); setSource(value);
  }
  function review(text: string, name: string) {
    setError(""); setStatus(""); setPermission(false); setChecked(new Set()); setQuery("");
    try {
      const result = parseSchoolImport(text, source, name, deviceZone);
      result.rows = result.rows.map(row => ({ ...row, subjectPath: matchImportedSchoolSubject(row.subject, subjects) }));
      setPreview(result); setExisting(getExisting()); setFileName(name);
      setStatus(result.rows.length ? result.rows.length + (result.rows.length === 1 ? " entry ready for review." : " entries ready for review.") : "No importable entries found. See the notes below.");
    } catch (err) {
      setPreview(undefined);
      setError(err instanceof Error ? err.message : "Couldn’t read this snapshot.");
    }
  }
  async function readFile(file?: File) {
    if (!file) return;
    resetPreview(); setPaste("");
    const version = generation.current;
    if (file.size > SCHOOL_IMPORT_MAX_BYTES) { setError("This file exceeds 2 MB. Split the snapshot or export a shorter date range."); return; }
    if (!/\.(csv|ics)$/i.test(file.name)) { setError("Choose an individual .csv or .ics file. Unzip a downloaded archive before choosing the calendar file."); return; }
    setReading(true);
    try {
      const text = await file.text();
      if (generation.current === version) review(text, file.name);
    } catch { if (generation.current === version) setError("This file couldn’t be read. Please choose it again."); }
    finally { if (generation.current === version) setReading(false); }
  }
  function reviewPaste() {
    generation.current++;
    setReading(false);
    review(paste, "Pasted snapshot");
  }
  function editRow(key: string, patch: Partial<Pick<SchoolImportRow, "dueDate" | "dueTime" | "subjectPath">>) {
    setPreview(previous => previous && { ...previous, rows: previous.rows.map(row => {
      if(schoolImportKey(row)!==key)return row;
      if("dueDate" in patch||"dueTime" in patch) {
        const updated={...row,...patch,dueAt:undefined};
        return {...updated,dueTime:updated.dueDate?updated.dueTime:undefined,deadlineMode:updated.dueTime?"floating":"date"};
      }
      return {...row,...patch};
    }) });
  }
  function confirmLocalDeadline(key:string){
    setPreview(previous=>previous&&{...previous,rows:previous.rows.map(row=>schoolImportKey(row)===key?{...row,dueAt:undefined,deadlineMode:row.dueDate&&row.dueTime?"floating":"date"}:row)});
  }
  function toggleRow(key: string) {
    if (existing.has(key)) return;
    setChecked(previous => {
      const next = new Set(previous);
      if (next.has(key)) next.delete(key); else next.add(key);
      return next;
    });
  }
  const rows = preview?.rows ?? [];
  const filtered = rows.filter(row => !query.trim() || [row.title, row.subject, row.dueDate, subjects.find(subject => subject.path === row.subjectPath)?.name].some(value => value?.toLowerCase().includes(query.trim().toLowerCase())));
  const selectedRows = rows.filter(row => checked.has(schoolImportKey(row)) && !existing.has(schoolImportKey(row)));
  const existingCount = rows.filter(row => existing.has(schoolImportKey(row))).length;
  const invalidDate = selectedRows.some(row => Boolean(row.dueDate&&!validSchoolDate(row.dueDate))||Boolean(row.dueTime&&(!row.dueDate||!validSchoolClock(row.dueTime))));
  const unresolved = selectedRows.filter(row=>row.deadlineMode==="needs-review").length;
  function importSelected() {
    if (!permission || !selectedRows.length || invalidDate || unresolved || !owner) return;
    const drafts: SchoolAssignmentDraft[] = selectedRows.map(row => ({
      externalId: row.externalId, source: row.source, title: row.title, dueDate: row.dueDate, dueTime:row.dueTime, dueAt:row.dueAt,
      subjectPath: row.subjectPath && subjects.some(subject => subject.path === row.subjectPath) ? row.subjectPath : undefined,
      instructions: [row.sourceTime ? "Original exported deadline time (check in the school platform): " + row.sourceTime : "", row.instructions || ""].filter(Boolean).join("\n\n") || undefined,
      link: row.link, estimateMinutes: row.estimateMinutes,
    }));
    try {
      const result = importSchoolAssignments(owner, drafts);
      const nowExisting = getExisting();
      setExisting(nowExisting);
      setChecked(previous => new Set([...previous].filter(key => !nowExisting.has(key))));
      setPermission(false);
      setStatus(result.added + (result.added === 1 ? " assignment imported" : " assignments imported") + (result.skipped ? " · " + result.skipped + " already present or skipped" : "") + ".");
      setError(result.error || "");
    } catch {
      setError("Your browser couldn’t save these entries. Nothing will be uploaded to your school.");
    }
  }
  function downloadTemplate() {
    const url = URL.createObjectURL(new Blob([SCHOOL_IMPORT_CSV_TEMPLATE], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = "elevateu-school-assignments-template.csv";
    document.body.appendChild(anchor); anchor.click(); anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }
  return <div className="grid min-w-0 gap-4" aria-labelledby={id+"heading"}>
    <section className={card}>
      <div className="flex flex-wrap items-start gap-3">
        <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-accent/10 text-accent"><CalendarDays size={24} aria-hidden/></div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-secondary">My Desk · Schoolwork</p>
          <h2 id={id+"heading"} className="mt-1 text-xl font-bold">School imports</h2>
          <p className="mt-1 text-sm leading-relaxed text-secondary">Bring school deadlines into your Assignment tracker without giving ElevateU your school account access.</p>
        </div>
        <span className="rounded-full border border-[var(--surface-border)] px-2 py-1 text-xs font-semibold"><ShieldCheck className="mr-1 inline size-3.5 text-accent" aria-hidden/> Private snapshot</span>
      </div>
      <div className="mt-4 rounded-xl border border-[var(--surface-border)] bg-primary p-3 text-sm leading-relaxed">
        <p className="font-semibold">No accounts connected</p>
        <p className="mt-1 text-secondary">Choose a file from your device, review it, then select the deadlines you want to copy. Imported assignments stay in this browser for your profile. This does not send work to school, mark anything submitted, check live grades or automatically synchronise.</p>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-secondary">
        <Link className="font-semibold text-accent underline underline-offset-2" href="/hub?view=plan">Open Plan</Link>
        <span>for ordinary timetable/calendar events instead of assignment deadlines.</span>
      </div>
    </section>

    <section className={card} aria-labelledby={id+"choose"}>
      <h3 id={id+"choose"} className="text-base font-bold">1. Choose your source</h3>
      <fieldset className="mt-3 grid gap-2 sm:grid-cols-2" aria-label="School source">
        {SCHOOL_IMPORT_SOURCES.map(option => <label key={option.id} className={"flex cursor-pointer items-center gap-2 rounded-xl border p-3 text-sm font-semibold focus-within:outline-2 focus-within:outline-accent " + (source === option.id ? "border-accent bg-accent/5" : "border-[var(--surface-border)]")}>
          <input type="radio" className="size-4 accent-[var(--color-accent)]" name={id+"source"} checked={source === option.id} onChange={() => changeSource(option.id)} value={option.id}/>
          {option.name}
        </label>)}
      </fieldset>
      <div className="mt-3 rounded-xl border border-[var(--surface-border)] p-3">
        <p className="text-sm leading-relaxed text-secondary">{selectedSource.detail}</p>
        <div className="mt-2 flex flex-wrap gap-3">{selectedSource.links.map(link => <a className="inline-flex items-center gap-1 text-xs font-semibold text-accent underline underline-offset-2" href={link.href} key={link.href}><Link2 size={13} aria-hidden/>{link.name}</a>)}</div>
      </div>
      <p className="mt-2 text-xs text-secondary">Export permissions vary by school. If an export is unavailable, use your own CSV, rather than changing sharing settings or disclosing login details.</p>
    </section>

    <section className={card} aria-labelledby={id+"load"}>
      <h3 id={id+"load"} className="text-base font-bold">2. Open a snapshot</h3>
      <p className="mt-1 text-sm text-secondary">Individual .ics or .csv files, up to 2 MB and 500 entries. CSV dates use YYYY-MM-DD; optional times use HH:mm and a timezone such as Europe/London. Calendar rows may also contain normal classes or events; you decide what counts as homework.</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <label className={"flex min-h-20 cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[var(--surface-border-strong)] px-3 py-4 text-sm font-semibold hover:border-accent focus-within:outline-2 focus-within:outline-accent" + (reading ? " opacity-50" : "")}>
          <FileUp size={21} aria-hidden/>{reading ? "Reading file…" : "Choose .ics or .csv file"}
          <input className="sr-only" aria-label="Choose school snapshot file" type="file" accept=".csv,.ics,text/csv,text/calendar" disabled={reading} onChange={event => { void readFile(event.target.files?.[0]); event.target.value = ""; }}/>
        </label>
        <button className={button} type="button" onClick={downloadTemplate}><Download size={18} aria-hidden/> Download CSV template</button>
      </div>
      <details className="mt-3 rounded-xl border border-[var(--surface-border)] p-3">
        <summary className="min-h-8 cursor-pointer text-sm font-semibold">Paste CSV or iCalendar text instead</summary>
        <p className="mt-1 text-xs leading-relaxed text-secondary">Paste the file’s text, not a calendar feed URL. CSV columns: title, due_date, due_time, time_zone, subject, instructions, link, estimate_minutes, external_id. Only title is required; a date uses YYYY-MM-DD, with optional HH:mm time and an IANA timezone (e.g. Europe/London). Alternatively use due_at with an ISO date-time and explicit timezone instead of those three columns. Optional external IDs keep repeated imports deduplicated even when details in the original change.</p>
        <label className={label+" mt-3"}>Snapshot text<textarea className={input+" min-h-28 font-mono"} value={paste} maxLength={SCHOOL_IMPORT_MAX_BYTES} placeholder="title,due_date,subject&#10;Biology essay,2027-01-21,Biology" onChange={event => setPaste(event.target.value)}/></label>
        <button className={strongButton+" mt-2"} type="button" disabled={!paste.trim() || reading} onClick={reviewPaste}>Preview pasted snapshot</button>
      </details>
      {error && <p className="mt-3 rounded-lg border border-red-500/40 p-3 text-sm" role="alert">{error}</p>}
      {status && <p className="mt-3 text-sm font-semibold" role="status">{status}</p>}
    </section>

    {preview && <section className={card} aria-labelledby={id+"review"}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 id={id+"review"} className="text-base font-bold">3. Review and choose deadlines</h3>
          <p className="mt-1 break-all text-xs text-secondary">{fileName} · {preview.format.toUpperCase()} · {source}</p>
        </div>
        <button className={button} type="button" onClick={resetPreview}>Discard preview</button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2" aria-label="Snapshot counts">
        {[["Entries", rows.length], ["Already imported", existingCount], ["File duplicates", preview.duplicateCount], ["Skipped", preview.skippedCount]].map(([name, count]) => <span key={name} className="rounded-full border border-[var(--surface-border)] px-2.5 py-1 text-xs text-secondary"><strong className="text-foreground">{count}</strong> {name}</span>)}
      </div>
      {preview.warnings.length > 0 && <details className="mt-3 rounded-xl border border-amber-500/40 p-3" open>
        <summary className="flex cursor-pointer items-center gap-2 text-sm font-semibold"><Info size={16} aria-hidden/> Review notes</summary>
        <ul className="ml-4 mt-2 list-disc space-y-1 text-xs leading-relaxed text-secondary">{preview.warnings.map((warning, index) => <li key={index}>{warning}</li>)}</ul>
      </details>}
      {rows.length > 0 && <>
        <div className="mt-4 flex flex-wrap items-end gap-2">
          <label className={label+" flex-1 basis-48"}>
            Filter entries
            <span className="relative"><Search size={16} aria-hidden className="pointer-events-none absolute left-3 top-3.5 text-secondary"/><input className={input+" pl-9"} type="search" value={query} placeholder="Title, subject or date" onChange={event => setQuery(event.target.value)}/></span>
          </label>
          <button type="button" className={button} disabled={!filtered.some(row => !existing.has(schoolImportKey(row)))} onClick={() => setChecked(previous => new Set([...previous, ...filtered.filter(row => !existing.has(schoolImportKey(row))).map(schoolImportKey)]))}>Select shown entries</button>
          <button type="button" className={button} disabled={!checked.size} onClick={() => setChecked(new Set())}>Clear selection</button>
        </div>
        <p className="mt-2 text-sm font-semibold" aria-live="polite">{selectedRows.length} selected · {filtered.length} shown</p>
        <ul className="mt-3 grid gap-2" aria-label="Preview assignments">
          {filtered.map(row => {
            const key = schoolImportKey(row), duplicate = existing.has(key), selected = checked.has(key) && !duplicate;
            const kind = row.kind === "calendar-event" ? "Calendar event" : row.kind === "calendar-task" ? "Calendar task" : "CSV assignment";
            return <li key={key} className={"min-w-0 rounded-xl border p-3 " + (selected ? "border-accent bg-accent/5" : "border-[var(--surface-border)]")}>
              <div className="flex items-start gap-2">
                <input type="checkbox" className="mt-1 size-5 shrink-0 accent-[var(--color-accent)]" checked={selected} disabled={duplicate} aria-label={"Select " + row.title} onChange={() => toggleRow(key)}/>
                <div className="min-w-0 flex-1">
                  <p className="break-words font-semibold">{row.title}</p>
                  <p className="mt-1 flex flex-wrap items-center gap-1 text-xs text-secondary">{kind}{row.subject ? " · Source subject: " + row.subject : ""}{row.estimateMinutes ? " · " + row.estimateMinutes + " min estimate" : ""}
                    {duplicate && <span className="inline-flex items-center gap-1 rounded-full border border-[var(--surface-border)] px-2 py-0.5 font-semibold text-accent"><CheckCircle2 size={12} aria-hidden/> Already imported</span>}
                  </p>
                  {row.sourceTime && <p className="mt-1 text-xs text-secondary">Exported time: {row.sourceTime}</p>}
                  {row.deadlineMode==="instant"&&<p className="mt-1 text-xs font-semibold text-accent">Exact instant retained · mapped to {deviceZone||"this device"}</p>}
                  {row.deadlineMode==="floating"&&row.dueTime&&<p className="mt-1 text-xs text-secondary">Local deadline time · check this matches the school platform.</p>}
                  {row.deadlineMode==="needs-review"&&<div className="mt-2 rounded-lg border border-amber-500/40 p-2 text-xs"><p className="font-semibold">Timezone unclear. Confirm or change the date and time below before importing.</p><button type="button" disabled={duplicate} className={button+" mt-1"} onClick={()=>confirmLocalDeadline(key)}>Use shown local date/time</button></div>}
                  {row.kind==="calendar-event"&&<p className="mt-1 text-xs text-secondary">Calendar start used as a suggested deadline, not a guaranteed assignment due date.</p>}
                </div>
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                <label className={label}>Due date<input className={input} aria-label={"Due date for " + row.title} type="date" min="2000-01-01" max="2099-12-31" value={row.dueDate || ""} disabled={duplicate} onChange={event => editRow(key, {dueDate: event.target.value || undefined})}/></label>
                <label className={label}>Due time (local, optional)<input className={input} aria-label={"Due time for "+row.title} type="time" value={row.dueTime||""} disabled={duplicate||!row.dueDate} onChange={event=>editRow(key,{dueTime:event.target.value||undefined})}/></label>
                <label className={label}>Subject<select className={input} aria-label={"Subject for " + row.title} value={row.subjectPath || ""} disabled={duplicate} onChange={event => editRow(key, {subjectPath: event.target.value || undefined})}>
                  <option value="">Unassigned</option>
                  {subjects.map(subject => <option key={subject.path} value={subject.path}>{subject.name} · {subject.level} {subject.board}</option>)}
                </select></label>
              </div>
              {(row.instructions || row.link) && <details className="mt-2 text-xs">
                <summary className="min-h-8 cursor-pointer font-semibold">Source details</summary>
                {row.instructions && <p className="max-h-32 overflow-auto whitespace-pre-wrap break-words text-secondary">{row.instructions}</p>}
                {row.link && <p className="mt-2 break-all text-secondary">Original link: {row.link}</p>}
              </details>}
            </li>;
          })}
        </ul>
        {!filtered.length && <p className="mt-3 text-sm text-secondary">No entries match your filter.</p>}
        <div className="mt-4 grid gap-3 rounded-xl border border-[var(--surface-border)] p-3">
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-[var(--color-accent)]" checked={permission} onChange={event => setPermission(event.target.checked)}/>
            <span>I have permission to copy these school deadlines. I’ve checked the selected dates and times, and want to add them to my private Assignment tracker.</span>
          </label>
          {invalidDate && <p role="alert" className="text-sm">One of the selected due dates or times is invalid.</p>}
          {unresolved>0 && <p role="alert" className="text-sm">{unresolved} selected timezone {unresolved===1?"needs":"need"} confirmation.</p>}
          <div className="flex flex-wrap gap-2">
            <button className={strongButton} type="button" disabled={!selectedRows.length || !permission || invalidDate || unresolved>0 || !owner} onClick={importSelected}><CheckCircle2 size={17} aria-hidden/> Import {selectedRows.length || ""} selected {selectedRows.length === 1 ? "deadline" : "deadlines"}</button>
            <Link className={button} href="/hub?view=assignments">Open Assignments</Link>
          </div>
          <p className="text-xs leading-relaxed text-secondary">Re-importing the same source and ID won’t overwrite existing assignments. For a changed school deadline, edit the existing assignment after checking the school platform.</p>
          {status && <p className="text-sm font-semibold" role="status">{status}</p>}
          {error && <p role="alert" className="text-sm">{error}</p>}
        </div>
      </>}
    </section>}
  </div>;
}
