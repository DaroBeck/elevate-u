// Reads an iCalendar (.ics) file from Google Calendar, Apple Calendar, Outlook
// and the like, so its events can sit beside a student's study plan. Handles
// time zones, all-day events and the repeating rules timetables use most.

import { instantInZone } from "./examTimetable";

export type ImportedEvent = {
  uid: string;
  title: string;
  /** Local wall-clock date and time in the student's zone. */
  date: string;
  time: string;
  duration: number;
  allDay: boolean;
  location?: string;
};

type Raw = { name: string; params: Record<string, string>; value: string };
type When = { at: number; allDay: boolean; date?: string };

const day = 86_400_000;
const maxEvents = 1500;
const maxOccurrences = 400;

function unfold(text: string) {
  return text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").replace(/\n[ \t]/g, "").split("\n");
}

function parseLine(line: string): Raw | undefined {
  const colon = line.search(/:(?=(?:[^"]*"[^"]*")*[^"]*$)/);
  if (colon < 1) return;
  const [name, ...paramParts] = line.slice(0, colon).split(";");
  const params: Record<string, string> = {};
  for (const p of paramParts) {
    const eq = p.indexOf("=");
    if (eq > 0) params[p.slice(0, eq).toUpperCase()] = p.slice(eq + 1).replace(/^"|"$/g, "");
  }
  return { name: name.toUpperCase(), params, value: line.slice(colon + 1) };
}

function unescape(value: string) {
  return value.replace(/\\n/gi, " ").replace(/\\([,;\\])/g, "$1").replace(/\s+/g, " ").trim();
}

const pad = (n: number) => String(n).padStart(2, "0");
function localParts(at: number, zone: string) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-GB", {
    timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(at).map(p => [p.type, p.value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}

function validZone(zone?: string) {
  if (!zone) return;
  try { new Intl.DateTimeFormat("en-GB", { timeZone: zone }); return zone; } catch { return; }
}

/** DTSTART/DTEND/EXDATE/UNTIL value to an instant. Floating times use `zone`. */
export function icsInstant(value: string, params: Record<string, string>, zone: string): When | undefined {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(value.trim());
  if (!m) return;
  const date = `${m[1]}-${m[2]}-${m[3]}`;
  if (!m[4] || params.VALUE === "DATE") {
    const at = instantInZone(date, "00:00", zone);
    return at ? { at: +at, allDay: true, date } : undefined;
  }
  const time = `${m[4]}:${m[5]}`;
  if (m[7]) return { at: Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] ?? 0)), allDay: false };
  const at = instantInZone(date, time, validZone(params.TZID) ?? zone);
  return at ? { at: +at, allDay: false } : undefined;
}

const weekdays = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];

/** Start instants of a repeating event inside [from, to). */
function expand(start: When, rule: string, zone: string, from: number, to: number, exdates: Set<number>): number[] {
  const r = Object.fromEntries(rule.split(";").map(p => p.split("=")).filter(p => p.length === 2).map(([k, v]) => [k.toUpperCase(), v]));
  const freq = r.FREQ;
  const interval = Math.max(1, Math.min(52, Number(r.INTERVAL) || 1));
  const count = r.COUNT ? Math.min(maxOccurrences * 4, Number(r.COUNT) || 0) : Infinity;
  const until = r.UNTIL ? icsInstant(r.UNTIL, {}, zone)?.at ?? Infinity : Infinity;
  const end = Math.min(to, until === Infinity ? to : until + (until % day === 0 && start.allDay ? day : 1));
  // Step on wall-clock dates so a weekly 9am lesson stays at 9am across clock changes.
  const first = localParts(start.at, zone);
  const [y, mo, d] = first.date.split("-").map(Number);
  const byDay = (r.BYDAY ?? "").split(",").map(x => weekdays.indexOf(x.slice(-2))).filter(x => x >= 0);
  const out: number[] = [];
  let seen = 0;
  const emit = (date: Date) => {
    const iso = `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
    const at = start.allDay ? instantInZone(iso, "00:00", zone) : instantInZone(iso, first.time, zone);
    if (!at || +at < start.at) return true;
    if (+at >= end || seen >= count) return false;
    seen++;
    if (+at >= from && !exdates.has(+at)) out.push(+at);
    return out.length < maxOccurrences;
  };
  for (let step = 0; step < 3000; step++) {
    if (freq === "DAILY") {
      if (!emit(new Date(Date.UTC(y, mo - 1, d + step * interval)))) break;
    } else if (freq === "WEEKLY") {
      const weekStart = new Date(Date.UTC(y, mo - 1, d + step * 7 * interval));
      const days = byDay.length ? byDay : [weekStart.getUTCDay()];
      const startDow = new Date(Date.UTC(y, mo - 1, d)).getUTCDay();
      // Days are counted from the week of DTSTART, starting Monday.
      const monday = new Date(Date.UTC(y, mo - 1, d - ((startDow + 6) % 7) + step * 7 * interval));
      let go = true;
      for (const dow of [...days].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7))) {
        if (!emit(new Date(Date.UTC(monday.getUTCFullYear(), monday.getUTCMonth(), monday.getUTCDate() + ((dow + 6) % 7))))) { go = false; break; }
      }
      if (!go) break;
    } else if (freq === "MONTHLY") {
      if (!emit(new Date(Date.UTC(y, mo - 1 + step * interval, d)))) break;
    } else if (freq === "YEARLY") {
      if (!emit(new Date(Date.UTC(y + step * interval, mo - 1, d)))) break;
    } else break;
  }
  return out;
}

/** The calendar's display name, if it has one. */
export function icsCalendarName(text: string) {
  for (const line of unfold(text).slice(0, 60)) {
    const raw = parseLine(line);
    if (raw?.name === "X-WR-CALNAME" && raw.value.trim()) return unescape(raw.value).slice(0, 60);
  }
}

/** Events that fall between `from` and `to`, as wall-clock times in `zone`. */
export function parseIcs(text: string, zone: string, from: number, to: number): ImportedEvent[] {
  if (!/BEGIN:VCALENDAR/i.test(text.slice(0, 2000))) return [];
  const lines = unfold(text);
  const events: ImportedEvent[] = [];
  const overrides = new Map<string, Set<number>>();
  let current: Raw[] | null = null;
  const blocks: Raw[][] = [];
  for (const line of lines) {
    const upper = line.toUpperCase();
    if (upper === "BEGIN:VEVENT") { current = []; continue; }
    if (upper === "END:VEVENT") { if (current) blocks.push(current); current = null; continue; }
    if (current && current.length < 200) { const raw = parseLine(line); if (raw) current.push(raw); }
  }
  // Moved single occurrences (RECURRENCE-ID) replace the occurrence they name.
  for (const block of blocks) {
    const uid = block.find(r => r.name === "UID")?.value ?? "";
    const rid = block.find(r => r.name === "RECURRENCE-ID");
    const at = rid && icsInstant(rid.value, rid.params, zone);
    if (uid && at) overrides.set(uid, (overrides.get(uid) ?? new Set()).add(at.at));
  }
  for (const block of blocks) {
    if (events.length >= maxEvents) break;
    const get = (name: string) => block.find(r => r.name === name);
    if ((get("STATUS")?.value ?? "").toUpperCase() === "CANCELLED") continue;
    const dtstart = get("DTSTART");
    const start = dtstart && icsInstant(dtstart.value, dtstart.params, zone);
    if (!start) continue;
    const dtend = get("DTEND");
    const endAt = dtend && icsInstant(dtend.value, dtend.params, zone);
    const durationMatch = /^P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?$/.exec(get("DURATION")?.value ?? "");
    const length = endAt ? endAt.at - start.at : durationMatch
      ? ((+(durationMatch[1] ?? 0) * 7 + +(durationMatch[2] ?? 0)) * 1440 + +(durationMatch[3] ?? 0) * 60 + +(durationMatch[4] ?? 0)) * 60_000
      : start.allDay ? day : 3_600_000;
    const uid = (get("UID")?.value ?? "").slice(0, 120) || `event-${events.length}`;
    const title = unescape(get("SUMMARY")?.value ?? "").slice(0, 100) || "Busy";
    const location = unescape(get("LOCATION")?.value ?? "").slice(0, 100) || undefined;
    const exdates = new Set<number>(overrides.get(uid));
    if (!get("RECURRENCE-ID")) {
      for (const ex of block.filter(r => r.name === "EXDATE")) {
        for (const v of ex.value.split(",")) { const at = icsInstant(v, ex.params, zone); if (at) exdates.add(at.at); }
      }
    } else exdates.clear();
    const rule = !get("RECURRENCE-ID") ? get("RRULE")?.value : undefined;
    const starts = rule ? expand(start, rule, zone, from - length, to, exdates) : start.at + length > from && start.at < to ? [start.at] : [];
    for (const at of starts) {
      if (events.length >= maxEvents) break;
      const wall = localParts(at, zone);
      const minutes = Math.max(5, Math.round(length / 60_000));
      events.push({
        uid: rule ? `${uid}#${at}` : get("RECURRENCE-ID") ? `${uid}#${at}` : uid, title, location,
        date: start.allDay ? (rule ? wall.date : start.date ?? wall.date) : wall.date,
        time: start.allDay ? "00:00" : wall.time,
        duration: start.allDay ? Math.max(1, Math.round(length / day)) * 1440 : Math.min(minutes, 1440 * 14),
        allDay: start.allDay,
      });
    }
  }
  return events.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
}

/** webcal:// and http(s):// addresses from Google, Apple, Outlook and Proton. */
export const calendarHosts = [
  "calendar.google.com", "outlook.live.com", "outlook.office365.com", "outlook.office.com", "calendar.proton.me", "calendar.yahoo.com",
];
export function calendarFeedUrl(input: string): URL | undefined {
  try {
    const url = new URL(input.trim().replace(/^webcals?:\/\//i, "https://"));
    if (url.protocol !== "https:" || url.username || url.password || url.port) return;
    const host = url.hostname.toLowerCase();
    if (!calendarHosts.includes(host) && !/^p\d{1,3}-(?:caldav|calendars)\.icloud\.com$/.test(host)) return;
    return url;
  } catch { return; }
}
