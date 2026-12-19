"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CalendarDays, ChevronLeft, ChevronRight, Clock3, Trees } from "lucide-react";
import { formatStudyTime, type HubActivity } from "@/lib/hubActivity";
import { changeProgressDate, progressCalendar, progressDate, progressPeriods, trackedProgress, type ProgressPeriod } from "@/lib/progressTracking";
import styles from "./ProgressTracking.module.css";

const label = (key: string, options: Intl.DateTimeFormatOptions) => progressDate(key).toLocaleDateString("en-GB", options);
const fullDate = (key: string) => label(key, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
const swatches = ["var(--color-accent)", "#8179b7", "#ca738e", "#6f9c86", "#bb874f"];

export function ProgressTracking({ activity, today, now, showCanopy }: { activity: HubActivity[]; today: string; now: number; showCanopy: boolean }) {
  const [period, setPeriod] = useState<ProgressPeriod>("week");
  const [selection, setSelection] = useState<string>();
  const anchor = selection ?? today;
  const { days, totals, total, hours, average, studiedDays, subjects, sessions } = useMemo(() => trackedProgress(activity, now, anchor, period), [activity, now, anchor, period]);
  const month = anchor.slice(0, 7);
  const calendar = progressCalendar(anchor);
  const firstDate = days[0].key, lastDate = days[days.length - 1].key;
  const dateLabel = period === "day" ? fullDate(anchor) : period === "month" ? label(anchor, { month: "long", year: "numeric" })
    : `${label(firstDate, { day: "numeric", month: "short", ...(firstDate.slice(0, 4) !== lastDate.slice(0, 4) ? { year: "numeric" } : {}) })} – ${label(lastDate, { day: "numeric", month: "short", year: "numeric" })}`;
  function navigate(direction: number) {
    const candidate = period === "month" ? changeProgressDate(anchor, 0, direction) : changeProgressDate(anchor, direction * (period === "week" ? 7 : 1));
    setSelection(candidate > today ? today : candidate);
  }
  const canAdvance = lastDate < today;
  const bars = period === "day"
    ? Array.from({ length: 12 }, (_, i) => ({ key: String(i), label: String(i * 2).padStart(2, "0"), full: `${String(i * 2).padStart(2, "0")}:00 to ${String(i * 2 + 1).padStart(2, "0")}:59`, seconds: hours[i * 2] + hours[i * 2 + 1], future: anchor === today && i * 2 > new Date(now).getHours() }))
    : days.map(day => ({ ...day, label: label(day.key, period === "week" ? { weekday: "short" } : { day: "numeric" }), full: fullDate(day.key) }));
  const max = Math.max(60, ...bars.map(bar => bar.seconds));
  return <section className={`hub-card mb-4 ${styles.panel}`} aria-labelledby="study-time-heading">
    <div className={styles.main}>
      <div className={styles.header}>
        <div><p className={styles.eyebrow}><Clock3 size={15} aria-hidden="true" /> Focus history</p><h3 id="study-time-heading">Study time</h3></div>
        <div role="group" aria-label="Study time range" className={styles.segment}>
          {progressPeriods.map(value => <button key={value} type="button" aria-pressed={period === value} onClick={() => setPeriod(value)}>{value}</button>)}
        </div>
      </div>
      <div className={styles.period}>
        <button type="button" aria-label={`Previous ${period}`} onClick={() => navigate(-1)}><ChevronLeft aria-hidden="true" size={18} /></button>
        <span aria-live="polite">{dateLabel}</span>
        <button type="button" aria-label={`Next ${period}`} disabled={!canAdvance} onClick={() => navigate(1)}><ChevronRight aria-hidden="true" size={18} /></button>
        <button type="button" className={styles.today} onClick={() => setSelection(undefined)}>Today</button>
      </div>
      <dl className={styles.metrics}>
        <div><dt>Total time</dt><dd>{formatStudyTime(total)}</dd></div>
        <div><dt>Daily average</dt><dd>{formatStudyTime(average)}</dd></div>
        <div><dt>Days studied</dt><dd>{studiedDays}<small> / {days.filter(day => !day.future).length}</small></dd></div>
      </dl>
      <div className={styles.chartBox}>
        <ul className={`${styles.chart} ${period === "month" ? styles.monthChart : ""}`} aria-label={period === "day" ? "Study sessions by finish time" : "Study time per day"}>
          {bars.map((bar, index) => <li key={bar.key} title={`${bar.full}: ${bar.future ? "upcoming" : formatStudyTime(bar.seconds)}`}>
            <span className="sr-only">{bar.full}: {bar.future ? "upcoming" : formatStudyTime(bar.seconds)}</span>
            <div className={styles.track} aria-hidden="true"><span className={bar.future ? styles.future : undefined} style={{ height: bar.seconds ? `${Math.max(4, 100 * bar.seconds / max)}%` : "2px" }} /></div>
            <span aria-hidden="true" className={styles.barLabel}>{period !== "month" || index === 0 || (index + 1) % 5 === 0 ? bar.label : " "}</span>
          </li>)}
        </ul>
      </div>
      <p className={styles.note}>{sessions ? `${sessions} ${sessions === 1 ? "session" : "sessions"} recorded. ${period === "day" ? "Time is grouped by when sessions finished." : "Average includes days without recorded study."}` : "No study time recorded in this period."}</p>
    </div>
    <aside className={styles.side} aria-label="Study calendar and subject breakdown">
      <div className={styles.calendarHeader}><CalendarDays size={15} aria-hidden="true" /><h4>{label(anchor, { month: "long", year: "numeric" })}</h4></div>
      <div className={styles.calendar} role="group" aria-label="Choose a date">
        {["M", "T", "W", "T", "F", "S", "S"].map((value, i) => <span aria-hidden="true" className={styles.weekday} key={i}>{value}</span>)}
        {calendar.map(key => <button key={key} type="button" aria-label={fullDate(key)} aria-current={key === today ? "date" : undefined} aria-pressed={key === anchor} disabled={key > today} data-outside={!key.startsWith(month)} data-range={key >= firstDate && key <= lastDate} onClick={() => setSelection(key)}>
          {Number(key.slice(-2))}{totals.has(key) && <i className={styles.dots} aria-hidden="true" />}
        </button>)}
      </div>
      <div className={styles.subjects}>
        <h4>Time by subject</h4>
        {subjects.length ? <ul>{subjects.map((subject, index) => <li key={subject.key}>
          <div><span>{subject.label}</span><strong>{formatStudyTime(subject.seconds)}</strong></div>
          <div className={styles.subjectTrack} aria-hidden="true"><span style={{ width: `${100 * subject.seconds / total}%`, background: swatches[index % swatches.length] }} /></div>
        </li>)}</ul> : <p>No timed sessions to break down yet.</p>}
      </div>
      {showCanopy && <Link className={styles.canopy} href="/hub?view=canopy" scroll={false}><Trees size={16} aria-hidden="true" /> Group activity in Canopy <ChevronRight size={15} aria-hidden="true" /></Link>}
    </aside>
  </section>;
}
