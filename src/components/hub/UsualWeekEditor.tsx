"use client";

import Link from "next/link";
import { CalendarRange, Pencil, Plus, X, MapPin, UserRound, CalendarDays, Clock3, ExternalLink } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type PointerEvent } from "react";
import {
  cleanUsualWeekSlot, mondayForUsualDate, usualTimeLabel, usualTimeMinutes, usualWeekColors, usualWeekDays,
  usualWeekDayIndex, usualWeekKinds, usualWeekCycleLabel, usualWeekCycleLength, activeUsualWeekLabels, usualWeekLimit, visibleUsualWeekSlots,
  isAcademicDate, safeUsualWeekLink, usualWeekTermOnly, cleanAcademicDateRange, academicTermLimit, academicHolidayLimit, schoolClosureForDate, academicTermForDate, nextUsualWeekEvents,
  type UsualWeek, type UsualWeekColor, type UsualWeekKind, type UsualWeekSlot, type UsualWeekLetter,type AcademicDateRange,
} from "@/lib/usualWeek";
import styles from "./UsualWeekEditor.module.css";

const defaultColors: Record<UsualWeekKind, UsualWeekColor> = { lesson: "blue", club: "mint", commitment: "peach", free: "slate" };
const minuteStep = 15;
type Range = { day: number; from: number; to: number };
type Subject = { path: string; name: string; level?: string; board?: string };
type Props = {
  timetable: UsualWeek; onSave: (next: UsualWeek) => boolean;
  referenceDate: string; subjects?: readonly Subject[]; initialEventId?: string;
};
const fields = "mt-1 min-h-11 w-full rounded-lg border border-[var(--surface-border-strong)] bg-primary px-2 text-sm";
const colorNames = Object.keys(usualWeekColors) as UsualWeekColor[];

export function UsualWeekEditor({ timetable, onSave, referenceDate, subjects = [], initialEventId }: Props) {
  const initial = timetable.slots.find(slot => slot.id === initialEventId);
  const [week, setWeek] = useState<UsualWeekLetter>(initial?.week&&initial.week!=="both"?initial.week:usualWeekCycleLabel(timetable,referenceDate)??"A");
  const [draft, setDraft] = useState<UsualWeekSlot | null>(initial ?? null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [selecting, setSelecting] = useState<Range>();
  const [confirmRemove, setConfirmRemove] = useState(false);
  const drag = useRef<(Range & { pointer: number }) | undefined>(undefined);
  const dialog = useRef<HTMLDialogElement>(null);
  const cycle=usualWeekCycleLength(timetable),weeks=activeUsualWeekLabels(timetable),viewWeek=weeks.includes(week)?week:"A";
  const slots = visibleUsualWeekSlots(timetable, viewWeek);
  const inactive=timetable.slots.filter(slot=>slot.week!=="both"&&!weeks.includes(slot.week)).length;
  const minHour = Math.min(8, ...slots.map(slot => Math.floor(usualTimeMinutes(slot.start) / 60)));
  const maxHour = Math.max(20, ...slots.map(slot => Math.ceil((usualTimeMinutes(slot.start) + slot.duration) / 60)));
  const span = (maxHour - minHour) * 60;
  const hours = Array.from({ length: maxHour - minHour }, (_, i) => minHour + i);
  const isExisting = Boolean(draft && timetable.slots.some(slot => slot.id === draft.id));
  const open = Boolean(draft);

  useEffect(() => {
    const node = dialog.current;
    if (!node || !open || node.open) return;
    const previous = document.activeElement;
    node.showModal();
    return () => { node.close(); if (previous instanceof HTMLElement) previous.focus(); };
  }, [open]);

  function save(next: UsualWeek, okMessage: string) {
    if (!onSave(next)) { setError("Couldn’t save the timetable on this device."); return false; }
    setError("");
    setMessage(okMessage);
    return true;
  }
  function changeRotation(count:number) {
    const anchor = timetable.anchor || mondayForUsualDate(referenceDate);
    if(count>1&&!anchor){setError("Choose a valid calendar date before enabling rotation.");return;}
    if(save({...timetable,mode:count===1?"weekly":"alternating",anchor,...(count>1&&{cycleLength:count})},count===1?"Weekly timetable enabled. Other rotation weeks are retained.":count+"-week rotation enabled."))setWeek("A");
  }
  function changeAnchor(value: string) {
    const anchor = mondayForUsualDate(value);
    if (anchor) save({ ...timetable, anchor }, "Week A starting date updated.");
  }
  function begin(day?: number, start = 9 * 60, duration = 60) {
    if (timetable.slots.length >= usualWeekLimit) { setError("This timetable is full. Remove a block before adding another."); return; }
    const index = usualWeekDayIndex(referenceDate);
    setError(""); setConfirmRemove(false);
    setDraft({ id: crypto.randomUUID(), title: "", day: day ?? (Number.isFinite(index) ? index : 0),
      start: usualTimeLabel(start), duration, kind: "lesson", color: "blue", week: timetable.mode === "weekly" ? "both" : viewWeek });
  }
  function edit(slot: UsualWeekSlot) { setError(""); setConfirmRemove(false); setDraft(slot); }
  function close() { setDraft(null); setError(""); setConfirmRemove(false); }
  function update<K extends keyof UsualWeekSlot>(key: K, value: UsualWeekSlot[K]) {
    setDraft(current => current && ({ ...current, [key]: value }));
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;
    if(draft.startDate&&!isAcademicDate(draft.startDate)||draft.endDate&&!isAcademicDate(draft.endDate)||draft.startDate&&draft.endDate&&draft.endDate<draft.startDate){setError("Enter a valid class start and end date, in order.");return;}
    if(draft.link&&!safeUsualWeekLink(draft.link)){setError("Enter a complete https:// link without user credentials.");return;}
    const fallback = subjects.find(subject => subject.path === draft.subjectPath)?.name;
    const slot = cleanUsualWeekSlot({ ...draft, title: draft.title.trim() || fallback || (draft.kind === "free" ? "Free period" : "") });
    if (!slot) { setError("Enter a name and a valid start and length. A block must end by midnight."); return; }
    const next = isExisting ? timetable.slots.map(item => item.id === slot.id ? slot : item) : [...timetable.slots, slot];
    if (save({ ...timetable, slots: next }, isExisting ? "Timetable block updated." : "Timetable block added.")) close();
  }
  function remove() {
    if (!draft) return;
    if (!confirmRemove) { setConfirmRemove(true); return; }
    if (save({ ...timetable, slots: timetable.slots.filter(slot => slot.id !== draft.id) }, "Timetable block removed.")) close();
  }
  function minuteAt(event: PointerEvent<HTMLButtonElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const minute = Math.floor((event.clientY - box.top) / box.height * span / minuteStep) * minuteStep;
    return minHour * 60 + Math.max(0, Math.min(span - minuteStep, minute));
  }
  function startRange(event: PointerEvent<HTMLButtonElement>, day: number) {
    if (event.button !== 0) return;
    const at = minuteAt(event);
    drag.current = { day, from: at, to: at, pointer: event.pointerId };
    if (event.pointerType !== "touch") {
      event.currentTarget.setPointerCapture(event.pointerId);
      setSelecting({ day, from: at, to: at });
    }
  }
  function moveRange(event: PointerEvent<HTMLButtonElement>) {
    if (event.pointerType === "touch" || drag.current?.pointer !== event.pointerId) return;
    const next = { ...drag.current, to: minuteAt(event) };
    drag.current = next;
    setSelecting(next);
  }
  function finishRange(event: PointerEvent<HTMLButtonElement>) {
    const range = drag.current;
    if (!range || range.pointer !== event.pointerId) return;
    drag.current = undefined;
    setSelecting(undefined);
    const end = event.pointerType === "touch" ? range.from : minuteAt(event);
    const start = Math.min(range.from, end);
    begin(range.day, start, range.from === end ? Math.min(60, 1440 - start) : Math.abs(end - range.from) + minuteStep);
  }
  const position = (start: number, duration: number) => ({
    top: `${(start - minHour * 60) / span * 100}%`,
    height: `${duration / span * 100}%`,
  });

  return <section className={styles.editor} aria-label="My usual week">
    <header className={styles.heading}>
      <div><h3><CalendarRange size={19} aria-hidden="true" /> My school timetable</h3><p>Build your recurring school week, clubs and commitments. Your planner follows school terms, holidays and the rotation below.</p><Link className="hub-link" href="/hub?view=school-day">Move or cancel a single occurrence in the School Planner</Link></div>
      <button type="button" className="hub-soft min-h-11" onClick={() => begin()}><Plus size={16} aria-hidden="true" /> Add timetable block</button>
    </header>
    <div className={styles.options}>
      <label className={styles.anchor}>Rotation <select aria-label="Timetable rotation length" className={fields} value={cycle} onChange={event=>changeRotation(Number(event.target.value))}>{[1,2,3,4,5,6,7,8].map(count=><option key={count} value={count}>{count===1?"Weekly":count+"-week rotation"}</option>)}</select></label>
      {timetable.mode === "alternating" && <>
        <div className={styles.switcher} aria-label="Week to edit">
          {weeks.map(label => <button key={label} type="button" aria-pressed={viewWeek === label} onClick={() => setWeek(label)}>Week {label}</button>)}
        </div>
        <label className={styles.anchor}>Week A starts on <input aria-describedby="usual-week-anchor-help" type="date" value={timetable.anchor} onChange={event => changeAnchor(event.target.value)} /></label>
        <span id="usual-week-anchor-help" className={styles.help}>A date within Week A is saved as its Monday. The rotation follows calendar weeks, including holidays. Reset the anchor if your school uses a different cycle after a break.</span>
      </>}
    </div>
    {inactive>0&&<p className={styles.help}>{inactive} block{inactive===1?" is":"s are"} retained in inactive rotation weeks. Increase the rotation length to include them again.</p>}
    <AcademicCalendarPanel timetable={timetable} referenceDate={referenceDate} onSave={onSave}/>
    <p className={styles.help}>Click or drag on the template grid to add a block. Free periods won’t block study time. Select a rotation week above to edit its template.</p>
    <div className={styles.scroll} role="region" aria-label="Usual week timetable" tabIndex={0}>
      <div className={styles.grid}>
        <span className={styles.clockHeading} aria-hidden="true" />
        {usualWeekDays.map(day => <div key={day} className={styles.dayHead}>{day.slice(0, 3)}</div>)}
        <div aria-hidden="true" className={styles.ruler} style={{ height: hours.length * 38 }}>
          {hours.map(hour => <span key={hour} style={{ top: (hour - minHour) * 38 }}>{usualTimeLabel(hour * 60)}</span>)}
        </div>
        {usualWeekDays.map((day, i) => <div key={day} className={styles.column} style={{ height: hours.length * 38 }}>
          <button className={styles.blank} type="button" aria-label={`Add a block on ${day}`}
            onPointerDown={event => startRange(event, i)} onPointerMove={moveRange} onPointerUp={finishRange}
            onPointerCancel={() => { drag.current = undefined; setSelecting(undefined); }}
            onClick={event => { if (event.detail === 0) begin(i, minHour * 60); }} />
          {selecting?.day === i && <span aria-hidden="true" className={styles.selection}
            style={position(Math.min(selecting.from, selecting.to), Math.abs(selecting.to - selecting.from) + minuteStep)} />}
          {slots.filter(slot => slot.day === i).sort((a, b) => a.start.localeCompare(b.start)).map(slot =>
            <button key={slot.id} type="button" data-color={slot.color} data-kind={slot.kind} className={styles.event}
              aria-label={`${slot.title}, ${day} at ${slot.start}, ${slot.duration} minutes. Edit block`}
              title={[slot.title,slot.start,slot.duration+" min",slot.teacher,slot.room].filter(Boolean).join(" · ")}
              style={position(usualTimeMinutes(slot.start), slot.duration)} onClick={() => edit(slot)}>
              <strong>{slot.title}</strong><small>{slot.start} · {slot.duration}m</small>{slot.room&&<small>{slot.room}</small>}
            </button>)}
        </div>)}
      </div>
    </div>
    {slots.length > 0 && <details className={styles.list}>
      <summary>Timetable blocks ({slots.length})</summary>
      <ul>{[...slots].sort((a, b) => a.day - b.day || a.start.localeCompare(b.start)).map(slot =>
        <li key={slot.id}><button type="button" onClick={() => edit(slot)}><Pencil size={14} aria-hidden="true" />{usualWeekDays[slot.day]} {slot.start} · {slot.title}{slot.room?" · "+slot.room:""}{slot.teacher?" · "+slot.teacher:""}</button></li>)}</ul>
    </details>}
    <UpcomingTimetable timetable={timetable} referenceDate={referenceDate} onEdit={edit}/>
    <p role="status" className="mt-2 text-sm text-secondary">{message}</p>
    {!draft && error && <p role="alert" className="mt-2 text-sm">{error}</p>}
    {draft && <dialog ref={dialog} className={styles.dialog} aria-label={isExisting ? "Edit timetable block" : "Add timetable block"}
      onCancel={event => { event.preventDefault(); close(); }}>
      <form onSubmit={submit}>
        <div className={styles.dialogHead}><h4>{isExisting ? "Edit timetable block" : "Add timetable block"}</h4>
          <button className="hub-soft min-h-11 min-w-11 justify-center" aria-label="Close timetable block" type="button" onClick={close}><X size={18} aria-hidden="true" /></button></div>
        <div className={styles.fields}>
          <label className={styles.full}>Name<input className={fields} maxLength={90} value={draft.title} placeholder={draft.kind === "free" ? "Free period" : "e.g. Double Chemistry"} onChange={event => update("title", event.target.value)} /></label>
          <label>Block type<select aria-label="Block type" className={fields} value={draft.kind} onChange={event => {
            const kind = event.target.value as UsualWeekKind;
            setDraft({ ...draft, kind, color: defaultColors[kind] });
          }}>{Object.entries(usualWeekKinds).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
          <label>Saved subject (optional)<select aria-label="Saved subject (optional)" className={fields} value={draft.subjectPath ?? ""} onChange={event => update("subjectPath", event.target.value || undefined)}>
            <option value="">No subject</option>{draft.subjectPath && !subjects.some(subject => subject.path === draft.subjectPath) && <option value={draft.subjectPath}>Previously selected subject</option>}
            {subjects.map(subject => <option key={subject.path} value={subject.path}>{[subject.name, subject.level, subject.board].filter(Boolean).join(" · ")}</option>)}
          </select></label>
          <label>Day<select aria-label="Day" className={fields} value={draft.day} onChange={event => update("day", Number(event.target.value))}>{usualWeekDays.map((day, i) => <option value={i} key={day}>{day}</option>)}</select></label>
          {timetable.mode === "alternating" && <label>Repeat in<select aria-label="Repeat in" className={fields} value={draft.week} onChange={event => update("week", event.target.value as UsualWeekSlot["week"])}>
            {weeks.map(label=><option value={label} key={label}>Week {label}</option>)}<option value="both">Every week</option>{draft.week!=="both"&&!weeks.includes(draft.week)&&<option value={draft.week}>Week {draft.week} (inactive)</option>}
          </select></label>}
          <label>Starts at<input className={fields} type="time" required value={draft.start} onChange={event => update("start", event.target.value)} /></label>
          <label>Length (minutes)<input className={fields} type="number" inputMode="numeric" required min={5} max={960} value={draft.duration || ""} onChange={event => update("duration", Number(event.target.value))} /></label>
          <label>Teacher (optional)<input className={fields} maxLength={100} value={draft.teacher??""} placeholder="e.g. Ms Patel" onChange={event=>update("teacher",event.target.value||undefined)}/></label>
          <label>Room or venue (optional)<input className={fields} maxLength={100} value={draft.room??""} placeholder="e.g. Lab 2" onChange={event=>update("room",event.target.value||undefined)}/></label>
          <label className={styles.full}>Class link (optional, HTTPS)<input className={fields} type="url" maxLength={1500} value={draft.link??""} placeholder="https://…" onChange={event=>update("link",event.target.value||undefined)}/></label>
          <label>First class date (optional)<input className={fields} type="date" value={draft.startDate??""} onChange={event=>update("startDate",event.target.value||undefined)}/></label>
          <label>Last class date (optional)<input className={fields} type="date" min={draft.startDate} value={draft.endDate??""} onChange={event=>update("endDate",event.target.value||undefined)}/></label>
          <label className={styles.full+" "+styles.termCheck}><input type="checkbox" checked={usualWeekTermOnly(draft)} onChange={event=>update("termOnly",event.target.checked)}/> Only during school terms (pause during holidays)</label>
          <fieldset className={styles.full}><legend>Colour</legend><div className={styles.colours}>
            {colorNames.map(color => <label key={color} title={usualWeekColors[color]} data-color={color}>
              <input type="radio" name="usual-week-color" aria-label={usualWeekColors[color]} checked={color === draft.color} onChange={() => update("color", color)} /><span aria-hidden="true" />
            </label>)}
          </div></fieldset>
        </div>
        {error && <p className="mt-2 text-sm" role="alert">{error}</p>}
        <div className={styles.dialogActions}>
          {isExisting && <button type="button" className="hub-soft min-h-11" onClick={remove}>{confirmRemove ? "Confirm remove" : "Remove block"}</button>}
          <button type="submit" className="hub-soft min-h-11">{isExisting ? "Save changes" : "Save block"}</button>
        </div>
      </form>
    </dialog>}
  </section>;
}

type DateKind="terms"|"holidays";
type RangeDraft={kind:DateKind;range:AcademicDateRange;editing:boolean};
const dateLabel=(date:string)=>new Date(date+"T12:00:00").toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"});
export function AcademicCalendarPanel({timetable,referenceDate,onSave}:{timetable:UsualWeek;referenceDate:string;onSave:(next:UsualWeek)=>boolean}){
  const [draft,setDraft]=useState<RangeDraft>(),[message,setMessage]=useState(""),[confirmRemove,setConfirmRemove]=useState<string>();
  const term=academicTermForDate(timetable,referenceDate),closed=schoolClosureForDate(timetable,referenceDate);
  function begin(kind:DateKind,range?:AcademicDateRange){setMessage("");setConfirmRemove(undefined);setDraft({kind,editing:!!range,range:range??{id:crypto.randomUUID(),title:"",startDate:isAcademicDate(referenceDate)?referenceDate:"",endDate:""}});}
  function update(key:keyof AcademicDateRange,value:string){setDraft(current=>current&&({...current,range:{...current.range,[key]:value}}));}
  function save(event:FormEvent){
    event.preventDefault();if(!draft)return;
    const range=cleanAcademicDateRange(draft.range),current=timetable[draft.kind]??[];
    if(!range){setMessage("Enter a name and valid inclusive start and end dates.");return;}
    if(draft.kind==="terms"&&current.some(row=>row.id!==range.id&&row.startDate<=range.endDate&&row.endDate>=range.startDate)){setMessage("Terms cannot overlap. Edit the existing term instead.");return;}
    const limit=draft.kind==="terms"?academicTermLimit:academicHolidayLimit;
    if(!draft.editing&&current.length>=limit){setMessage("This list is full. Remove an outdated range.");return;}
    if(!onSave({...timetable,[draft.kind]:[...current.filter(row=>row.id!==range.id),range]})){setMessage("Could not save these dates; previous academic calendar kept.");return;}
    setDraft(undefined);setMessage(draft.kind==="terms"?"Term dates saved. Recurring term-only classes follow these dates.":"School holiday saved; term-only recurring blocks pause during this period.");
  }
  function remove(kind:DateKind,range:AcademicDateRange){
    if(confirmRemove!==kind+range.id){setConfirmRemove(kind+range.id);return;}
    if(onSave({...timetable,[kind]:(timetable[kind]??[]).filter(row=>row.id!==range.id)})){setMessage("Date range removed. No existing lessons or one-off events were deleted.");setConfirmRemove(undefined);}else setMessage("Could not remove this date range.");
  }
  return <section className={styles.academicCalendar} aria-label="Academic calendar">
    <div className={styles.academicHeading}><div><h4><CalendarDays size={17} aria-hidden/> Academic calendar</h4><p>{closed?"On "+dateLabel(referenceDate)+": "+closed+".":term?term.title+" · "+dateLabel(term.startDate)+" to "+dateLabel(term.endDate):"No term date restriction yet."} {closed&&"Term-only recurring blocks are paused on that date."}</p></div><span className={styles.tag}>{timetable.terms?.length??0} terms · {timetable.holidays?.length??0} breaks</span></div>
    <p className={styles.help}>Add all relevant terms or semesters. Once recorded, term-only blocks appear only inside a term and outside school holidays. Year-round activities, one-off calendar events and official exams stay unchanged.</p>
    <div className={styles.academicColumns}>{(["terms","holidays"] as const).map(kind=><div className={styles.academicGroup} key={kind}><header><strong>{kind==="terms"?"Terms & semesters":"School holidays & closures"}</strong><button type="button" className="hub-soft min-h-11" onClick={()=>begin(kind)}><Plus size={15}/>{kind==="terms"?"Add term":"Add break"}</button></header>{(timetable[kind]??[]).length?<ul>{(timetable[kind]??[]).map(row=><li key={row.id}><div><strong>{row.title}</strong><small>{dateLabel(row.startDate)} – {dateLabel(row.endDate)}</small></div><button type="button" className="hub-soft min-h-11" aria-label={"Edit "+row.title} onClick={()=>begin(kind,row)}><Pencil size={14}/></button><button type="button" className="hub-soft min-h-11" aria-label={(confirmRemove===kind+row.id?"Confirm remove ":"Remove ")+row.title} onClick={()=>remove(kind,row)}>{confirmRemove===kind+row.id?"Confirm":<X size={15}/>}</button></li>)}</ul>:<p className={styles.help}>{kind==="terms"?"No term limits. School classes follow their repeating timetable.":"No school closures entered."}</p>}</div>)}</div>
    {draft&&<form className={styles.rangeForm} onSubmit={save} aria-label={draft.kind==="terms"?"Term or semester dates":"School holiday dates"}><h4>{draft.editing?"Edit": "Add"} {draft.kind==="terms"?"term or semester":"school holiday"}</h4><label>Name<input className={fields} required value={draft.range.title} maxLength={100} placeholder={draft.kind==="terms"?"Spring term":"Half term"} onChange={event=>update("title",event.target.value)}/></label><div className={styles.fields}><label>Start date<input className={fields} type="date" required value={draft.range.startDate} onChange={event=>update("startDate",event.target.value)}/></label><label>End date (inclusive)<input className={fields} type="date" min={draft.range.startDate} required value={draft.range.endDate} onChange={event=>update("endDate",event.target.value)}/></label></div><div className={styles.dialogActions}><button type="button" className="hub-soft min-h-11" onClick={()=>setDraft(undefined)}>Cancel</button><button type="submit" className="hub-soft min-h-11">Save dates</button></div></form>}
    <p className="text-sm text-secondary" role="status">{message}</p>
  </section>;
}
function UpcomingTimetable({timetable,referenceDate,onEdit}:{timetable:UsualWeek;referenceDate:string;onEdit:(slot:UsualWeekSlot)=>void}){
  const [expanded,setExpanded]=useState(false);
  const next=nextUsualWeekEvents(timetable,referenceDate,21).filter(event=>event.kind!=="free");
  return <section className={styles.academicCalendar} aria-label="Upcoming timetable blocks"><header className={styles.academicHeading}><div><h4><Clock3 size={17}/><span>Upcoming school & activities</span></h4><p>{isAcademicDate(referenceDate)?"From "+dateLabel(referenceDate)+" · next 21 days":"Calendar date unavailable"}</p></div><span className={styles.tag}>{next.length} block{next.length===1?"":"s"}</span></header>
    {next.length?<ul className={styles.upcomingList}>{next.slice(0,expanded?50:6).map(event=><li key={event.id}><div><small>{dateLabel(event.date)} · {event.start}–{usualTimeLabel(usualTimeMinutes(event.start)+event.duration)} · {usualWeekKinds[event.kind]}</small><strong>{event.title}</strong><span>{event.teacher&&<><UserRound size={13}/>{event.teacher}</>}{event.room&&<><MapPin size={13}/>{event.room}</>}</span></div>{event.link&&<a className="hub-soft min-h-11" href={event.link}><ExternalLink size={15}/> Class link</a>}<button type="button" className="hub-soft min-h-11" onClick={()=>{const slot=timetable.slots.find(row=>row.id===event.templateId);if(slot)onEdit(slot);}}><Pencil size={15}/> Edit repeating block</button></li>)}</ul>:<p className={styles.help}>There are no recurring class or activity blocks in the next three weeks. Add your timetable or check term dates.</p>}
    {next.length>6&&<button type="button" className="hub-soft min-h-11" onClick={()=>setExpanded(!expanded)}>{expanded?"Show less":"Show more (up to 50)"}</button>}
  </section>;
}
