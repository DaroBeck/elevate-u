"use client";

import { ChevronRight, Hash, Plus, Search, UserPlus } from "lucide-react";
import { useEffect, useState } from "react";
import { formatClock, formatDuration, liveSeconds, subjectColour, type GroupMember } from "@/lib/studyTimer";
import { Book } from "./Book";
import { membersOf, useActiveGroup, useYou } from "./groupsData";
import { setGroups } from "./studyTimerStore";
import { useNow } from "./useStudyTimer";
import { GroupFinder, type FinderView } from "./GroupFinder";

export function GroupsTab() {
  const now = useNow(true);
  const you = useYou(now);
  const { groups, joined, active } = useActiveGroup();
  const [finder, setFinder] = useState<FinderView>();
  const [copied, setCopied] = useState(false);
  const members = membersOf(active, you, now);
  const studying = members.filter(m => m.studyingSince).length;
  const total = members.reduce((n, m) => n + liveSeconds(m, now), 0);

  // An invite link (…#group=CODE) opens "Join with a code", filled in.
  useEffect(() => {
    if (!/^#group=[A-Z0-9]{4,12}$/i.test(location.hash)) return;
    const frame = requestAnimationFrame(() => setFinder("join"));
    return () => cancelAnimationFrame(frame);
  }, []);

  async function invite() {
    if (!active) return;
    const link = `${location.origin}/hub?view=canopy#group=${active.code}`;
    try { await navigator.clipboard.writeText(`Join my study group “${active.name}” on ElevateU: ${link} (code ${active.code})`); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    catch { setFinder("invite"); }
  }

  return <div className="space-y-4">
    {active ? <section>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          {joined.length > 1 ? <label className="block">
            <span className="sr-only">Group</span>
            <select value={active.id} onChange={e => setGroups({ ...groups, active: e.target.value })}
              className="max-w-full truncate rounded-lg bg-transparent text-lg font-extrabold focus:outline-accent">
              {joined.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
          </label> : <h3 className="truncate text-lg font-extrabold">{active.name}</h3>}
          <p className="text-xs"><strong className="text-accent">{studying} studying now</strong></p>
        </div>
        <div className="text-right">
          <button type="button" onClick={invite} className="inline-flex min-h-8 items-center gap-1 rounded-full border border-[var(--surface-border-strong)] px-3 text-xs font-semibold hover:bg-[var(--surface-strong)]">
            <Plus className="size-3.5" aria-hidden="true" />{copied ? "Link copied" : "Invite"}
          </button>
          <p className="mt-1 text-[0.7rem] text-secondary">{active.visibility === "private" ? "Private" : "Public"} · {formatDuration(total)} today</p>
        </div>
      </div>
      <ul className="mt-4 grid grid-cols-3 gap-x-2 gap-y-4" aria-label="Members">
        {members.map(m => <MemberBook key={m.id} member={m} now={now} />)}
      </ul>
      {active.dailyTargetMinutes > 0 && <GroupTarget members={members} now={now} target={active.dailyTargetMinutes} />}
    </section> : <p className="rounded-2xl border border-dashed border-[var(--surface-border)] p-5 text-center text-sm text-secondary">You’re not in a group yet. Study is easier together.</p>}

    <ul className="divide-y divide-[var(--surface-border)] rounded-2xl border border-[var(--surface-border)]">
      {([
        ["find", Search, "Find a group", "Public groups for your subject"],
        ["create", Plus, "Create a group", "Private or public, for your mates"],
        ["join", Hash, "Join with a code", "Someone sent you one"],
        ...(active ? [["invite", UserPlus, "Invite people", `Share code ${active.code}`] as const] : []),
      ] satisfies (readonly [FinderView, typeof Search, string, string])[]).map(([view, Icon, title, text]) => <li key={view}>
        <button type="button" onClick={() => setFinder(view)} className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-[var(--surface)]">
          <span className="grid size-8 place-items-center rounded-lg bg-[var(--surface-strong)]"><Icon className="size-4 text-accent" aria-hidden="true" /></span>
          <span className="min-w-0 flex-1"><strong className="block text-sm">{title}</strong><span className="block truncate text-xs text-secondary">{text}</span></span>
          <ChevronRight className="size-4 text-secondary" aria-hidden="true" />
        </button>
      </li>)}
    </ul>
    <p className="text-[0.7rem] text-secondary">Sample people and study times. Only “You” is real.</p>
    {finder && <GroupFinder view={finder} onClose={() => setFinder(undefined)} onView={setFinder} />}
    {copied && <span className="sr-only" role="status">Invite link copied</span>}
  </div>;
}

function MemberBook({ member, now }: { member: GroupMember; now: number }) {
  const open = Boolean(member.studyingSince);
  const colour = member.you ? "var(--color-accent)" : subjectColour(member.subject ?? member.name);
  return <li className="flex flex-col items-center text-center">
    <span className={open ? "" : "text-secondary"} style={{ color: open ? colour : undefined }}><Book open={open} colour={colour} /></span>
    <span className={`mt-1 text-sm ${member.you ? "font-extrabold" : "font-semibold"}`}>{member.name}</span>
    <span className="text-sm font-bold tabular-nums">{liveSeconds(member, now) ? formatClock(liveSeconds(member, now) * 1000) : "–"}</span>
    {open && member.subject && <span className="max-w-full truncate text-xs text-secondary">{member.subject}</span>}
  </li>;
}

function GroupTarget({ members, now, target }: { members: GroupMember[]; now: number; target: number }) {
  const hit = members.filter(m => liveSeconds(m, now) >= target * 60).length;
  return <p className="mt-4 rounded-xl bg-[var(--surface)] px-3 py-2 text-xs text-secondary">
    Group goal: {formatDuration(target * 60)} a day · <strong className="text-foreground">{hit} of {members.length}</strong> there today
  </p>;
}
