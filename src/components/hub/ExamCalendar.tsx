"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { DocumentLink } from "@/components/shared/DocumentLink";
import { displayDays, moveCalendar } from "@/lib/plannerCalendar";
import { dayAt } from "@/lib/studyPlanner";
import styles from "./ExamCalendar.module.css";

export type ExamCalendarEvent = {
  id: string;
  title: string;
  date: string;
  source?: string;
  href?: string;
};

const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const fullDate = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
const shortDate = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short" });
const monthDate = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" });
const weekDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });

export function ExamCalendar({ events, today }: { events: readonly ExamCalendarEvent[]; today: string }) {
  const [view, setView] = useState<"week" | "month">("week");
  const [anchor, setAnchor] = useState<string>();
  const [selected, setSelected] = useState<string>();
  const byDate = useMemo(() => {
    const map = new Map<string, ExamCalendarEvent[]>();
    const sorted = [...events].sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
    for (const exam of sorted) {
      const group = map.get(exam.date) ?? [];
      group.push(exam);
      map.set(exam.date, group);
    }
    return map;
  }, [events]);
  const firstUpcoming = [...byDate.keys()].find(date => date >= today);
  const date = anchor ?? firstUpcoming ?? today;
  const days = displayDays(view, date);
  const range = view === "month" ? monthDate.format(dayAt(date)) : `${weekDate.format(dayAt(days[0]))} to ${weekDate.format(dayAt(days[6]))}`;
  const selectedExams=selected?byDate.get(selected)??[]:[];
  const anyInView=days.some(day=>byDate.has(day));

  function navigate(day: string) {
    setAnchor(day);
    setSelected(undefined);
  }

  return (
    <section aria-label="Exam calendar" className={styles.panel}>
      <div className={styles.top}>
        <h2><CalendarDays aria-hidden="true" size={20} /> Exam calendar</h2>
        <div role="group" aria-label="Calendar view" className={styles.toggles}>
          <button type="button" aria-pressed={view === "week"} onClick={() => { setView("week"); setSelected(undefined); }}>Week</button>
          <button type="button" aria-pressed={view === "month"} onClick={() => { setView("month"); setSelected(undefined); }}>Month</button>
        </div>
      </div>
      <div className={styles.toolbar}>
        <p aria-live="polite" className={styles.range}>{range}</p>
        <div className={styles.navigation}>
          <button type="button" onClick={() => navigate(today)}>Today</button>
          {firstUpcoming && <button type="button" onClick={() => navigate(firstUpcoming)}>Next exam</button>}
          <button type="button" aria-label={`Previous ${view}`} onClick={() => navigate(moveCalendar(view, date, -1))}><ChevronLeft aria-hidden="true" size={18} /></button>
          <button type="button" aria-label={`Next ${view}`} onClick={() => navigate(moveCalendar(view, date, 1))}><ChevronRight aria-hidden="true" size={18} /></button>
        </div>
      </div>
      <div className={styles.calendar} data-view={view}>
        {weekdays.map(weekday => <span key={weekday} className={styles.weekday} aria-hidden="true">{weekday}</span>)}
        {days.map(day => {
          const exams = byDate.get(day) ?? [];
          const label = `${fullDate.format(dayAt(day))}, ${exams.length} ${exams.length === 1 ? "exam" : "exams"}`;
          return (
            <button
              key={day} type="button" aria-label={label} aria-pressed={selected === day}
              aria-current={day === today ? "date" : undefined}
              data-adjacent={view === "month" && day.slice(0, 7) !== date.slice(0, 7) || undefined}
              className={styles.day}
              onClick={() => setSelected(current => current === day ? undefined : day)}
            >
              <span className={styles.dayNumber}>{Number(day.slice(8))}</span>
              {exams.length > 0 && <span className={styles.badge} aria-hidden="true">{exams.length}</span>}
              {exams.length > 0 && <span className={styles.events} aria-hidden="true">
                {exams.slice(0, 2).map(exam => <span key={exam.id} className={styles.event}>{exam.title}</span>)}
                {exams.length > 2 && <span className={styles.overflow}>+{exams.length - 2} more</span>}
              </span>}
            </button>
          );
        })}
      </div>
      <div className={styles.agenda}>
        {selected?<><div className={styles.agendaHeader}>
          <h3>{shortDate.format(dayAt(selected))}</h3>
          <button type="button" onClick={()=>setSelected(undefined)}>Clear date selection</button>
        </div>
        {selectedExams.length>0?<ul className={styles.cards}>
          {selectedExams.map(exam=><li key={exam.id} className={styles.card}>
            <strong>{exam.title}</strong>
            <time className={styles.dateInfo} dateTime={exam.date}>{fullDate.format(dayAt(exam.date))}</time>
            <div className={styles.links}>
              {exam.source&&<DocumentLink href={exam.source}>Official timetable</DocumentLink>}
              {exam.href&&<Link href={exam.href}>Resources</Link>}
            </div>
          </li>)}
        </ul>:<p className={styles.empty}>No exams on this date.</p>}</>:
          <p className={styles.empty}>{anyInView?"Select a date to see its exams and links.":"No official exams in this view."}</p>}
      </div>
    </section>
  );
}
