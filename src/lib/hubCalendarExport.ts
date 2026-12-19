import { escapeText, exportExamCalendar, foldLine, formatStamp, instantInZone, type TimetableEntry } from "./examTimetable";
import type { PlannerEntry, PlannerSubject } from "./studyPlanner";

export type CalendarScope = "exams" | "plan" | "both";
function uniqueBy<T>(rows:readonly T[], key:(row:T)=>string) {
  const seen=new Set<string>();
  return rows.filter(row=>{const id=key(row);if(seen.has(id))return false;seen.add(id);return true;});
}
export function exportHubCalendar({scope, exams, plan, subjects=[], today, localZone,now=new Date(),boardDatesOnly=false}:{
  scope:CalendarScope; exams:readonly TimetableEntry[]; plan:readonly PlannerEntry[]; subjects?:readonly PlannerSubject[];
  today:string; localZone:string; now?:Date;boardDatesOnly?:boolean;
}) {
  // The caller resolves the displayed entries and their optional exam routes.
  const examRows=scope==="plan" ? [] : uniqueBy(exams.filter(row=>boardDatesOnly ? Boolean(row.official&&row.official.date>=today) : row.exam.date>=today),row=>boardDatesOnly?row.official!.id:row.exam.id);
  const planRows=scope==="exams" ? [] : uniqueBy(plan.filter(row=>row.date>=today&&row.status!=="done"&&row.status!=="skipped"),row=>row.id);
  // Keep the folding and stable event UIDs of the existing Runway exporter.
  const examLines=examRows.length ? exportExamCalendar(examRows,localZone,now,boardDatesOnly).split("\r\n").slice(4,-2) : [];
  let planCount=0, invalidPlanCount=0;
  const planLines=planRows.flatMap(entry=>{
    const start=instantInZone(entry.date,entry.time,localZone);
    if(!start){invalidPlanCount++;return [];}
    planCount++;
    const subject=subjects.find(x=>x.key===entry.subjectKey)?.label;
    return ["BEGIN:VEVENT","UID:"+entry.id+"@elevateu-planner","DTSTAMP:"+formatStamp(now),
      "DTSTART:"+formatStamp(start),"DTEND:"+formatStamp(new Date(+start+entry.duration*60_000)),
      "SUMMARY:"+escapeText(entry.title),"DESCRIPTION:"+escapeText(subject?"Study session · "+subject:"Study session from ElevateU"),"END:VEVENT"].map(foldLine);
  });
  return {examCount:examRows.length,planCount,invalidPlanCount,ics:[
    "BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//ElevateU//Student Hub//EN","CALSCALE:GREGORIAN",...examLines,...planLines,"END:VCALENDAR","",
  ].join("\r\n")};
}
