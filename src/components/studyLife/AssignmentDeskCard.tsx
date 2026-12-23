"use client";
import Link from "next/link";
import {useCallback,useSyncExternalStore} from "react";
import {ArrowRight,ClipboardList} from "lucide-react";
import {assignmentClosed,assignmentHref,sortedAssignments} from "@/lib/studentAssignments";
import {emptyAssignmentSnapshot,readAssignments,subscribeAssignments} from "@/lib/studentAssignmentsStorage";
import type {StudySubject} from "@/lib/studyWorkspace";
export function AssignmentDeskCard({owner,today,subjects}:{owner:string;today:string;subjects:readonly StudySubject[]}){
  const rows=useSyncExternalStore(subscribeAssignments,useCallback(()=>readAssignments(owner),[owner]),emptyAssignmentSnapshot);
  const active=sortedAssignments(rows.filter(row=>row.kind!=="personal"&&!assignmentClosed(row)),today);
  const overdue=active.filter(row=>row.dueDate&&row.dueDate<today).length;
  const due=active.filter(row=>row.dueDate===today).length;
  return <section className="hub-card p-4 sm:p-5" aria-label="Assignments on your desk">
    <div className="flex items-center justify-between gap-2 flex-wrap"><h2 className="flex gap-2 items-center font-bold"><ClipboardList size={18} className="text-accent"/>Assignments</h2><Link className="hub-link" href="/hub?view=assignments">Open assignments <ArrowRight size={16}/></Link></div>
    {active.length?<><div className="mt-2 flex flex-wrap gap-2 text-xs"><span className="rounded-full border border-[var(--surface-border)] px-2.5 py-1">{active.length} open</span>{due>0&&<span className="rounded-full border border-[var(--surface-border)] px-2.5 py-1">{due} due today</span>}{overdue>0&&<span className="rounded-full border border-[var(--surface-border)] px-2.5 py-1 text-amber-600 dark:text-amber-400">{overdue} overdue</span>}</div><ul className="mt-3 divide-y divide-[var(--surface-border)]">{active.slice(0,3).map(row=><li key={row.id}><Link href={assignmentHref(row.id)} className="flex items-center justify-between gap-2 min-h-12 py-2"><span className="min-w-0"><strong className="block break-words text-sm">{row.title}</strong><span className="text-xs text-secondary">{subjects.find(s=>s.path===row.subjectPath)?.name??"General"} · {row.dueDate?"Due "+row.dueDate:"No deadline"}</span></span><ArrowRight size={15} className="shrink-0 text-accent"/></Link></li>)}</ul></>:<p className="mt-2 text-sm text-secondary">Add homework and coursework deadlines, then plan smaller work sessions around them.</p>}
  </section>;
}
