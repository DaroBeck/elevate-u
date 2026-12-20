"use client";

import { useMemo } from "react";
import { useHubActivity } from "@/components/hub/hubActivityStorage";
import { addDays, sampleMembers, startOfDay, startOfWeek, subjectTotals, type GroupMember, type StudyGroup } from "@/lib/studyTimer";
import { allGroups, useGroups, useTimer } from "./studyTimerStore";

/** "You": your real study today, this week and this month, plus the running session. */
export function useYou(now: number): GroupMember {
  const rows = useHubActivity();
  const timer = useTimer();
  return useMemo(() => {
    const day = startOfDay(now), week = startOfWeek(now), month = +new Date(new Date(now).getFullYear(), new Date(now).getMonth(), 1);
    const sum = (from: number) => subjectTotals(rows, from, addDays(day, 1)).reduce((n, t) => n + t.seconds, 0);
    const s = timer.session;
    const banked = s ? Math.round(s.accumulatedMs / 1000) : 0;
    return {
      id: "you", name: "You", you: true, subject: s?.subject.name,
      secondsToday: sum(day) + banked, weekSeconds: sum(week) + banked, monthSeconds: sum(month) + banked,
      ...(s?.runningSince ? { studyingSince: s.runningSince } : {}),
    };
  }, [rows, timer.session, now]);
}

export function useActiveGroup() {
  const groups = useGroups();
  const list = allGroups(groups);
  const joined = groups.joined.map(id => list.find(g => g.id === id)).filter(Boolean) as StudyGroup[];
  const active = joined.find(g => g.id === groups.active) ?? joined[0];
  return { groups, joined, active, list };
}

export function membersOf(group: StudyGroup | undefined, you: GroupMember, now: number): GroupMember[] {
  if (!group) return [you];
  const others = group.sample ? sampleMembers(group, now) : [];
  return [others[0], you, ...others.slice(1)].filter(Boolean) as GroupMember[];
}
