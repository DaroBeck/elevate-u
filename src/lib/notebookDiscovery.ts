import { notebookContentText, notebookLinkedIds, searchNotebookNotes, type NotebookNote, type NotebookState } from "./notebook";

export type NotebookGraphEdge = { a: string; b: string; aToB: boolean; bToA: boolean };
export type NotebookGraphIndex = {
  notes: Map<string, NotebookNote>;
  edges: NotebookGraphEdge[];
  peers: Map<string, Set<string>>;
};

export function buildNotebookGraph(state: NotebookState): NotebookGraphIndex {
  const notes = new Map(state.notes.filter(note => note.archivedAt === null).map(note => [note.id, note]));
  const peers = new Map(Array.from(notes.keys()).map(id => [id, new Set<string>()]));
  const edges = new Map<string, NotebookGraphEdge>();
  for (const [id, note] of notes) {
    for (const target of notebookLinkedIds(note)) {
      if (!notes.has(target) || target === id) continue;
      const [a, b] = id < target ? [id, target] : [target, id];
      const key = a + ":" + b;
      const edge = edges.get(key) ?? { a, b, aToB: false, bToA: false };
      if (id === a) edge.aToB = true;
      else edge.bToA = true;
      edges.set(key, edge);
      peers.get(id)!.add(target);
      peers.get(target)!.add(id);
    }
  }
  return { notes, edges: [...edges.values()], peers };
}

export function notebookNeighborhood(graph: NotebookGraphIndex, start: string, hops: number): Set<string> {
  const seen = new Set<string>();
  if (!graph.notes.has(start)) return seen;
  seen.add(start);
  let layer = [start];
  for (let step = 0; step < hops && layer.length > 0; step++) {
    const next: string[] = [];
    for (const id of layer) {
      for (const other of graph.peers.get(id) ?? []) {
        if (seen.has(other)) continue;
        seen.add(other);
        next.push(other);
      }
    }
    layer = next;
  }
  return seen;
}

/** Undirected shortest route for browsing; actual edge directions remain recorded. */
export function notebookGraphPath(graph: NotebookGraphIndex, start: string, end: string): string[] {
  if (!graph.notes.has(start) || !graph.notes.has(end)) return [];
  const visited = new Map<string, string | null>([[start, null]]);
  const queue = [start];
  for (let i = 0; i < queue.length; i++) {
    const id = queue[i];
    if (id === end) {
      const route: string[] = [];
      for (let step: string | null = id; step; step = visited.get(step) ?? null) route.push(step);
      return route.reverse();
    }
    for (const other of graph.peers.get(id) ?? []) {
      if (visited.has(other)) continue;
      visited.set(other, id);
      queue.push(other);
    }
  }
  return [];
}

export function notebookQuickResults(state: NotebookState, query: string, recentIds: readonly string[] = [], limit = 18) {
  const bounded = Math.max(0, limit);
  const notes = searchNotebookNotes(state, query);
  if (query.trim()) return notes.slice(0, bounded).map(note => ({ note, category: "Match" as const }));
  const byId = new Map(notes.map(note => [note.id, note]));
  const used = new Set<string>();
  const result: { note: NotebookNote; category: "Recent" | "Starred" | "Page" }[] = [];
  const add = (note: NotebookNote | undefined, category: "Recent" | "Starred" | "Page") => {
    if (!note || used.has(note.id) || result.length >= bounded) return;
    used.add(note.id);
    result.push({ note, category });
  };
  for (const id of recentIds.slice(0, Math.ceil(bounded / 2))) add(byId.get(id), "Recent");
  for (const note of notes) if (note.favorite) add(note, "Starred");
  for (const note of notes) add(note, "Page");
  return result;
}

const normalize = (text: string) => text.normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export function notebookMentionCandidates(graph: NotebookGraphIndex, targetId: string, limit = 12): NotebookNote[] {
  const target = graph.notes.get(targetId);
  if (!target || limit <= 0) return [];
  const title = normalize(target.title);
  if (title.length < 5 || !/\p{L}/u.test(title) || /^(untitled|new page|blank page)\b/.test(title)) return [];
  // Never infer a destination for a title shared by multiple pages.
  if ([...graph.notes.values()].filter(note => normalize(note.title) === title).length !== 1) return [];
  const pattern = new RegExp("(?<![\\p{L}\\p{N}_])" + escapeRegExp(title) + "(?![\\p{L}\\p{N}_])", "u");
  const candidates: NotebookNote[] = [];
  for (const note of [...graph.notes.values()].sort((a, b) => b.updatedAt - a.updatedAt)) {
    if (note.id === target.id || graph.peers.get(target.id)?.has(note.id)) continue;
    if (pattern.test(normalize(notebookContentText(note.content)))) candidates.push(note);
    if (candidates.length === limit) break;
  }
  return candidates;
}

export type NotebookMapPoint = { id: string; x: number; y: number };
export const NOTEBOOK_MAP_SIZE = { width: 760, height: 440 };
export function notebookMapPoints(ids: readonly string[], center?: string): NotebookMapPoint[] {
  if (!ids.length) return [];
  const hub = center && ids.includes(center) ? center : ids[0];
  const result: NotebookMapPoint[] = [{ id: hub, x: 380, y: 212 }];
  const rest = ids.filter(id => id !== hub);
  const firstRing = rest.length <= 12 ? rest.length : Math.min(8, rest.length);
  const slots = [rest.slice(0, firstRing), rest.slice(firstRing, firstRing + 14), rest.slice(firstRing + 14)];
  const rings = rest.length <= 12 ? [[260, 145]] : rest.length <= 22 ? [[158, 86], [305, 160]] : [[130, 71], [224, 123], [318, 177]];
  slots.forEach((ring, i) => {
    if (!ring.length) return;
    const [rx, ry] = rings[i];
    ring.forEach((id, j) => {
      const angle = -Math.PI / 2 + (i % 2 ? Math.PI / ring.length : 0) + (2 * Math.PI * j) / ring.length;
      result.push({ id, x: 380 + Math.cos(angle) * rx, y: 212 + Math.sin(angle) * ry });
    });
  });
  return result;
}
