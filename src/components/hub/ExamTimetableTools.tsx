"use client";

import { Download, Printer } from "lucide-react";
import { useState } from "react";
import { createPortal } from "react-dom";
import { exportExamCalendar, timetableStart, type TimetableEntry } from "@/lib/examTimetable";
import { runwayOrigin } from "@/lib/examRunway";
import { dayAt } from "@/lib/studyPlanner";
import printStyles from "./ExamTimetableTools.module.css";

export function ExamTimetableTools({ entries, hideCalendar = false }: { entries: readonly TimetableEntry[]; hideCalendar?: boolean }) {
  const [message, setMessage] = useState("");
  if (!entries.length) return null;

  function downloadCalendar() {
    let url: string | undefined;
    let link: HTMLAnchorElement | undefined;
    try {
      const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const body = exportExamCalendar(entries, zone);
      url = URL.createObjectURL(new Blob([body], { type: "text/calendar;charset=utf-8" }));
      link = document.createElement("a");
      link.href = url;
      link.download = "elevateu-exam-timetable.ics";
      document.body.append(link);
      link.click();
      setMessage("Import the downloaded .ics file into your calendar. Timetable changes won’t sync automatically.");
    } catch {
      setMessage("Couldn’t prepare your calendar file in this browser. You can still print the timetable.");
    } finally {
      link?.remove();
      const usedUrl = url;
      if (usedUrl) window.setTimeout(() => URL.revokeObjectURL(usedUrl), 3000);
    }
  }

  function printTimetable() {
    // Only hide the rest of the app for the explicit Print timetable action.
    const attribute = "data-elevateu-print-exams";
    const resetPrint = () => document.body.removeAttribute(attribute);
    document.body.setAttribute(attribute, "");
    window.addEventListener("afterprint", resetPrint, { once: true });
    try {
      window.print();
    } catch {
      resetPrint();
      window.removeEventListener("afterprint", resetPrint);
      setMessage("Couldn’t open the print dialog in this browser.");
    }
  }

  const button = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[var(--surface-border-strong)] px-3 py-2 text-sm font-semibold";
  return <div className="my-3">
    <div className="flex flex-wrap gap-2">
      {!hideCalendar && <button type="button" onClick={downloadCalendar} className={button}>
        <Download className="size-4" aria-hidden="true" /> Download calendar
      </button>}
      <button type="button" onClick={printTimetable} className={button}>
        <Printer className="size-4" aria-hidden="true" /> Print timetable
      </button>
    </div>
    {!hideCalendar && <p className="mt-2 text-xs text-secondary">Export upcoming exams for Apple Calendar or Google Calendar desktop. Untimed exams export as all-day reminders.</p>}
    <p className="text-xs text-secondary" role="status">{message}</p>
    {typeof document !== "undefined" && createPortal(
      <section className={printStyles.timetable} aria-label="Printable exam timetable">
        <p className={printStyles.brand}>ElevateU · Exam Runway</p>
        <h1>My exam timetable</h1>
        <p>Upcoming exams. Confirm dates, start times and venues with your school or exam centre.</p>
        <table>
          <thead><tr><th scope="col">Date</th><th scope="col">Exam</th><th scope="col">Start time</th></tr></thead>
          <tbody>{entries.map(entry => {
            const { exam } = entry;
            const { time, published } = timetableStart(entry);
            return <tr key={exam.id}>
              <td>{dayAt(exam.date).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</td>
              <td>{exam.title}<br /><small>{{board:"Official board timetable",adjusted:"School / personal adjustment",manual:"Manual entry"}[runwayOrigin(entry)]}</small></td>
              <td>{time ? published ? `${time} UK (published)` : time : "Not set"}</td>
            </tr>;
          })}</tbody>
        </table>
      </section>, document.body)}
  </div>;
}
