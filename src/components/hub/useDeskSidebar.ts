"use client";

import { useCallback, useSyncExternalStore } from "react";

const eventName = "elevateu:desk-sidebar-changed";
const collapseKey = (userId: string) => `elevateu:desk-sidebar:v1:${userId}`;
// Keep a working toggle even when this browser denies persistent storage.
const inMemory = new Map<string, boolean>();
const initial = () => false;

function isCollapsed(key: string) {
  if (inMemory.has(key)) return inMemory.get(key)!;
  try { return window.localStorage.getItem(key) === "collapsed"; }
  catch { return false; }
}

export function useDeskSidebar(userId: string) {
  const key = collapseKey(userId);
  const subscribe = useCallback((notify: () => void) => {
    const fromStorage = (event: StorageEvent) => {
      if (event.key === key || event.key === null) notify();
    };
    window.addEventListener(eventName, notify);
    window.addEventListener("storage", fromStorage);
    return () => {
      window.removeEventListener(eventName, notify);
      window.removeEventListener("storage", fromStorage);
    };
  }, [key]);
  const snapshot = useCallback(() => isCollapsed(key), [key]);
  const collapsed = useSyncExternalStore(subscribe, snapshot, initial);
  const toggle = useCallback(() => {
    const next = !isCollapsed(key);
    try {
      if (next) window.localStorage.setItem(key, "collapsed");
      else window.localStorage.removeItem(key);
      inMemory.delete(key);
    } catch { inMemory.set(key, next); }
    window.dispatchEvent(new Event(eventName));
  }, [key]);

  return { collapsed, toggle };
}
