"use client";

import { Trophy } from "lucide-react";
import { useState } from "react";
import { formatDuration, liveSeconds, subjectColour, type GroupMember } from "@/lib/studyTimer";
import { ShelfBook } from "./Book";
import { membersOf, useActiveGroup, useYou } from "./groupsData";
import { useNow } from "./useStudyTimer";

type Period = "day" | "week" | "month";
const label: Record<Period, string> = { day: "Today", week: "This week", month: "This month" };

function seconds(m: GroupMember, period: Period, now: number) {
  const extra = liveSeconds(m, now) - m.secondsToday;
  return (period === "day" ? m.secondsToday : period === "week" ? m.weekSeconds : m.monthSeconds) + extra;
}

export function BoardsTab() {
  const now = useNow(true);
  const you = useYou(now);
  const { active } = useActiveGroup();
  const [period, setPeriod] = useState<Period>("day");
  const ranked = membersOf(active, you, now).map(m => ({ m, s: seconds(m, period, now) })).sort((a, b) => b.s - a.s);
  const top = Math.max(1, ranked[0]?.s ?? 1);
  const yourRank = ranked.findIndex(r => r.m.you) + 1;

  return <div className="space-y-4">
    <div className="flex items-center justify-between gap-2">
      <h3 className="truncate font-bold">{active?.name ?? "Your board"}</h3>
      <div role="group" aria-label="Period" className="flex rounded-lg bg-[var(--surface-strong)] p-0.5 text-xs">
        {(Object.keys(label) as Period[]).map(p => <button key={p} type="button" aria-pressed={period === p} onClick={() => setPeriod(p)}
          className={`min-h-8 rounded-md px-2.5 font-semibold ${period === p ? "bg-primary-light shadow-sm" : "text-secondary"}`}>{p === "day" ? "Day" : p === "week" ? "Week" : "Month"}</button>)}
      </div>
    </div>
    <p className="text-sm text-secondary">Everyone’s time {label[period].toLowerCase()}, as books on a shelf. You’re <strong className="text-foreground">#{yourRank}</strong> of {ranked.length}.</p>
    <div className="overflow-x-auto pb-1">
      <div className="flex min-w-max items-end gap-2 border-b-[6px] border-[var(--color-diploma)] px-2 pt-6" style={{ height: 170 }} aria-hidden="true">
        {ranked.map(({ m, s }) => <ShelfBook key={m.id} height={Math.max(14, (s / top) * 140)} colour={m.you ? "#4f7df3" : subjectColour(m.subject ?? m.name)} you={m.you} />)}
      </div>
    </div>
    <ol className="space-y-1">
      {ranked.map(({ m, s }, i) => <li key={m.id} className={`flex items-center gap-3 rounded-xl px-2 py-1.5 text-sm ${m.you ? "bg-accent/10" : ""}`}>
        <span className="w-6 text-center font-bold tabular-nums text-secondary">{i < 3 ? <Trophy className="mx-auto size-4" style={{ color: ["#e0b12e", "#a8b3c4", "#c98b5a"][i] }} aria-label={`#${i + 1}`} /> : i + 1}</span>
        <span className="min-w-0 flex-1 truncate"><strong className={m.you ? "font-extrabold" : "font-semibold"}>{m.name}</strong>{m.studyingSince && <span className="ml-1.5 inline-block size-2 rounded-full bg-emerald-500 align-middle" title="Studying now" />}</span>
        <span className="font-semibold tabular-nums">{formatDuration(s)}</span>
      </li>)}
    </ol>
    <p className="text-[0.7rem] text-secondary">Sample people and study times. Only “You” is real.</p>
  </div>;
}
