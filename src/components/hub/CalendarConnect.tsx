"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import { Check, Copy, Link2, RefreshCw, Trash2, Upload } from "lucide-react";
import { addCalendar, fetchCalendarText, maxCalendars, refreshCalendars, removeCalendar, updateCalendar, type ExternalCalendar } from "./externalCalendars";
import { PlannerDialog } from "./StudyCalendarGrid";

const fetchErrors: Record<string, string> = {
  unsupported: "That link isn’t a calendar address we can read. Use the secret iCal or public .ics address from your calendar app.",
  "not-found": "Your calendar app says that address doesn’t exist. Check it’s the full secret address.",
  "too-large": "That calendar is too big to show here.",
  "not-calendar": "That address didn’t return a calendar.",
  unreachable: "We couldn’t reach that calendar just now. Try again in a minute.",
};

const guides = [
  { name: "Google Calendar", steps: "Settings → your calendar → Integrate calendar → copy “Secret address in iCal format”." },
  { name: "Apple Calendar", steps: "On iCloud.com or a Mac, share the calendar as a Public Calendar and copy the webcal:// link." },
  { name: "Outlook", steps: "Settings → Calendar → Shared calendars → Publish a calendar → copy the ICS link." },
  { name: "Notion Calendar", steps: "It shows your Google calendars, so use the Google Calendar address." },
];

function ago(time: number) {
  const minutes = Math.round((Date.now() - time) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return minutes + " min ago";
  const hours = Math.round(minutes / 60);
  return hours < 24 ? hours + " h ago" : Math.round(hours / 24) + " days ago";
}

/** Rail list: tick a calendar to show or hide it. */
export function CalendarList({ owner, calendars, onConnect }: { owner: string; calendars: readonly ExternalCalendar[]; onConnect: () => void }) {
  return <section className="planner-calendars" aria-label="Calendars">
    <p className="planner-calendars-label">Calendars</p>
    <label><input type="checkbox" checked disabled /><span className="planner-calendar-swatch" data-color="blue" aria-hidden />Study plan</label>
    {calendars.map(c => <label key={c.id} title={c.error ?? (c.source === "url" ? "Updated " + ago(c.fetchedAt) : "Imported file")}>
      <input type="checkbox" checked={!c.hidden} onChange={e => updateCalendar(owner, c.id, { hidden: !e.target.checked })} />
      <span className="planner-calendar-swatch" data-color={c.color} aria-hidden /><span className="truncate">{c.name}</span>
      {c.error && <small aria-label="Not updated">!</small>}
    </label>)}
    <button type="button" className="planner-button" onClick={onConnect}><Link2 size={15} aria-hidden /> Connect calendars</button>
  </section>;
}

export function CalendarConnect({ owner, calendars, onClose }: { owner: string; calendars: readonly ExternalCalendar[]; onClose: () => void }) {
  const [tab, setTab] = useState<"in" | "out">("in");
  return <PlannerDialog title="Connect calendars" onClose={onClose}>
    <div className="planner-segment mb-3" role="tablist" aria-label="Direction">
      <button type="button" role="tab" aria-selected={tab === "in"} onClick={() => setTab("in")}>Show my calendars here</button>
      <button type="button" role="tab" aria-selected={tab === "out"} onClick={() => setTab("out")}>Put my plan in my calendar</button>
    </div>
    {tab === "in" ? <ImportCalendars owner={owner} calendars={calendars} /> : <PublishPlan />}
  </PlannerDialog>;
}

function ImportCalendars({ owner, calendars }: { owner: string; calendars: readonly ExternalCalendar[] }) {
  const id = useId();
  const [url, setUrl] = useState(""), [name, setName] = useState(""), [busy, setBusy] = useState(false), [message, setMessage] = useState("");
  const full = calendars.length >= maxCalendars;

  function added(result: ReturnType<typeof addCalendar>) {
    if (!result.ok) { setMessage(result.reason === "full" ? `You can connect up to ${maxCalendars} calendars.` : "This browser couldn’t save the calendar."); return false; }
    const count = result.calendar.events.length;
    setMessage(`Added “${result.calendar.name}” with ${count} ${count === 1 ? "event" : "events"} in the next few months.`);
    return true;
  }

  async function subscribe(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setMessage("");
    try {
      const address = url.trim();
      const text = await fetchCalendarText(address);
      if (added(addCalendar(owner, { name, source: "url", url: address, text }))) { setUrl(""); setName(""); }
    } catch (error) {
      setMessage(fetchErrors[error instanceof Error ? error.message : ""] ?? fetchErrors.unreachable);
    } finally { setBusy(false); }
  }

  async function importFile(file: File | undefined) {
    if (!file) return;
    if (file.size > 3_000_000) { setMessage(fetchErrors["too-large"]); return; }
    const text = await file.text();
    if (!/BEGIN:VCALENDAR/i.test(text.slice(0, 2000))) { setMessage("That file isn’t an .ics calendar."); return; }
    added(addCalendar(owner, { name, fallbackName: file.name.replace(/\.ics$/i, ""), source: "file", text }));
  }

  return <div className="space-y-4 text-sm">
    <p className="text-secondary">See school, clubs and family plans next to your revision, so you only plan into free time. Your calendar stays read-only and is only kept in this browser.</p>
    {calendars.length > 0 && <ul className="space-y-2" aria-label="Connected calendars">
      {calendars.map(c => <li key={c.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--surface-border)] px-3 py-2">
        <span className="planner-calendar-swatch" data-color={c.color} aria-hidden />
        <input aria-label={"Name of " + c.name} className="planner-input min-w-0 flex-1" defaultValue={c.name} maxLength={60} onBlur={e => { const v = e.target.value.trim(); if (v && v !== c.name) updateCalendar(owner, c.id, { name: v }); }} />
        <span className="text-xs text-secondary">{c.error ?? (c.source === "url" ? "Updated " + ago(c.fetchedAt) : "From a file")} · {c.events.length} events</span>
        {c.source === "url" && <button type="button" className="planner-icon" aria-label={"Refresh " + c.name} onClick={() => void refreshCalendars(owner, true)}><RefreshCw size={16} aria-hidden /></button>}
        <button type="button" className="planner-icon" aria-label={"Remove " + c.name} onClick={() => removeCalendar(owner, c.id)}><Trash2 size={16} aria-hidden /></button>
      </li>)}
    </ul>}
    <form onSubmit={subscribe} className="grid gap-2">
      <label htmlFor={id + "u"} className="font-semibold">Calendar address</label>
      <input id={id + "u"} className="planner-input" type="url" inputMode="url" required disabled={full} placeholder="webcal://… or https://….ics" value={url} onChange={e => setUrl(e.target.value)} />
      <label htmlFor={id + "n"} className="font-semibold">Name <span className="font-normal text-secondary">(optional)</span></label>
      <input id={id + "n"} className="planner-input" maxLength={60} disabled={full} placeholder="School timetable" value={name} onChange={e => setName(e.target.value)} />
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="planner-button" data-primary="true" disabled={busy || full}>{busy ? "Connecting…" : "Connect"}</button>
        <label className="planner-button cursor-pointer" aria-disabled={full}>
          <Upload size={15} aria-hidden /> Import an .ics file
          <input type="file" accept=".ics,text/calendar" className="sr-only" disabled={full} onChange={e => { void importFile(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
      </div>
    </form>
    {message && <p role="status" className="text-secondary">{message}</p>}
    <details>
      <summary className="cursor-pointer font-semibold">Where do I find my calendar address?</summary>
      <dl className="mt-2 space-y-2">{guides.map(g => <div key={g.name}><dt className="font-semibold">{g.name}</dt><dd className="text-secondary">{g.steps}</dd></div>)}</dl>
      <p className="mt-2 text-xs text-secondary">Linked calendars refresh every half hour while your plan is open. Anyone with a secret address can see that calendar, so don’t share it.</p>
    </details>
  </div>;
}

type FeedState = { status: "loading" } | { status: "ready"; url: string } | { status: "off"; signIn?: boolean };

async function requestFeed(reset: boolean): Promise<FeedState> {
  try {
    const response = await fetch("/api/calendar/feed-link", { method: reset ? "POST" : "GET", cache: "no-store" });
    const body = await response.json() as { available?: boolean; url?: string; signIn?: boolean };
    if (!body.available || !body.url) return { status: "off", signIn: body.signIn };
    const url = new URL(body.url);
    url.searchParams.set("tz", Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/London");
    return { status: "ready", url: url.href };
  } catch { return { status: "off" }; }
}

function PublishPlan() {
  const [feed, setFeed] = useState<FeedState>({ status: "loading" }), [copied, setCopied] = useState(false), [confirm, setConfirm] = useState(false);

  useEffect(() => {
    let alive = true;
    void requestFeed(false).then(next => { if (alive) setFeed(next); });
    return () => { alive = false; };
  }, []);

  if (feed.status === "loading") return <p className="text-sm text-secondary" role="status">Getting your calendar link…</p>;
  if (feed.status === "off") return <div className="space-y-2 text-sm">
    <p>{feed.signIn ? "Sign in to get a live link that keeps Google, Apple or Outlook Calendar up to date with your plan." : "Live calendar links aren’t switched on yet."}</p>
    <p className="text-secondary">For now, use <strong>Export plan (.ics)</strong> under the calendar for a one-off copy.</p>
  </div>;

  const webcal = feed.url.replace(/^https:/, "webcal:");
  const google = "https://calendar.google.com/calendar/r?cid=" + encodeURIComponent(webcal);
  const outlook = "https://outlook.live.com/calendar/0/addfromweb?url=" + encodeURIComponent(feed.url) + "&name=" + encodeURIComponent("ElevateU study plan");
  return <div className="space-y-4 text-sm">
    <p className="text-secondary">Subscribe once and your study sessions show up in your normal calendar. Changes you make here appear there within a few hours. Your plan needs to be saved to your account.</p>
    <div className="flex flex-wrap gap-2">
      <a className="planner-button" data-primary="true" href={google} target="_blank" rel="noreferrer">Add to Google Calendar</a>
      <a className="planner-button" href={webcal}>Add to Apple Calendar</a>
      <a className="planner-button" href={outlook} target="_blank" rel="noreferrer">Add to Outlook</a>
    </div>
    <div className="grid gap-1">
      <label htmlFor="plan-feed" className="font-semibold">Or copy the link</label>
      <div className="flex gap-2">
        <input id="plan-feed" className="planner-input min-w-0 flex-1" readOnly value={feed.url} onFocus={e => e.target.select()} />
        <button type="button" className="planner-button" onClick={() => { void navigator.clipboard?.writeText(feed.url).then(() => setCopied(true)); }}>{copied ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}{copied ? "Copied" : "Copy"}</button>
      </div>
    </div>
    <p className="text-xs text-secondary">This link is private to you. If you shared it by mistake, make a new one and the old link stops working.</p>
    {confirm ? <div className="flex flex-wrap items-center gap-2"><span>Make a new link?</span>
      <button type="button" className="planner-button" onClick={() => { setConfirm(false); setCopied(false); setFeed({ status: "loading" }); void requestFeed(true).then(setFeed); }}>Yes, new link</button>
      <button type="button" className="planner-button" onClick={() => setConfirm(false)}>Cancel</button></div>
      : <button type="button" className="planner-button" onClick={() => setConfirm(true)}>Make a new link</button>}
  </div>;
}
