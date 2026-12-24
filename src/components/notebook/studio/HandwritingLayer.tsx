"use client";

import { Copy, Maximize2, Minimize2, Palette, Trash2 } from "lucide-react";
import { memo, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from "react";
import {
  centreLine, eraseAt, handwritingLimits, handwritingPage, highlighterColours, inkBottom, lassoSelect, moveStrokes,
  penColours, penOutline, pointCount, samplePressure, selectionBox, thinPoints, handwritingShapePoints, recolourHandwriting, scaleHandwritingSelection,
  type Handwriting, type HandwritingStroke, type HighlighterColour, type PenColour, type HandwritingShape,
} from "@/lib/notebookHandwriting";

export type WriteTool = "type" | "pen" | "highlighter" | "eraser" | "lasso";
export type PenSettings = { penColour: PenColour; penSize: number; hlColour: HighlighterColour; hlSize: number; eraserSize: number };

type Gesture =
  | { kind: "draw"; id: number; stroke: HandwritingStroke; lastT: number; origin?:readonly [number,number] }
  | { kind: "erase"; id: number; strokes: HandwritingStroke[]; before: HandwritingStroke[] }
  | { kind: "lasso"; id: number; pts: number[] }
  | { kind: "move"; id: number; x: number; y: number; dx: number; dy: number }
  | { kind: "pan"; id: number; y: number; x: number; top: number; left: number };

const newId = () => (globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)).slice(0, 36);

const StrokePath = memo(function StrokePath({ stroke, faded }: { stroke: HandwritingStroke; faded?: boolean }) {
  if (stroke.tool === "highlighter") {
    return <path d={centreLine(stroke.pts)} fill="none" stroke={highlighterColours[stroke.colour]} strokeWidth={stroke.size}
      strokeLinecap="round" strokeLinejoin="round" opacity={faded ? 0.2 : 0.38} className="nb-highlight" />;
  }
  if(stroke.shape&&stroke.pts.length>=6){const pairs:Array<string>=[];for(let i=0;i<stroke.pts.length;i+=3)pairs.push(stroke.pts[i]+","+stroke.pts[i+1]);return <polyline points={pairs.join(" ")} fill="none" stroke={penColours[stroke.colour]} strokeWidth={stroke.size} strokeLinejoin="round" strokeLinecap="round" opacity={faded?0.45:1}/>;}
  return <path d={penOutline(stroke.pts, stroke.size)} fill={penColours[stroke.colour]} opacity={faded ? 0.45 : 1} />;
});

export function HandwritingLayer({ data, onChange, tool, settings, penOnly, onPenSeen, scroller, history, shape="freehand", constrain=false }: {
  data: Handwriting;
  onChange: (next: Handwriting) => void;
  tool: WriteTool;
  settings: PenSettings;
  penOnly: boolean;
  onPenSeen: () => void;
  scroller: RefObject<HTMLElement | null>;
  history: { push: (before: HandwritingStroke[]) => void };
  shape?:HandwritingShape; constrain?:boolean;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const gesture = useRef<Gesture | undefined>(undefined);
  const [draft, setDraft] = useState<Gesture>();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [cursor, setCursor] = useState<{ x: number; y: number }>();
  const [full, setFull] = useState(false);
  const writing = tool !== "type";

  // A new tool or page clears the lasso selection.
  const blank = data.strokes.length === 0;
  useEffect(() => { const frame = requestAnimationFrame(() => setSelected(new Set())); return () => cancelAnimationFrame(frame); }, [tool, blank]);

  const toPage = (clientX: number, clientY: number) => {
    const box = svg.current!.getBoundingClientRect();
    const scale = handwritingPage.width / box.width;
    return [(clientX - box.left) * scale, (clientY - box.top) * scale] as const;
  };

  const commit = (strokes: HandwritingStroke[], before = data.strokes) => {
    history.push(before);
    const bottom = inkBottom(strokes);
    const height = Math.min(handwritingPage.maxHeight, Math.max(data.height, bottom > data.height - 240 ? Math.ceil((bottom + 480) / 100) * 100 : data.height));
    onChange({ ...data, height, strokes });
  };

  const capture = (e: ReactPointerEvent<SVGSVGElement>) => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* some browsers drop capture for lost pointers */ } };

  function down(e: ReactPointerEvent<SVGSVGElement>) {
    if (!writing || gesture.current || (e.pointerType === "mouse" && e.button !== 0)) return;
    if (e.pointerType === "pen") onPenSeen();
    // Palm rejection: with "Pen only", fingers scroll the page instead of writing.
    if (penOnly && e.pointerType === "touch") {
      const el = scroller.current;
      if (!el) return;
      gesture.current = { kind: "pan", id: e.pointerId, y: e.clientY, x: e.clientX, top: el.scrollTop, left: el.scrollLeft };
      capture(e);
      return;
    }
    e.preventDefault();
    capture(e);
    const [x, y] = toPage(e.clientX, e.clientY);
    if (tool === "lasso") {
      const box = selectionBox(data.strokes, selected);
      if (box && x >= box.x && x <= box.x + box.width && y >= box.y && y <= box.y + box.height) {
        gesture.current = { kind: "move", id: e.pointerId, x, y, dx: 0, dy: 0 };
      } else {
        setSelected(new Set());
        gesture.current = { kind: "lasso", id: e.pointerId, pts: [x, y] };
      }
    } else if (tool === "eraser") {
      const r = settings.eraserSize / 2;
      gesture.current = { kind: "erase", id: e.pointerId, strokes: eraseAt(data.strokes, x, y, r), before: data.strokes };
    } else {
      if (pointCount(data.strokes) >= handwritingLimits.points || data.strokes.length >= handwritingLimits.strokes) { setFull(true); return; }
      const form=tool==="pen"&&shape!=="freehand"?shape:undefined;
      const p = samplePressure(e.pointerType, e.pressure, 0);
      const stroke: HandwritingStroke = tool === "pen"
        ? { id: newId(), tool: "pen", colour: settings.penColour, size: settings.penSize, pts: [x, y, p], ...(form?{shape:form}:{}) }
        : { id: newId(), tool: "highlighter", colour: settings.hlColour, size: settings.hlSize, pts: [x, y, p] };
      gesture.current = { kind: "draw", id: e.pointerId, stroke, lastT: e.timeStamp, ...(form?{origin:[x,y] as const}:{}) };
    }
    setDraft(gesture.current);
  }

  function move(e: ReactPointerEvent<SVGSVGElement>) {
    if (writing && tool === "eraser" && e.pointerType !== "touch") { const [x, y] = toPage(e.clientX, e.clientY); setCursor({ x, y }); }
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    if (g.kind === "pan") {
      const el = scroller.current;
      el?.scrollTo({ top: g.top - (e.clientY - g.y), left: g.left - (e.clientX - g.x) });
      return;
    }
    const samples = e.nativeEvent.getCoalescedEvents?.() ?? [];
    const events = samples.length ? samples : [e.nativeEvent];
    let next: Gesture = g;
    if(g.kind==="draw"&&g.stroke.tool==="pen"&&g.stroke.shape&&g.origin){
      const pts=handwritingShapePoints(g.stroke.shape,g.origin,toPage(e.clientX,e.clientY),constrain||e.shiftKey);
      next={...g,stroke:{...g.stroke,pts}};
    } else if (g.kind === "draw") {
      const pts = g.stroke.pts.slice();
      let lastT = g.lastT;
      for (const ev of events) {
        const [x, y] = toPage(ev.clientX, ev.clientY);
        const dist = Math.hypot(x - pts[pts.length - 3], y - pts[pts.length - 2]);
        if (dist < 0.6 || pts.length / 3 >= handwritingLimits.pointsPerStroke) continue;
        const speed = dist / Math.max(1, ev.timeStamp - lastT);
        lastT = ev.timeStamp;
        pts.push(x, y, g.stroke.tool === "highlighter" ? 50 : samplePressure(e.pointerType, ev.pressure, speed));
      }
      next = { ...g, lastT, stroke: { ...g.stroke, pts } as HandwritingStroke };
    } else if (g.kind === "erase") {
      let strokes = g.strokes;
      for (const ev of events) { const [x, y] = toPage(ev.clientX, ev.clientY); strokes = eraseAt(strokes, x, y, settings.eraserSize / 2); }
      next = { ...g, strokes };
    } else if (g.kind === "lasso") {
      const pts = g.pts.slice();
      for (const ev of events) pts.push(...toPage(ev.clientX, ev.clientY));
      next = { ...g, pts };
    } else if (g.kind === "move") {
      const [x, y] = toPage(e.clientX, e.clientY);
      next = { ...g, dx: x - g.x, dy: y - g.y };
    }
    gesture.current = next;
    setDraft(next);
  }

  function up(e: ReactPointerEvent<SVGSVGElement>, cancelled = false) {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    gesture.current = undefined;
    setDraft(undefined);
    try { if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId); } catch { /* already released */ }
    if (cancelled && g.kind !== "erase") return;
    if(g.kind==="draw"){
      const stroke=g.stroke;
      const pts=stroke.tool==="pen"&&stroke.shape?stroke.pts:thinPoints(stroke.pts);
      if(pointCount(data.strokes)+pts.length/3<=handwritingLimits.points&&data.strokes.length<handwritingLimits.strokes)commit([...data.strokes,{...stroke,pts}]);
      else setFull(true);
    }
    else if (g.kind === "erase" && g.strokes !== g.before) commit(g.strokes, g.before);
    else if (g.kind === "lasso") setSelected(new Set(lassoSelect(data.strokes, g.pts)));
    else if (g.kind === "move" && (g.dx || g.dy)) commit(moveStrokes(data.strokes, selected, g.dx, g.dy));
  }

  const moving = draft?.kind === "move" ? draft : undefined;
  const shown = draft?.kind === "erase" ? draft.strokes : moving ? moveStrokes(data.strokes, selected, moving.dx, moving.dy) : data.strokes;
  const box = tool === "lasso" && selected.size ? selectionBox(shown, selected) : undefined;
  const height = data.height;

  return <>
    <svg ref={svg} viewBox={`0 0 ${handwritingPage.width} ${height}`} preserveAspectRatio="xMinYMin meet"
      className="absolute inset-x-0 top-0 z-10 w-full"
      style={{ height: "auto", aspectRatio: `${handwritingPage.width} / ${height}`, pointerEvents: writing ? "auto" : "none", touchAction: writing ? "none" : "auto",
        cursor: tool === "pen" || tool === "highlighter" ? "crosshair" : tool === "eraser" ? "none" : tool === "lasso" ? "default" : undefined }}
      aria-hidden={!writing} role={writing ? "application" : undefined} aria-label={writing ? "Handwriting area" : undefined}
      onPointerDown={down} onPointerMove={move} onPointerUp={e => up(e)} onPointerCancel={e => up(e, true)} onLostPointerCapture={e => up(e, true)}
      onPointerLeave={() => setCursor(undefined)} onContextMenu={e => { if (writing) e.preventDefault(); }}>
      {shown.map(s => <StrokePath key={s.id} stroke={s} faded={Boolean(box) && !selected.has(s.id)} />)}
      {draft?.kind === "draw" && <StrokePath stroke={draft.stroke} />}
      {draft?.kind === "lasso" && <polygon points={draft.pts.join(" ")} fill="rgba(79,125,243,.08)" stroke="#4f7df3" strokeWidth="1.5" strokeDasharray="6 5" />}
      {box && <rect x={box.x - 6} y={box.y - 6} width={box.width + 12} height={box.height + 12} rx="8" fill="rgba(79,125,243,.06)" stroke="#4f7df3" strokeWidth="1.5" strokeDasharray="6 5" style={{ cursor: "move" }} />}
      {cursor && tool === "eraser" && <circle cx={cursor.x} cy={cursor.y} r={settings.eraserSize / 2} fill="rgba(255,255,255,.15)" stroke="#888" strokeWidth="1" />}
    </svg>
    {box && !draft && <div className="absolute z-20 flex max-w-[95%] flex-wrap gap-1 rounded-xl border border-[var(--surface-border)] bg-primary-light p-1 shadow-lg"
      style={{ left: `${Math.max(0,Math.min(35,(box.x / handwritingPage.width) * 100))}%`, top: `calc(${(box.y + box.height + 14) / handwritingPage.width * 100}cqw)` }}>
      <button type="button" className="flex min-h-8 items-center gap-1 rounded-full px-2.5 text-xs font-semibold hover:bg-[var(--surface-strong)]"
        onClick={() => { const copies = data.strokes.filter(s => selected.has(s.id)).map(s => ({ ...s, id: newId() })); if(data.strokes.length+copies.length>handwritingLimits.strokes||pointCount(data.strokes)+pointCount(copies)>handwritingLimits.points){setFull(true);return;}commit([...data.strokes, ...moveStrokes(copies, new Set(copies.map(c => c.id)), 24, 24)]); setSelected(new Set(copies.map(c => c.id))); }}>
        <Copy className="size-3.5" aria-hidden="true" />Duplicate</button>
      <button type="button" className="grid size-9 place-items-center rounded-full hover:bg-[var(--surface-strong)]" aria-label="Shrink handwriting selection" title="Shrink selection" onClick={()=>commit(scaleHandwritingSelection(data.strokes,selected,.8))}><Minimize2 size={15}/></button>
      <button type="button" className="grid size-9 place-items-center rounded-full hover:bg-[var(--surface-strong)]" aria-label="Enlarge handwriting selection" title="Enlarge selection" onClick={()=>commit(scaleHandwritingSelection(data.strokes,selected,1.25))}><Maximize2 size={15}/></button>
      <button type="button" className="grid size-9 place-items-center rounded-full hover:bg-[var(--surface-strong)]" aria-label="Apply current ink colours to selection" title="Apply current ink colours" onClick={()=>commit(recolourHandwriting(data.strokes,selected,settings.penColour,settings.hlColour))}><Palette size={15}/></button>
      <button type="button" className="flex min-h-8 items-center gap-1 rounded-full px-2.5 text-xs font-semibold text-red-500 hover:bg-[var(--surface-strong)]"
        onClick={() => { commit(data.strokes.filter(s => !selected.has(s.id))); setSelected(new Set()); }}>
        <Trash2 className="size-3.5" aria-hidden="true" />Delete</button>
    </div>}
    {full && <p role="status" className="absolute inset-x-4 top-4 z-20 rounded-xl bg-amber-100 p-3 text-sm text-amber-950">This page is full of writing. Start a new page to keep going.</p>}
  </>;
}
