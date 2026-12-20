export const inkPalette = {
  graphite: "#263048", midnight: "#141927", blue: "#3153bf", violet: "#773da6",
  crimson: "#ab3457", green: "#147653", gold: "#e6a723", coral: "#ff744f",
  pink: "#eb69bb", turquoise: "#1eaaa4", white: "#ffffff",
} as const;
export type NotebookInkColor = keyof typeof inkPalette;
export type NotebookInkPoint = [x: number, y: number];
export type NotebookInkStroke = {tool: "pen" | "highlighter"; color: NotebookInkColor; width: number; points: NotebookInkPoint[]};

export const inkBounds = { strokes: 128, pointsPerStroke: 256, points: 8000, unit: 1000, height: 625 } as const;

export function notebookInkColor(value: unknown): value is NotebookInkColor {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(inkPalette, value);
}

export function sanitizeNotebookInk(input: unknown): NotebookInkStroke[] {
  if (!Array.isArray(input)) return [];
  const output: NotebookInkStroke[] = [];
  let remaining: number = inkBounds.points;
  for (const member of input.slice(0, inkBounds.strokes)) {
    if (remaining <= 0) break;
    if (!member || typeof member !== "object") continue;
    const { tool, color, width, points } = member;
    if ((tool !== "pen" && tool !== "highlighter") || !notebookInkColor(color) ||
        !Number.isInteger(width) || width < 2 || width > 32 || !Array.isArray(points)) continue;
    const safePoints: NotebookInkPoint[] = [];
    for (const p of points.slice(0, Math.min(inkBounds.pointsPerStroke, remaining))) {
      if (Array.isArray(p) && p.length === 2 && p.every(n => Number.isInteger(n) && n >= 0 && n <= inkBounds.unit)) {
        safePoints.push([p[0], p[1]]);
      }
    }
    if (!safePoints.length) continue;
    remaining -= safePoints.length;
    output.push({tool, color, width, points:safePoints});
  }
  return output;
}

export function inkPointAt(x: number, y: number, bounds: Pick<DOMRect, "left"|"top"|"width"|"height">): NotebookInkPoint {
  const normalize = (v: number, d: number) => d > 0 ? Math.round(Math.max(0,Math.min(1,v/d))*inkBounds.unit) : 0;
  return [normalize(x-bounds.left,bounds.width), normalize(y-bounds.top,bounds.height)];
}
const xy = ([x, y]: NotebookInkPoint): NotebookInkPoint => [x, y * inkBounds.height / inkBounds.unit];
export function inkStrokePath(points: NotebookInkPoint[]) {
  return points.map((point,i) => {
    const [x,y] = xy(point);
    return (i ? "L" : "M") + x + " " + y;
  }).join("");
}

function segmentDistance(x:number,y:number, ax:number, ay:number, bx:number, by:number) {
  const dx=bx-ax, dy=by-ay, len=dx*dx+dy*dy;
  const ratio=Math.max(0,Math.min(1,len ? ((x-ax)*dx+(y-ay)*dy)/len : 0));
  return (x-ax-ratio*dx)**2+(y-ay-ratio*dy)**2;
}

export function eraseInkAt(strokes: NotebookInkStroke[], point: NotebookInkPoint, radius: number): NotebookInkStroke[] {
  const [x,y] = xy(point);
  for (let s=strokes.length-1;s>=0;s--) {
    const stroke = strokes[s];
    const range = (radius + stroke.width/2)**2;
    if (stroke.points.some((p, index) => {
      const [ax, ay] = xy(stroke.points[index-1] ?? p);
      const [bx, by] = xy(p);
      return segmentDistance(x,y,ax,ay,bx,by) <= range;
    })) return [...strokes.slice(0,s), ...strokes.slice(s+1)];
  }
  return strokes;
}
