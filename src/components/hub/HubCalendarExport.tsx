"use client";

import { useId, useState } from "react";
import { CalendarDays, Download } from "lucide-react";
import type { TimetableEntry } from "@/lib/examTimetable";
import { exportHubCalendar, type CalendarScope } from "@/lib/hubCalendarExport";
import type { PlannerEntry, PlannerSubject } from "@/lib/studyPlanner";

export function HubCalendarExport({exams,entries,subjects=[],today,initialScope="both",onlyScope,boardDatesOnly=false}:{
  exams:readonly TimetableEntry[]; entries:readonly PlannerEntry[]; subjects?:readonly PlannerSubject[];
  today:string; initialScope?:CalendarScope; onlyScope?:CalendarScope;boardDatesOnly?:boolean;
}) {
  const id=useId(),[choice,setChoice]=useState<CalendarScope>(initialScope),[message,setMessage]=useState("");
  const scope=onlyScope??choice;
  function download(){
    const zone=Intl.DateTimeFormat().resolvedOptions().timeZone;
    const result=exportHubCalendar({scope,exams,plan:entries,subjects,today,localZone:zone,boardDatesOnly});
    const omitted=result.invalidPlanCount?" "+result.invalidPlanCount+" study session(s) with a start time that doesn’t exist on a clock-change day were left out.":"";
    if(!result.examCount&&!result.planCount){setMessage("No upcoming events to export for this selection."+omitted);return;}
    let url: string | undefined;
    let link: HTMLAnchorElement | undefined;
    try {
      url=URL.createObjectURL(new Blob([result.ics],{type:"text/calendar;charset=utf-8"}));
      link=document.createElement("a");link.href=url;link.download="elevateu-"+scope+".ics";
      document.body.appendChild(link);link.click();
      const items = [result.examCount ? `${result.examCount} ${result.examCount === 1 ? "exam" : "exams"}` : "", result.planCount ? `${result.planCount} study ${result.planCount === 1 ? "session" : "sessions"}` : ""].filter(Boolean).join(" and ");
      setMessage(`Download started for ${items}.`+omitted);
    } catch { setMessage("This browser couldn’t download the calendar file."); }
    finally {
      link?.remove();
      const usedUrl=url;
      if(usedUrl)window.setTimeout(()=>URL.revokeObjectURL(usedUrl),1500);
    }
  }
  return <section aria-labelledby={id} className="my-4 rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-4">
    <h2 id={id} className="flex items-center gap-2 text-sm font-semibold"><CalendarDays size={18} aria-hidden="true"/>Export to your calendar</h2>
    <p className="mt-1 text-sm text-secondary">{onlyScope==="exams"?"Download upcoming official exam dates as all-day entries.":"Download a one-off .ics copy of upcoming events."} Works with Apple Calendar, Google Calendar and Outlook. Changes in ElevateU won’t sync.</p>
    <div className="mt-3 flex flex-wrap items-end gap-3">
      {!onlyScope&&<label className="grid gap-1 text-sm font-medium">Include
        <select className="min-h-11 rounded-lg border border-[var(--surface-border)] bg-primary-light px-3" value={scope} onChange={e=>{setChoice(e.target.value as CalendarScope);setMessage("");}}>
          <option value="both">Exams and study plan</option><option value="exams">Exams only</option><option value="plan">Study plan only</option>
        </select>
      </label>}
      <button type="button" onClick={download} className="flex min-h-11 items-center gap-2 rounded-lg border border-accent px-3 text-sm font-semibold text-accent"><Download size={16} aria-hidden="true"/>Download .ics</button>
    </div>
    {message&&<p className="mt-2 text-sm text-secondary" role="status">{message}</p>}
  </section>;
}
