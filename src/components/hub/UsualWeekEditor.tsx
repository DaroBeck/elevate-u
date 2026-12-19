"use client";

import { CalendarRange, Pencil, Plus, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type PointerEvent } from "react";
import {
  cleanUsualWeekSlot, mondayForUsualDate, usualTimeLabel, usualTimeMinutes, usualWeekColors, usualWeekDays,
  usualWeekDayIndex, usualWeekKinds, usualWeekLetter, usualWeekLimit, visibleUsualWeekSlots,
  type UsualWeek, type UsualWeekColor, type UsualWeekKind, type UsualWeekSlot,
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
  const [week, setWeek] = useState<"A" | "B">(initial?.week === "B" ? "B" : usualWeekLetter(referenceDate, timetable.anchor) ?? "A");
  const [draft, setDraft] = useState<UsualWeekSlot | null>(initial ?? null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [selecting, setSelecting] = useState<Range>();
  const [confirmRemove, setConfirmRemove] = useState(false);
  const drag = useRef<(Range & { pointer: number }) | undefined>(undefined);
  const dialog = useRef<HTMLDialogElement>(null);
  const slots = visibleUsualWeekSlots(timetable, week);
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
  function toggleRotation(checked: boolean) {
    const anchor = timetable.anchor || mondayForUsualDate(referenceDate);
    if (checked && !anchor) { setError("Wait for the calendar date to load before enabling two weeks."); return; }
    if (save({ ...timetable, mode: checked ? "alternating" : "weekly", anchor }, checked ? "Two-week rotation enabled." : "One-week timetable enabled. Week B is saved if you switch back.")) setWeek("A");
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
      start: usualTimeLabel(start), duration, kind: "lesson", color: "blue", week: timetable.mode === "weekly" ? "both" : week });
  }
  function edit(slot: UsualWeekSlot) { setError(""); setConfirmRemove(false); setDraft(slot); }
  function close() { setDraft(null); setError(""); setConfirmRemove(false); }
  function update<K extends keyof UsualWeekSlot>(key: K, value: UsualWeekSlot[K]) {
    setDraft(current => current && ({ ...current, [key]: value }));
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;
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
      <div><h3><CalendarRange size={19} aria-hidden="true" /> My usual week</h3><p>Add school, clubs and other commitments once. They’ll show in your calendar.</p></div>
      <button type="button" className="hub-soft min-h-11" onClick={() => begin()}><Plus size={16} aria-hidden="true" /> Add timetable block</button>
    </header>
    <div className={styles.options}>
      <label className="flex min-h-11 items-center gap-2 font-semibold"><input type="checkbox" checked={timetable.mode === "alternating"} onChange={event => toggleRotation(event.target.checked)} /> Two-week timetable</label>
      {timetable.mode === "alternating" && <>
        <div className={styles.switcher} aria-label="Week to edit">
          {(["A", "B"] as const).map(label => <button key={label} type="button" aria-pressed={week === label} onClick={() => setWeek(label)}>Week {label}</button>)}
        </div>
        <label className={styles.anchor}>Week A starts on <input aria-describedby="usual-week-anchor-help" type="date" value={timetable.anchor} onChange={event => changeAnchor(event.target.value)} /></label>
        <span id="usual-week-anchor-help" className="sr-only">A date within Week A is saved as its Monday.</span>
      </>}
    </div>
    <p className={styles.help}>Click or drag on the grid to add a block. Free periods won’t block study time.</p>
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
              title={`${slot.title} · ${slot.start} · ${slot.duration} min`}
              style={position(usualTimeMinutes(slot.start), slot.duration)} onClick={() => edit(slot)}>
              <strong>{slot.title}</strong><small>{slot.start} · {slot.duration}m</small>
            </button>)}
        </div>)}
      </div>
    </div>
    {slots.length > 0 && <details className={styles.list}>
      <summary>Timetable blocks ({slots.length})</summary>
      <ul>{[...slots].sort((a, b) => a.day - b.day || a.start.localeCompare(b.start)).map(slot =>
        <li key={slot.id}><button type="button" onClick={() => edit(slot)}><Pencil size={14} aria-hidden="true" />{usualWeekDays[slot.day]} {slot.start} · {slot.title}</button></li>)}</ul>
    </details>}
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
            <option value="A">Week A</option><option value="B">Week B</option><option value="both">Both weeks</option>
          </select></label>}
          <label>Starts at<input className={fields} type="time" required value={draft.start} onChange={event => update("start", event.target.value)} /></label>
          <label>Length (minutes)<input className={fields} type="number" inputMode="numeric" required min={5} max={960} value={draft.duration || ""} onChange={event => update("duration", Number(event.target.value))} /></label>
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
