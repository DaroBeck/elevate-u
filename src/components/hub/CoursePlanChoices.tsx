"use client";

import { useState } from "react";
import type { CoursePlanRequest, CoursePlanUnit } from "@/lib/coursePlan";
import type { PlannerEntry } from "@/lib/studyPlanner";
import { addStudyInboxCourseTask, removeStudyInboxItem } from "@/lib/studyInboxStorage";

const frame = "space-y-3 rounded-2xl border border-[var(--surface-border)] p-4";
const button = "min-h-11 rounded-xl border border-[var(--surface-border)] px-3 text-sm font-semibold hover:border-accent";

export function clearUndatedTopic(userId: string, topicKey: string) {
  return removeStudyInboxItem(userId, topicKey);
}

export function CoursePlanChoices({ request, userId, entries, openCalendar }: {
  request?: CoursePlanRequest;
  userId: string;
  entries: readonly PlannerEntry[];
  openCalendar: (request: CoursePlanRequest, unit: CoursePlanUnit) => void;
}) {
  const [unitKey, setUnitKey] = useState("");
  const [status, setStatus] = useState("");
  const unit = request?.units.find(item => item.key === unitKey) ?? request?.units[0];
  if (!request || !unit) return null;
  return <section id="course-plan-draft" className={frame}>
    <h3 className="font-bold">Add to My Plan</h3>
    <p className="text-sm text-secondary">{request.course.name} · {request.title}</p>
    <label className="block text-sm">Course topic<select className={button + " ml-2 max-w-full"} value={unit.key} onChange={e => setUnitKey(e.target.value)}>
      {request.units.map(item => <option key={item.key} value={item.key}>{item.title}</option>)}
    </select></label>
    <div className="flex flex-wrap gap-2">
      <button className={button} onClick={() => {
        const result = addStudyInboxCourseTask(userId, request, unit, entries);
        setStatus(result.ok ? "Added to your Study Inbox. No date set." : result.message);
      }}>Add to Study Inbox</button>
      <button className={button} onClick={() => openCalendar(request, unit)}>Choose a calendar slot</button>
    </div>
    <p role="status" className={status ? "text-sm" : "sr-only"}>{status}</p>
  </section>;
}
