"use client";

import { useCallback, useSyncExternalStore } from "react";
import { emptyUsualWeek, parseUsualWeek, type UsualWeek } from "@/lib/usualWeek";

const changed = "elevateu:usual-week-changed";
const keyFor = (userId: string) => `elevateu:usual-week:v1:${userId}`;
const cache = new Map<string, { raw: string | null; value: UsualWeek }>();
const empty = () => emptyUsualWeek;

function snapshot(key: string) {
  try {
    const raw = window.localStorage.getItem(key);
    const cached = cache.get(key);
    if (cached && raw === cached.raw) return cached.value;
    const value = parseUsualWeek(raw);
    cache.set(key, { raw, value });
    return value;
  } catch { return emptyUsualWeek; }
}

export const readUsualWeek = (userId:string) => snapshot(keyFor(userId));

export function useUsualWeek(userId: string) {
  const key = keyFor(userId);
  const subscribe = useCallback((callback: () => void) => {
    function storage(event: StorageEvent) { if (event.key === key || event.key === null) callback(); }
    window.addEventListener(changed, callback);
    window.addEventListener("storage", storage);
    return () => { window.removeEventListener(changed, callback); window.removeEventListener("storage", storage); };
  }, [key]);
  const read = useCallback(() => snapshot(key), [key]);
  const timetable = useSyncExternalStore(subscribe, read, empty);
  const save = useCallback((next: UsualWeek) => {
    try {
      const raw=window.localStorage.getItem(key);
      if(raw!==null){const previous:unknown=JSON.parse(raw);if(!previous||typeof previous!=="object"||Array.isArray(previous)||!("slots" in previous)||!Array.isArray(previous.slots))return false;}
      // A stale form or import must not overwrite a timetable changed in another tab.
      if(snapshot(key)!==timetable)return false;
      const clean = parseUsualWeek(JSON.stringify(next));
      if (clean.slots.length !== next.slots.length || clean.mode !== next.mode || clean.cycleLength!==next.cycleLength ||
        (clean.terms?.length??0)!==(next.terms?.length??0)||(clean.holidays?.length??0)!==(next.holidays?.length??0)||(clean.exceptions?.length??0)!==(next.exceptions?.length??0)) return false;
      if(window.localStorage.getItem(key)!==raw)return false;
      window.localStorage.setItem(key, JSON.stringify(clean));
      window.dispatchEvent(new Event(changed));
      return true;
    } catch { return false; }
  }, [key,timetable]);
  return { timetable, save };
}
