"use client";

import { Check, Copy, Hash, Plus, Search, UserPlus, X } from "lucide-react";
import { createPortal } from "react-dom";
import { useEffect, useMemo, useRef, useState } from "react";
import { formatDuration, groupCode, liveSeconds, sampleMembers, subjectColour, type StudyGroup } from "@/lib/studyTimer";
import { Book } from "./Book";
import { useActiveGroup } from "./groupsData";
import { setGroups } from "./studyTimerStore";
import { useNow } from "./useStudyTimer";

export type FinderView = "find" | "create" | "join" | "invite";

const views: { id: FinderView; label: string; icon: typeof Search }[] = [
  { id: "find", label: "Find a group", icon: Search },
  { id: "create", label: "Create a group", icon: Plus },
  { id: "join", label: "Join with a code", icon: Hash },
  { id: "invite", label: "Invite people", icon: UserPlus },
];
const field = "min-h-10 w-full rounded-xl border border-[var(--surface-border)] bg-primary px-3 text-sm text-foreground focus:border-accent focus:outline-none";

export function GroupFinder({ view, onClose, onView }: { view: FinderView; onClose: () => void; onView: (view: FinderView) => void }) {
  const dialog = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    dialog.current?.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  return createPortal(<div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm" onClick={onClose}>
    <div ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="group-finder-title" onClick={e => e.stopPropagation()}
      className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-[var(--surface-border)] bg-primary-light text-foreground shadow-2xl focus:outline-none">
      <header className="flex items-center justify-between border-b border-[var(--surface-border)] px-5 py-3">
        <h2 id="group-finder-title" className="text-lg font-bold">Study groups</h2>
        <button type="button" onClick={onClose} aria-label="Close" className="grid size-9 place-items-center rounded-full hover:bg-[var(--surface-strong)]"><X className="size-4" aria-hidden="true" /></button>
      </header>
      <div className="grid min-h-0 flex-1 md:grid-cols-[12rem_1fr]">
        <nav aria-label="Study group options" className="flex gap-1 overflow-x-auto border-b border-[var(--surface-border)] p-2 md:flex-col md:border-b-0 md:border-r">
          {views.map(({ id, label, icon: Icon }) => <button key={id} type="button" aria-current={view === id ? "page" : undefined} onClick={() => onView(id)}
            className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl px-3 text-sm font-semibold ${view === id ? "bg-[var(--surface-strong)] text-foreground" : "text-secondary hover:text-foreground"}`}>
            <Icon className="size-4" aria-hidden="true" />{label}
          </button>)}
        </nav>
        <div className="min-h-0 overflow-y-auto p-4 sm:p-5">
          {view === "find" ? <FindGroups onJoined={onClose} /> : view === "create" ? <CreateGroup onDone={onClose} /> : view === "join" ? <JoinGroup onDone={onClose} /> : <InvitePeople />}
        </div>
      </div>
    </div>
  </div>, document.body);
}

function useJoin() {
  const { groups } = useActiveGroup();
  return (group: StudyGroup) => setGroups({ ...groups, joined: [group.id, ...groups.joined.filter(id => id !== group.id)].slice(0, 20), active: group.id });
}

function FindGroups({ onJoined }: { onJoined: () => void }) {
  const now = useNow(true, 30_000);
  const { list, groups } = useActiveGroup();
  const join = useJoin();
  const [q, setQ] = useState(""), [subject, setSubject] = useState("All"), [year, setYear] = useState("All"), [sort, setSort] = useState("studying"), [busy, setBusy] = useState(false);
  const rows = useMemo(() => list.filter(g => g.visibility === "public").map(g => {
    const members = g.sample ? sampleMembers(g, now) : [];
    const studying = members.filter(m => m.studyingSince).length;
    const avg = members.length ? members.reduce((n, m) => n + liveSeconds(m, now), 0) / members.length : 0;
    return { g, members: members.length, studying, avg };
  }), [list, now]);
  const subjects = ["All", ...new Set(list.map(g => g.subject))];
  const years = ["All", ...new Set(list.map(g => g.year))];
  const shown = rows
    .filter(r => !q.trim() || [r.g.name, r.g.subject, r.g.board, r.g.description].join(" ").toLowerCase().includes(q.trim().toLowerCase()))
    .filter(r => subject === "All" || r.g.subject === subject || r.g.subject === "Any subject")
    .filter(r => year === "All" || r.g.year === year || r.g.year === "Any year")
    .filter(r => !busy || r.studying > 0)
    .sort((a, b) => sort === "members" ? b.members - a.members : sort === "time" ? b.avg - a.avg : b.studying - a.studying);
  return <div>
    <label className="relative block">
      <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-secondary" aria-hidden="true" />
      <span className="sr-only">Search groups</span>
      <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search by subject, exam board or name" className={`${field} pl-9`} />
    </label>
    <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
      <label className="text-xs font-semibold text-secondary">Subject<select value={subject} onChange={e => setSubject(e.target.value)} className={`${field} mt-1`}>{subjects.map(s => <option key={s}>{s}</option>)}</select></label>
      <label className="text-xs font-semibold text-secondary">Year<select value={year} onChange={e => setYear(e.target.value)} className={`${field} mt-1`}>{years.map(s => <option key={s}>{s}</option>)}</select></label>
      <label className="text-xs font-semibold text-secondary">Sort by<select value={sort} onChange={e => setSort(e.target.value)} className={`${field} mt-1`}>
        <option value="studying">Most studying now</option><option value="members">Most members</option><option value="time">Most time a day</option></select></label>
      <label className="inline-flex min-h-10 items-center gap-2 text-sm"><input type="checkbox" checked={busy} onChange={e => setBusy(e.target.checked)} className="size-4 accent-[var(--color-accent)]" />Busy now</label>
    </div>
    <p className="mt-4 flex justify-between text-xs text-secondary"><span>{shown.length} groups</span><span>Sample groups</span></p>
    <ul className="mt-2 grid gap-3 sm:grid-cols-2">
      {shown.map(({ g, members, studying, avg }) => {
        const joined = groups.joined.includes(g.id);
        const colour = subjectColour(g.subject);
        return <li key={g.id}>
          <article className={`flex h-full flex-col rounded-2xl border p-4 ${joined ? "border-accent bg-accent/5" : "border-[var(--surface-border)] bg-[var(--surface)]"}`}>
            <p className="flex flex-wrap gap-x-2 text-xs"><strong style={{ color: colour }}>{g.subject}</strong><span className="text-secondary">{g.year}</span><span className="text-secondary">{g.board}</span></p>
            <h3 className="mt-1 font-bold">{g.name}</h3>
            <p className="mt-0.5 text-sm text-secondary">{g.description}</p>
            <div className="mt-3 flex items-center justify-between">
              <span className="flex" aria-hidden="true">{Array.from({ length: Math.min(5, Math.max(studying, 1)) }, (_, i) => <span key={i} style={{ color: colour }} className={i < studying ? "" : "text-secondary"}><Book open={i < studying} colour={colour} size={26} /></span>)}</span>
              <span className="text-xs"><strong>{studying}</strong> studying</span>
            </div>
            <div className="mt-2 flex items-center justify-between text-xs text-secondary"><span>{members} of {g.capacity}</span><span>{formatDuration(Math.round(avg))} a day each</span></div>
            <button type="button" disabled={joined} onClick={() => { join(g); onJoined(); }}
              className="mt-3 inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-accent text-sm font-semibold text-white hover:opacity-90 disabled:bg-transparent disabled:text-accent">
              {joined ? <><Check className="size-4" aria-hidden="true" />Joined</> : "Join group"}
            </button>
          </article>
        </li>;
      })}
    </ul>
  </div>;
}

function CreateGroup({ onDone }: { onDone: () => void }) {
  const { groups } = useActiveGroup();
  const [error, setError] = useState("");
  return <form className="max-w-lg space-y-3" onSubmit={e => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const name = String(data.get("name") ?? "").trim().slice(0, 60);
    if (!name) { setError("Give your group a name."); return; }
    const group: StudyGroup = {
      id: "mine-" + Date.now().toString(36), name, description: String(data.get("description") ?? "").trim().slice(0, 140) || "Our study group.",
      subject: String(data.get("subject") ?? "Any subject"), year: String(data.get("year") ?? "Any year"), board: String(data.get("board") ?? "Any board").trim() || "Any board",
      visibility: data.get("visibility") === "public" ? "public" : "private", capacity: Number(data.get("capacity")) || 20,
      code: groupCode(), dailyTargetMinutes: Number(data.get("target")) || 0, createdAt: Date.now(),
    };
    setGroups({ joined: [group.id, ...groups.joined].slice(0, 20), created: [group, ...groups.created].slice(0, 20), active: group.id });
    onDone();
  }}>
    <h3 className="text-lg font-bold">Create a group</h3>
    <label className="block text-sm font-semibold">Name<input name="name" maxLength={60} required className={`${field} mt-1`} placeholder="e.g. Year 11 Triple Science" /></label>
    <label className="block text-sm font-semibold">What’s it for?<input name="description" maxLength={140} className={`${field} mt-1`} placeholder="e.g. Past papers every weekend" /></label>
    <div className="grid gap-3 sm:grid-cols-3">
      <label className="block text-sm font-semibold">Subject<select name="subject" className={`${field} mt-1`}>{["Any subject", "Maths", "Biology", "Chemistry", "Physics", "English", "History", "Geography", "Computer Science", "Languages"].map(s => <option key={s}>{s}</option>)}</select></label>
      <label className="block text-sm font-semibold">Year<select name="year" className={`${field} mt-1`}>{["Any year", "Year 10", "Year 11", "Year 12", "Year 13", "S4", "S5", "S6"].map(s => <option key={s}>{s}</option>)}</select></label>
      <label className="block text-sm font-semibold">Exam board<input name="board" className={`${field} mt-1`} placeholder="Any board" maxLength={30} /></label>
    </div>
    <div className="grid gap-3 sm:grid-cols-3">
      <label className="block text-sm font-semibold">Who can join<select name="visibility" className={`${field} mt-1`}><option value="private">Invite only</option><option value="public">Anyone</option></select></label>
      <label className="block text-sm font-semibold">Max members<select name="capacity" defaultValue="20" className={`${field} mt-1`}>{[5, 10, 20, 30, 50].map(n => <option key={n}>{n}</option>)}</select></label>
      <label className="block text-sm font-semibold">Daily goal<select name="target" defaultValue="60" className={`${field} mt-1`}><option value="0">None</option>{[30, 60, 90, 120, 180, 240].map(n => <option key={n} value={n}>{formatDuration(n * 60)}</option>)}</select></label>
    </div>
    {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
    <button className="inline-flex min-h-11 items-center justify-center rounded-xl bg-accent px-5 text-sm font-bold text-white hover:opacity-90">Create group</button>
  </form>;
}

function JoinGroup({ onDone }: { onDone: () => void }) {
  const { list } = useActiveGroup();
  const join = useJoin();
  const [code, setCode] = useState(() => typeof location !== "undefined" ? new URLSearchParams(location.hash.slice(1)).get("group") ?? "" : "");
  const [error, setError] = useState("");
  return <form className="max-w-sm space-y-3" onSubmit={e => {
    e.preventDefault();
    const group = list.find(g => g.code.toUpperCase() === code.trim().toUpperCase());
    if (!group) { setError("No group has that code. Check it with whoever sent it."); return; }
    join(group); onDone();
  }}>
    <h3 className="text-lg font-bold">Join with a code</h3>
    <p className="text-sm text-secondary">Ask a friend for their group’s code. It’s on their Invite button.</p>
    <label className="block text-sm font-semibold">Group code<input value={code} onChange={e => { setCode(e.target.value); setError(""); }} maxLength={12} autoCapitalize="characters"
      className={`${field} mt-1 font-mono uppercase tracking-widest`} placeholder="e.g. Y13GRIND" /></label>
    {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
    <button className="inline-flex min-h-11 items-center justify-center rounded-xl bg-accent px-5 text-sm font-bold text-white hover:opacity-90">Join group</button>
  </form>;
}

function InvitePeople() {
  const { active } = useActiveGroup();
  const [copied, setCopied] = useState("");
  if (!active) return <p className="text-sm text-secondary">Create or join a group first, then invite people to it.</p>;
  const link = typeof location !== "undefined" ? `${location.origin}/hub?view=canopy#group=${active.code}` : "";
  const copy = async (text: string, what: string) => { try { await navigator.clipboard.writeText(text); setCopied(what); } catch { setCopied(""); } };
  return <div className="max-w-md space-y-4">
    <h3 className="text-lg font-bold">Invite people to {active.name}</h3>
    <div className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-4 text-center">
      <p className="text-xs font-semibold uppercase tracking-widest text-secondary">Group code</p>
      <p className="mt-1 font-mono text-3xl font-extrabold tracking-[0.25em]">{active.code}</p>
      <button type="button" onClick={() => copy(active.code, "code")} className="mt-2 inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-accent"><Copy className="size-4" aria-hidden="true" />{copied === "code" ? "Copied" : "Copy code"}</button>
    </div>
    <label className="block text-sm font-semibold">Invite link<input readOnly value={link} onFocus={e => e.currentTarget.select()} className={`${field} mt-1 text-xs`} /></label>
    <button type="button" onClick={() => copy(`Join my study group “${active.name}” on ElevateU: ${link}`, "link")}
      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-accent px-5 text-sm font-bold text-white hover:opacity-90"><Copy className="size-4" aria-hidden="true" />{copied === "link" ? "Copied" : "Copy invite"}</button>
  </div>;
}
