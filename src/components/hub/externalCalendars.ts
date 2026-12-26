"use client";

import { useCallback, useSyncExternalStore } from "react";
import { icsCalendarName, parseIcs, type ImportedEvent } from "@/lib/icsImport";
import type { PlannerColor } from "@/lib/plannerColors";

export type ExternalCalendar = {
  id: string;
  name: string;
  color: PlannerColor;
  source: "url" | "file";
  url?: string;
  events: ImportedEvent[];
  fetchedAt: number;
  hidden?: boolean;
  error?: string;
};

const key = (owner: string) => "elevateu:external-calendars:v1:" + owner;
const changed = "elevateu:external-calendars";
const empty: ExternalCalendar[] = [];
const cache = new Map<string, { raw: string | null; value: ExternalCalendar[] }>();
const colours: PlannerColor[] = ["slate", "lavender", "peach", "mint", "rose", "blue"];
const day = 86_400_000;
export const maxCalendars = 6;

export function readExternalCalendars(owner: string): ExternalCalendar[] {
  let raw: string | null = null;
  try { raw = localStorage.getItem(key(owner)); } catch { return empty; }
  const hit = cache.get(owner);
  if (hit && hit.raw === raw) return hit.value;
  let value = empty;
  try {
    const parsed: unknown = JSON.parse(raw ?? "[]");
    if (Array.isArray(parsed)) value = parsed.filter((c): c is ExternalCalendar => Boolean(c) && typeof c.id === "string" && typeof c.name === "string" && Array.isArray(c.events)).slice(0, maxCalendars);
  } catch { /* A damaged list is treated as empty. */ }
  cache.set(owner, { raw, value });
  return value;
}

function write(owner: string, next: ExternalCalendar[]) {
  try {
    localStorage.setItem(key(owner), JSON.stringify(next));
    window.dispatchEvent(new Event(changed));
    return true;
  } catch { return false; }
}

function subscribe(listener: () => void) {
  const storage = (e: StorageEvent) => { if (!e.key || e.key.startsWith("elevateu:external-calendars:")) listener(); };
  window.addEventListener(changed, listener);
  window.addEventListener("storage", storage);
  return () => { window.removeEventListener(changed, listener); window.removeEventListener("storage", storage); };
}

export function useExternalCalendars(owner: string) {
  const snapshot = useCallback(() => readExternalCalendars(owner), [owner]);
  return useSyncExternalStore(subscribe, snapshot, () => empty);
}

const zone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/London";
const window_ = () => { const now = Date.now(); return [now - 35 * day, now + 200 * day] as const; };

export function eventsFromIcs(text: string) {
  const [from, to] = window_();
  return parseIcs(text, zone(), from, to);
}

export function addCalendar(owner: string, input: { name?: string; fallbackName?: string; source: "url" | "file"; url?: string; text: string }) {
  const list = readExternalCalendars(owner);
  if (list.length >= maxCalendars) return { ok: false as const, reason: "full" };
  const events = eventsFromIcs(input.text);
  const used = new Set(list.map(c => c.color));
  const calendar: ExternalCalendar = {
    id: crypto.randomUUID(), name: (input.name?.trim() || icsCalendarName(input.text) || input.fallbackName?.trim() || "My calendar").slice(0, 60),
    color: colours.find(c => !used.has(c)) ?? "slate", source: input.source, url: input.url, events, fetchedAt: Date.now(),
  };
  return write(owner, [...list, calendar]) ? { ok: true as const, calendar } : { ok: false as const, reason: "storage" };
}

export function updateCalendar(owner: string, id: string, patch: Partial<ExternalCalendar>) {
  return write(owner, readExternalCalendars(owner).map(c => c.id === id ? { ...c, ...patch } : c));
}

export function removeCalendar(owner: string, id: string) {
  return write(owner, readExternalCalendars(owner).filter(c => c.id !== id));
}

export async function fetchCalendarText(url: string) {
  const response = await fetch("/api/calendar/fetch", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url }) });
  if (!response.ok) {
    const body = await response.json().catch(() => ({})) as { error?: string };
    throw new Error(body.error ?? "unreachable");
  }
  return response.text();
}

/** Re-reads linked calendars that are more than half an hour old. */
export async function refreshCalendars(owner: string, force = false) {
  for (const calendar of readExternalCalendars(owner)) {
    if (calendar.source !== "url" || !calendar.url || (!force && Date.now() - calendar.fetchedAt < 30 * 60_000)) continue;
    try {
      const text = await fetchCalendarText(calendar.url);
      updateCalendar(owner, calendar.id, { events: eventsFromIcs(text), fetchedAt: Date.now(), error: undefined });
    } catch {
      updateCalendar(owner, calendar.id, { error: "Couldn’t refresh just now.", fetchedAt: Date.now() });
    }
  }
}

export type ExternalBlock = ImportedEvent & { calendarId: string; calendarName: string; color: PlannerColor };

/** Visible events from every calendar that isn't hidden. */
export function visibleExternal(calendars: readonly ExternalCalendar[]): ExternalBlock[] {
  return calendars.filter(c => !c.hidden).flatMap(c => c.events.map(e => ({ ...e, calendarId: c.id, calendarName: c.name, color: c.color })));
}
