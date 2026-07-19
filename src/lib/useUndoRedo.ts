"use client";

import { useCallback, useRef, useState } from "react";

const MAX_HISTORY = 100;
// Changes made within this window of the previous one are treated as the same
// step, so typing a title is one undo rather than one per keystroke.
const COALESCE_MS = 600;

type History<T> = { past: T[]; present: T; future: T[] };

// Drop-in replacement for useState that keeps an undo/redo stack. `set` takes a
// value or an updater, exactly like setState.
export function useUndoRedo<T>(initial: T) {
  const [history, setHistory] = useState<History<T>>({
    past: [],
    present: initial,
    future: [],
  });
  const lastCommit = useRef(0);

  const set = useCallback((updater: T | ((prev: T) => T)) => {
    const now = Date.now();
    const coalesce = now - lastCommit.current < COALESCE_MS;
    lastCommit.current = now;

    setHistory((h) => {
      const next =
        typeof updater === "function"
          ? (updater as (prev: T) => T)(h.present)
          : updater;
      if (Object.is(next, h.present)) return h;
      // Coalescing: replace the current state without adding a history step.
      if (coalesce && h.past.length > 0) {
        return { past: h.past, present: next, future: [] };
      }
      return {
        past: [...h.past, h.present].slice(-MAX_HISTORY),
        present: next,
        future: [],
      };
    });
  }, []);

  const undo = useCallback(() => {
    lastCommit.current = 0;
    setHistory((h) =>
      h.past.length === 0
        ? h
        : {
            past: h.past.slice(0, -1),
            present: h.past[h.past.length - 1],
            future: [h.present, ...h.future],
          },
    );
  }, []);

  const redo = useCallback(() => {
    lastCommit.current = 0;
    setHistory((h) =>
      h.future.length === 0
        ? h
        : {
            past: [...h.past, h.present],
            present: h.future[0],
            future: h.future.slice(1),
          },
    );
  }, []);

  // Replace the state and clear history (e.g. after a successful save).
  const reset = useCallback((value: T) => {
    lastCommit.current = 0;
    setHistory({ past: [], present: value, future: [] });
  }, []);

  return {
    state: history.present,
    set,
    undo,
    redo,
    reset,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
  };
}
