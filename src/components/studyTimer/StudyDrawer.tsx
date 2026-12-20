"use client";

import { BarChart3, Clock3, GripHorizontal, Library, PanelRightClose, PanelRightOpen, Users, X } from "lucide-react";
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { TimerTab as Tab } from "@/lib/studyTimer";
import { BoardsTab } from "./BoardsTab";
import { GroupsTab } from "./GroupsTab";
import { InsightsTab } from "./InsightsTab";
import { setTimerUi, useTimerUi } from "./studyTimerStore";
import { TimerTab } from "./TimerTab";

const tabs: { id: Tab; label: string; Icon: typeof Clock3 }[] = [
  { id: "timer", label: "Timer", Icon: Clock3 },
  { id: "groups", label: "Groups", Icon: Users },
  { id: "boards", label: "Boards", Icon: Library },
  { id: "insights", label: "Insights", Icon: BarChart3 },
];
const width = 400, snap = 32;

/** The study panel: floats where you drag it, or docks to the right and splits the page. */
export function StudyDrawer() {
  const ui = useTimerUi();
  const panel = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<{ x: number; y: number; dx: number; dy: number; near: boolean }>();
  const [wide, setWide] = useState(false);

  useEffect(() => {
    const query = matchMedia("(min-width: 1024px)");
    const update = () => setWide(query.matches);
    update(); query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  const docked = ui.open && ui.docked && wide;
  useEffect(() => {
    document.documentElement.classList.toggle("study-docked", docked);
    if (docked) {
      const header = document.querySelector(".site-header");
      document.documentElement.style.setProperty("--study-top", `${Math.round(header?.getBoundingClientRect().height ?? 0)}px`);
    }
    return () => document.documentElement.classList.remove("study-docked");
  }, [docked]);

  useEffect(() => {
    if (!ui.open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !document.querySelector("[aria-modal='true']")) setTimerUi({ open: false }); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [ui.open]);

  if (!ui.open) return null;

  const startDrag = (e: ReactPointerEvent) => {
    if (!wide || (e.target as HTMLElement).closest("button")) return;
    const box = panel.current?.getBoundingClientRect();
    if (!box) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const x = box.left, y = box.top;
    setDrag({ x, y, dx: e.clientX - x, dy: e.clientY - y, near: docked });
    if (docked) setTimerUi({ docked: false, x, y });
  };
  const moveDrag = (e: ReactPointerEvent) => {
    if (!drag) return;
    const x = Math.min(window.innerWidth - 120, Math.max(8 - width + 120, e.clientX - drag.dx));
    const y = Math.min(window.innerHeight - 60, Math.max(8, e.clientY - drag.dy));
    setDrag({ ...drag, x, y, near: x + width >= window.innerWidth - snap });
  };
  const endDrag = () => {
    if (!drag) return;
    if (drag.near) setTimerUi({ docked: true });
    else setTimerUi({ docked: false, x: Math.round(drag.x), y: Math.round(drag.y) });
    setDrag(undefined);
  };

  const pos = drag ?? (ui.x >= 0 && ui.y >= 0 ? { x: ui.x, y: ui.y } : undefined);
  const floatingStyle = wide && !docked
    ? { left: pos ? Math.min(pos.x, (typeof window === "undefined" ? 1600 : window.innerWidth) - 120) : undefined, top: pos ? pos.y : 76, right: pos ? undefined : 16, width }
    : undefined;

  return <>
    {drag?.near && <div aria-hidden="true" className="pointer-events-none fixed inset-y-0 right-0 z-[69] border-l-2 border-dashed border-accent bg-accent/10" style={{ width }} />}
    <aside id="study-drawer" ref={panel} aria-label="Study timer and groups"
      className={docked
        ? "study-drawer fixed bottom-0 right-0 top-[var(--study-top,0px)] z-[45] flex flex-col border-l border-[var(--surface-border)] bg-primary-light text-foreground shadow-2xl"
        : wide
          ? `study-drawer fixed z-[70] flex max-h-[calc(100vh-5.5rem)] flex-col rounded-3xl border border-[var(--surface-border)] bg-primary-light text-foreground shadow-2xl ${drag ? "opacity-90" : ""}`
          : "study-drawer fixed inset-x-0 bottom-0 z-[70] flex max-h-[85vh] flex-col rounded-t-3xl border-t border-[var(--surface-border)] bg-primary-light text-foreground shadow-2xl"}
      style={docked ? { width } : floatingStyle}>
      <div onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag}
        className={`flex items-center gap-2 border-b border-[var(--surface-border)] px-3 pb-2 pt-2.5 ${wide ? "cursor-grab touch-none active:cursor-grabbing" : ""}`}>
        {wide ? <GripHorizontal className="size-4 text-secondary" aria-hidden="true" /> : <span className="mx-auto mb-1 h-1 w-10 rounded-full bg-[var(--surface-border-strong)]" aria-hidden="true" />}
        <div role="tablist" aria-label="Study panel" className="flex flex-1 gap-0.5 rounded-xl bg-[var(--surface-strong)] p-0.5">
          {tabs.map(({ id, label, Icon }) => <button key={id} type="button" role="tab" aria-selected={ui.tab === id} aria-controls="study-drawer-panel"
            onClick={() => setTimerUi({ tab: id })}
            className={`flex min-h-8 flex-1 items-center justify-center gap-1 rounded-lg text-xs font-semibold transition ${ui.tab === id ? "bg-primary-light shadow-sm" : "text-secondary hover:text-foreground"}`}>
            <Icon className="size-3.5" aria-hidden="true" />{label}
          </button>)}
        </div>
        {wide && <button type="button" onClick={() => setTimerUi({ docked: !docked, x: -1, y: -1 })} aria-label={docked ? "Float the panel" : "Dock to the side"} title={docked ? "Float the panel" : "Dock to the side (or drag to the edge)"}
          className="grid size-8 place-items-center rounded-full text-secondary hover:bg-[var(--surface-strong)] hover:text-foreground">
          {docked ? <PanelRightClose className="size-4" aria-hidden="true" /> : <PanelRightOpen className="size-4" aria-hidden="true" />}
        </button>}
        <button type="button" onClick={() => setTimerUi({ open: false })} aria-label="Close the study panel"
          className="grid size-8 place-items-center rounded-full text-secondary hover:bg-[var(--surface-strong)] hover:text-foreground"><X className="size-4" aria-hidden="true" /></button>
      </div>
      <div id="study-drawer-panel" role="tabpanel" className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
        {ui.tab === "timer" ? <TimerTab /> : ui.tab === "groups" ? <GroupsTab /> : ui.tab === "boards" ? <BoardsTab /> : <InsightsTab />}
      </div>
      {wide && !docked && <p className="border-t border-[var(--surface-border)] px-4 py-1.5 text-center text-[0.65rem] text-secondary">Drag to the right edge to study side by side</p>}
    </aside>
  </>;
}
