"use client";

import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";

type Anchor = { id: string; offset: number; control?: string };
const entryKey = "euQuestionBankAnchor";
const selector = "[data-qbank-question]";
const controls = "[data-qbank-anchor-control]";

function ids(card: HTMLElement) {
  return card.dataset.qbankQuestion?.split(" ") ?? [];
}
function snapshot(root: HTMLElement, target?: Element): Anchor[] {
  const clicked = target?.closest<HTMLElement>(selector);
  if (clicked && root.contains(clicked)) {
    const control = target?.closest<HTMLElement>(controls);
    if (control && clicked.contains(control)) return [{
      id: ids(clicked)[0], offset: control.getBoundingClientRect().top, control: control.dataset.qbankAnchorControl,
    }];
  }
  return Array.from(root.querySelectorAll<HTMLElement>(selector)).flatMap(card => {
    const { top, bottom } = card.getBoundingClientRect();
    return bottom > 72 && top < window.innerHeight ? [{ id: ids(card)[0], offset: top }] : [];
  });
}
function place(root: HTMLElement, anchors: Anchor[]) {
  const cards = Array.from(root.querySelectorAll<HTMLElement>(selector));
  for (const { id, offset, control } of anchors) {
    const card = cards.find(node => ids(node).includes(id));
    if (!card) continue;
    const node = control ? Array.from(card.querySelectorAll<HTMLElement>(controls)).find(e => e.dataset.qbankAnchorControl === control) ?? card : card;
    const delta = node.getBoundingClientRect().top - offset;
    if (Math.abs(delta) > 1) window.scrollBy({ top: delta, behavior: "instant" });
    return true;
  }
  return false;
}
function entry(path: string): Anchor | undefined {
  const saved = window.history.state?.[entryKey];
  if (saved?.path !== path || typeof saved.anchor?.id !== "string" || !Number.isFinite(saved.anchor.offset)) return;
  return saved.anchor;
}

/** Preserve the question (including its screen position), not a raw page scroll value. */
export function useQuestionViewport(
  rootRef: RefObject<HTMLElement | null>, path: string, layout: string, onMissing: (id: string) => boolean,
) {
  const before = useRef<Anchor[]>([]);
  const back = useRef<Anchor | null | undefined>(undefined);
  const initial = useRef(false);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (!initial.current) {
      initial.current = true;
      back.current = entry(path) ?? null;
    }
    if (back.current) {
      const anchor = back.current;
      if (place(root, [anchor])) {
        back.current = null;
        // The browser may still apply its default history restoration after hydration.
        const frame = requestAnimationFrame(() => place(root, [anchor]));
        return () => cancelAnimationFrame(frame);
      }
      if (onMissing(anchor.id)) return;
      back.current = null;
    }
    if (before.current.length) {
      place(root, before.current);
      before.current = [];
    }
  }, [layout, onMissing, path, rootRef]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let frame: number | undefined;
    let historyTimer: number | undefined;
    function remember() {
      if (!root) return;
      const anchor = snapshot(root)[0];
      try {
        if (anchor) window.history.replaceState({ ...window.history.state, [entryKey]: { path, anchor } }, "");
        else if (!back.current && entry(path)) {
          const state = { ...window.history.state };
          delete state[entryKey];
          window.history.replaceState(state, "");
        }
      } catch { /* A browser history restriction should not block studying. */ }
    }
    function capture(e: Event) {
      const target = e.target instanceof Element ? e.target : null;
      if (!root || !target) return;
      if (e.type === "click" && target.closest("a[href]")) remember();
      if (!target.closest(`[aria-label="Question Bank filters"], [data-qbank-filter], ${controls}`)) return;
      before.current = snapshot(root, target);
      if (frame !== undefined) cancelAnimationFrame(frame);
      // Discard snapshots from interactions that didn't re-render or move results.
      frame = requestAnimationFrame(() => { before.current = []; });
    }
    function shown(e: PageTransitionEvent) {
      if (!e.persisted || !root) return;
      const anchor = entry(path);
      if (anchor) place(root, [anchor]);
    }
    function scrolled() {
      window.clearTimeout(historyTimer);
      historyTimer = window.setTimeout(remember, 200);
    }
    document.addEventListener("click", capture, true);
    document.addEventListener("change", capture, true);
    document.addEventListener("input", capture, true);
    window.addEventListener("pagehide", remember);
    window.addEventListener("pageshow", shown);
    window.addEventListener("scroll", scrolled, { passive: true });
    return () => {
      if (frame !== undefined) cancelAnimationFrame(frame);
      window.clearTimeout(historyTimer);
      document.removeEventListener("click", capture, true);
      document.removeEventListener("change", capture, true);
      document.removeEventListener("input", capture, true);
      window.removeEventListener("pagehide", remember);
      window.removeEventListener("pageshow", shown);
      window.removeEventListener("scroll", scrolled);
    };
  }, [path, rootRef]);
}
export function hasQuestionViewport(path: string, id: string) { return entry(path)?.id === id; }
