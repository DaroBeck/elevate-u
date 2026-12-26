/**
 * Handwriting over a notebook page: pressure-sensitive pen and highlighter strokes,
 * kept on this device (the "elevateu:notebook-" prefix is local-only, see accountSync).
 *
 * Coordinates are page units: the page is `handwritingPage.width` wide at every zoom,
 * so writing stays where it was put when the window or device changes.
 * Points are stored flat as [x, y, pressure, x, y, pressure, …], pressure 0–100.
 */

export const handwritingPage = { width: 820, minHeight: 1160, maxHeight: 12_000 } as const;
export const handwritingLimits = { strokes: 2500, pointsPerStroke: 1200, points: 60_000 } as const;

export const penColours = {
  ink: "var(--nb-ink)", blue: "#2563eb", red: "#dc2626", green: "#15803d", purple: "#7c3aed", orange: "#ea580c",
} as const;
export const highlighterColours = { yellow: "#facc15", green: "#4ade80", pink: "#f472b6", blue: "#60a5fa", orange: "#fb923c" } as const;
export type PenColour = keyof typeof penColours;
export type HighlighterColour = keyof typeof highlighterColours;

export type HandwritingStroke =
  | { id: string; tool: "pen"; colour: PenColour; size: number; pts: number[]; shape?:Exclude<HandwritingShape,"freehand"> }
  | { id: string; tool: "highlighter"; colour: HighlighterColour; size: number; pts: number[] };
export type Handwriting = { v: 1; height: number; strokes: HandwritingStroke[] };

export const emptyHandwriting = (): Handwriting => ({ v: 1, height: handwritingPage.minHeight, strokes: [] });

export function handwritingKey(scope: string, noteId: string) {
  return `elevateu:notebook-handwriting:v1:${encodeURIComponent(scope || "visitor")}:${encodeURIComponent(noteId)}`;
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** Reads stored handwriting, dropping anything malformed rather than failing the page. */
export function parseHandwriting(raw: string | null): Handwriting {
  if (!raw) return emptyHandwriting();
  try {
    const value = JSON.parse(raw);
    if (!value || value.v !== 1 || !Array.isArray(value.strokes)) return emptyHandwriting();
    const strokes: HandwritingStroke[] = [];
    const ids=new Set<string>();
    let total = 0;
    for (const s of value.strokes.slice(0, handwritingLimits.strokes)) {
      if (!s || typeof s.id !== "string" || !/^[A-Za-z0-9-]{1,40}$/.test(s.id) || !Array.isArray(s.pts)||ids.has(s.id)) continue;
      const okColour = s.tool === "pen" ? Object.hasOwn(penColours, s.colour) : s.tool === "highlighter" ? Object.hasOwn(highlighterColours, s.colour) : false;
      if (!okColour || !Number.isFinite(s.size)) continue;
      const pts: number[] = [];
      for (let i = 0; i + 2 < s.pts.length && pts.length < handwritingLimits.pointsPerStroke * 3; i += 3) {
        const [x, y, p] = [s.pts[i], s.pts[i + 1], s.pts[i + 2]];
        if (![x, y, p].every(Number.isFinite)) continue;
        pts.push(Math.round(clamp(x, 0, handwritingPage.width) * 10) / 10, Math.round(clamp(y, 0, handwritingPage.maxHeight) * 10) / 10, Math.round(clamp(p, 0, 100)));
      }
      if (!pts.length || total + pts.length / 3 > handwritingLimits.points) continue;
      total += pts.length / 3;ids.add(s.id);
      strokes.push({ id: s.id, tool: s.tool, colour: s.colour, size: clamp(s.size, 1, 48), pts, ...(s.tool==="pen"&&handwritingShapes.includes(s.shape)&&s.shape!=="freehand"?{shape:s.shape}:{}) } as HandwritingStroke);
    }
    const height = Number.isFinite(value.height) ? clamp(value.height, handwritingPage.minHeight, handwritingPage.maxHeight) : handwritingPage.minHeight;
    return { v: 1, height:Math.min(handwritingPage.maxHeight,Math.max(height,Math.ceil(inkBottom(strokes)))), strokes };
  } catch { return emptyHandwriting(); }
}

/** Backup manifests must never silently turn malformed handwriting into an empty page. */
export function portableHandwriting(value:unknown):Handwriting|undefined{
  if(!value||typeof value!=="object")return;
  const raw=value as Record<string,unknown>;
  if(raw.v!==1||!Array.isArray(raw.strokes)||raw.strokes.length>handwritingLimits.strokes||typeof raw.height!=="number"||!Number.isFinite(raw.height))return;
  const entries=raw.strokes;
  const data=parseHandwriting(JSON.stringify(value));
  if(data.strokes.length!==entries.length||data.strokes.some((stroke,i)=>stroke.pts.length!==(entries[i] as {pts?:unknown[]}).pts?.length))return;
  return data;
}
export type HandwritingShape="freehand"|"line"|"rectangle"|"ellipse"|"triangle";
export const handwritingShapes:readonly HandwritingShape[]=["freehand","line","rectangle","ellipse","triangle"];
/** Geometric guides become ordinary editable ink strokes; no proprietary shape format. */
export function handwritingShapePoints(shape:Exclude<HandwritingShape,"freehand">,start:readonly [number,number],end:readonly [number,number],constrain=false):number[]{
  const sx=clamp(start[0],0,handwritingPage.width),sy=clamp(start[1],0,handwritingPage.maxHeight);
  let ex=clamp(end[0],0,handwritingPage.width),ey=clamp(end[1],0,handwritingPage.maxHeight);
  if(constrain&&shape==="line"){
    const angle=Math.round(Math.atan2(ey-sy,ex-sx)/(Math.PI/4))*Math.PI/4;
    const d=Math.hypot(ex-sx,ey-sy); ex=sx+d*Math.cos(angle);ey=sy+d*Math.sin(angle);
  }else if(constrain){
    const d=Math.min(Math.abs(ex-sx),Math.abs(ey-sy));
    ex=sx+Math.sign(ex-sx)*d;ey=sy+Math.sign(ey-sy)*d;
  }
  ex=clamp(ex,0,handwritingPage.width);ey=clamp(ey,0,handwritingPage.maxHeight);
  if(Math.hypot(ex-sx,ey-sy)<1)return [sx,sy,78];
  const point=(x:number,y:number)=>[x,y,78];
  if(shape==="line")return [...point(sx,sy),...point(ex,ey)];
  const left=Math.min(sx,ex),right=Math.max(sx,ex),top=Math.min(sy,ey),bottom=Math.max(sy,ey);
  if(shape==="rectangle")return [...point(left,top),...point(right,top),...point(right,bottom),...point(left,bottom),...point(left,top)];
  if(shape==="triangle")return [...point((left+right)/2,top),...point(right,bottom),...point(left,bottom),...point((left+right)/2,top)];
  const cx=(left+right)/2,cy=(top+bottom)/2,rx=(right-left)/2,ry=(bottom-top)/2;
  return Array.from({length:49},(_,i)=>{const angle=i/48*2*Math.PI;return point(cx+rx*Math.cos(angle),cy+ry*Math.sin(angle));}).flat();
}
export function recolourHandwriting(strokes:readonly HandwritingStroke[],selected:ReadonlySet<string>,pen:PenColour,highlighter:HighlighterColour){
  return strokes.map(stroke=>selected.has(stroke.id)?stroke.tool==="pen"?{...stroke,colour:pen}:{...stroke,colour:highlighter}:stroke);
}
export function scaleHandwritingSelection(strokes:readonly HandwritingStroke[],selected:ReadonlySet<string>,scale:number):HandwritingStroke[]{
  const bounds=selectionBox(strokes,selected);
  if(!bounds||!Number.isFinite(scale)||scale<=0)return [...strokes];
  const cx=bounds.x+bounds.width/2,cy=bounds.y+bounds.height/2;
  return strokes.map(stroke=>{
    if(!selected.has(stroke.id))return stroke;
    const pts=stroke.pts.slice();for(let i=0;i<pts.length;i+=3){pts[i]=f(clamp(cx+(pts[i]-cx)*scale,0,handwritingPage.width));pts[i+1]=f(clamp(cy+(pts[i+1]-cy)*scale,0,handwritingPage.maxHeight));}
    return {...stroke,pts,size:clamp(stroke.size*scale,1,48)};
  });
}

export function pointCount(strokes: readonly HandwritingStroke[]) {
  return strokes.reduce((n, s) => n + s.pts.length / 3, 0);
}

/** Lowest written point, so the page can grow to fit. */
export function inkBottom(strokes: readonly HandwritingStroke[]) {
  let bottom = 0;
  for (const s of strokes) for (let i = 1; i < s.pts.length; i += 3) bottom = Math.max(bottom, s.pts[i] + s.size);
  return bottom;
}

const f = (n: number) => Math.round(n * 10) / 10;

/**
 * Outline of a pen stroke whose width follows pressure: one filled shape with
 * round ends, smoothed through the midpoints between samples.
 */
export function penOutline(pts: readonly number[], size: number): string {
  const n = pts.length / 3;
  if (!n) return "";
  const radius = (i: number) => Math.max(0.5, size / 2 * (0.28 + 0.72 * (pts[i * 3 + 2] / 100)));
  if (n === 1 || (n === 2 && Math.hypot(pts[3] - pts[0], pts[4] - pts[1]) < 0.5)) {
    const r = radius(0), x = pts[0], y = pts[1];
    return `M${f(x - r)},${f(y)}a${f(r)},${f(r)} 0 1,0 ${f(r * 2)},0a${f(r)},${f(r)} 0 1,0 ${f(-r * 2)},0Z`;
  }
  const left: [number, number][] = [], right: [number, number][] = [];
  // Ease pressure along the stroke so single noisy samples don't make lumps.
  const rs: number[] = [];
  for (let i = 0; i < n; i++) rs.push(i ? rs[i - 1] * 0.55 + radius(i) * 0.45 : radius(i));
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
    let dx = pts[b * 3] - pts[a * 3], dy = pts[b * 3 + 1] - pts[a * 3 + 1];
    const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
    const r = rs[i], x = pts[i * 3], y = pts[i * 3 + 1];
    left.push([x - dy * r, y + dx * r]); right.push([x + dy * r, y - dx * r]);
  }
  const smooth = (line: [number, number][]) => {
    let d = "";
    for (let i = 1; i < line.length - 1; i++) {
      const [x, y] = line[i], [nx, ny] = line[i + 1];
      d += `Q${f(x)},${f(y)} ${f((x + nx) / 2)},${f((y + ny) / 2)}`;
    }
    const last = line[line.length - 1];
    return d + `L${f(last[0])},${f(last[1])}`;
  };
  const back = [...right].reverse();
  const rEnd = rs[n - 1], rStart = rs[0];
  return `M${f(left[0][0])},${f(left[0][1])}${smooth(left)}A${f(rEnd)},${f(rEnd)} 0 0,0 ${f(back[0][0])},${f(back[0][1])}${smooth(back)}A${f(rStart)},${f(rStart)} 0 0,0 ${f(left[0][0])},${f(left[0][1])}Z`;
}

/** A plain centre line, for highlighters (even width, drawn translucent). */
export function centreLine(pts: readonly number[]): string {
  const n = pts.length / 3;
  if (!n) return "";
  if (n === 1) return `M${f(pts[0])},${f(pts[1])}l0.1,0`;
  let d = `M${f(pts[0])},${f(pts[1])}`;
  for (let i = 1; i < n - 1; i++) {
    const x = pts[i * 3], y = pts[i * 3 + 1], nx = pts[i * 3 + 3], ny = pts[i * 3 + 4];
    d += `Q${f(x)},${f(y)} ${f((x + nx) / 2)},${f((y + ny) / 2)}`;
  }
  return d + `L${f(pts[(n - 1) * 3])},${f(pts[(n - 1) * 3 + 1])}`;
}

function segmentDistance(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax, dy = by - ay, len = dx * dx + dy * dy;
  const t = len ? clamp(((px - ax) * dx + (py - ay) * dy) / len, 0, 1) : 0;
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

/** Whether the eraser at (x, y) with `radius` touches a stroke. */
export function strokeHit(stroke: HandwritingStroke, x: number, y: number, radius: number) {
  const reach = radius + stroke.size / 2, p = stroke.pts;
  if (p.length === 3) return Math.hypot(p[0] - x, p[1] - y) <= reach;
  for (let i = 3; i < p.length; i += 3) if (segmentDistance(x, y, p[i - 3], p[i - 2], p[i], p[i + 1]) <= reach) return true;
  return false;
}

export function eraseAt<T extends readonly HandwritingStroke[]>(strokes: T, x: number, y: number, radius: number): T | HandwritingStroke[] {
  const kept = strokes.filter(s => !strokeHit(s, x, y, radius));
  return kept.length === strokes.length ? strokes : kept;
}

function inside(x: number, y: number, poly: readonly number[]) {
  let hit = false;
  for (let i = 0, j = poly.length - 2; i < poly.length; j = i, i += 2) {
    const [xi, yi, xj, yj] = [poly[i], poly[i + 1], poly[j], poly[j + 1]];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

/** Strokes with most of their points inside a lasso drawn as flat [x, y, …]. */
export function lassoSelect(strokes: readonly HandwritingStroke[], lasso: readonly number[]) {
  if (lasso.length < 6) return [];
  return strokes.filter(s => {
    let inPts = 0;
    const total = s.pts.length / 3;
    for (let i = 0; i < s.pts.length; i += 3) if (inside(s.pts[i], s.pts[i + 1], lasso)) inPts++;
    return inPts / total >= 0.6;
  }).map(s => s.id);
}

export function moveStrokes(strokes: readonly HandwritingStroke[], ids: ReadonlySet<string>, dx: number, dy: number): HandwritingStroke[] {
  return strokes.map(s => {
    if (!ids.has(s.id)) return s;
    const pts = s.pts.slice();
    for (let i = 0; i < pts.length; i += 3) {
      pts[i] = f(clamp(pts[i] + dx, 0, handwritingPage.width));
      pts[i + 1] = f(clamp(pts[i + 1] + dy, 0, handwritingPage.maxHeight));
    }
    return { ...s, pts };
  });
}

export function selectionBox(strokes: readonly HandwritingStroke[], ids: ReadonlySet<string>) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const s of strokes) {
    if (!ids.has(s.id)) continue;
    for (let i = 0; i < s.pts.length; i += 3) {
      x0 = Math.min(x0, s.pts[i] - s.size); y0 = Math.min(y0, s.pts[i + 1] - s.size);
      x1 = Math.max(x1, s.pts[i] + s.size); y1 = Math.max(y1, s.pts[i + 1] + s.size);
    }
  }
  return Number.isFinite(x0) ? { x: x0, y: y0, width: x1 - x0, height: y1 - y0 } : undefined;
}

/**
 * Drops samples that add nothing (closer than `minGap` to the last kept one) so a
 * page of writing stays small. The last sample is always kept.
 */
export function thinPoints(pts: readonly number[], minGap = 0.8): number[] {
  if (pts.length <= 6) return pts.slice();
  const out = [pts[0], pts[1], pts[2]];
  for (let i = 3; i < pts.length - 3; i += 3) {
    if (Math.hypot(pts[i] - out[out.length - 3], pts[i + 1] - out[out.length - 2]) >= minGap) out.push(pts[i], pts[i + 1], pts[i + 2]);
  }
  out.push(pts[pts.length - 3], pts[pts.length - 2], pts[pts.length - 1]);
  return out;
}

/**
 * Pressure for a pointer sample. Pens report real pressure; mice and fingers report
 * 0.5 (or 0), so for them width follows speed instead, like a fountain pen.
 */
export function samplePressure(pointerType: string, pressure: number, speed: number) {
  if (pointerType === "pen" && pressure > 0) return Math.round(clamp(Math.pow(pressure, 0.8) * 100, 8, 100));
  return Math.round(clamp(78 - speed * 9, 38, 78));
}
