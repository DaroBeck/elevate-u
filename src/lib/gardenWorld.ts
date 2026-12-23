import { dayKey, type HubActivity } from "./hubActivity";
import type { StudySubject } from "./studyWorkspace";
import { forestTrees, speciesFor, treeSize, type ForestTree } from "./forest";

export const plotSize = 25;
export const gardenWorldItems = [
  { id: "decor-path", name: "Stone path", starter: 6, description: "A little stepping stone." },
  { id: "decor-bench", name: "Garden bench", starter: 1, description: "Somewhere to sit and rest." },
  { id: "decor-pond", name: "Lily pond", starter: 1, description: "A quiet spot by the water." },
  { id: "seed-lavender", name: "Lavender", starter: 2, description: "A fragrant purple flower bed." },
  { id: "seed-sunflower", name: "Sunflower", starter: 0, description: "A bright golden bloom." },
  { id: "decor-lantern", name: "Lantern", starter: 0, description: "A soft light for late evenings." },
  { id: "seed-alpine", name: "Alpine gentian", starter: 0, description: "A mountain flower in deep blue." },
  { id: "seed-orchid", name: "Glasshouse orchid", starter: 0, description: "A rare tropical flower." },
  { id: "seed-sakura", name: "Courtyard cherry", starter: 0, description: "A delicate flowering cherry tree." },
  { id: "seed-apple", name: "Orchard apple", starter: 0, description: "An apple tree for your long-term garden." },
] as const;
export type GardenItem = typeof gardenWorldItems[number]["id"];
export type GardenInventory = Partial<Record<GardenItem, number>>;
export const gardenBiomes = ["home", "alpine", "glasshouse", "courtyard", "orchard"] as const;
export type GardenBiome = typeof gardenBiomes[number];
export type GardenEvidence = { days: string[]; focusDays: string[]; paperDays: string[]; questionDays: string[]; subjects: Record<string, { name: string; days: string[] }> };
export type GardenWorld = { evidence: GardenEvidence; forest: ForestTree[]; biome: GardenBiome; layouts: Partial<Record<GardenBiome, Record<string, GardenItem>>> };
export const emptyGardenEvidence: GardenEvidence = { days: [], focusDays: [], paperDays: [], questionDays: [], subjects: {} };
export const initialWorld: GardenWorld = { evidence: emptyGardenEvidence, forest: [], biome: "home", layouts: { home: { "6": "seed-lavender", "11": "decor-path", "12": "decor-path", "13": "decor-path", "16": "decor-pond", "17": "decor-bench" } } };
const dayPattern = /^\d{4}-\d{2}-\d{2}$/;
const isItem = (x: unknown): x is GardenItem => gardenWorldItems.some(item => item.id === x);
const isBiome = (x: unknown): x is GardenBiome => gardenBiomes.some(b => b === x);
const clean = (value: unknown) => typeof value === "string" ? value.trim().slice(0, 210) : "";
const dates = (value: unknown): string[] => Array.isArray(value) ? [...new Set(value.filter((v): v is string => typeof v === "string" && dayPattern.test(v)))].sort() : [];
const mergeDates = (a: readonly string[], b: readonly string[]) => [...new Set([...a, ...b])].sort();
function safeSubjectKey(value: string) { return /^(?:\/[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+|subject:.{1,100})$/.test(value); }

export function parseGardenWorld(raw: string | null): GardenWorld {
  if (!raw) return initialWorld;
  try {
    const row = JSON.parse(raw);
    if (!row || typeof row !== "object") return initialWorld;
    const e = row.evidence ?? {};
    const subjects: GardenEvidence["subjects"] = Object.create(null);
    if (e.subjects && typeof e.subjects === "object") for (const [key, value] of Object.entries(e.subjects)) {
      if (!safeSubjectKey(key) || !value || typeof value !== "object") continue;
      const item = value as { name?: unknown; days?: unknown };
      if (clean(item.name)) subjects[key] = { name: clean(item.name), days: dates(item.days) };
    }
    const layouts: GardenWorld["layouts"] = {};
    for (const biome of gardenBiomes) {
      const tiles = row.layouts?.[biome];
      if (!tiles || typeof tiles !== "object") continue;
      layouts[biome] = {};
      for (const [key, item] of Object.entries(tiles)) if (/^(?:[0-9]|1[0-9]|2[0-4])$/.test(key) && isItem(item)) layouts[biome]![key] = item;
    }
    if (!layouts.home) layouts.home = initialWorld.layouts.home;
    const evidence = { days: dates(e.days), focusDays: dates(e.focusDays), paperDays: dates(e.paperDays), questionDays: dates(e.questionDays), subjects };
    const trees: ForestTree[] = Array.isArray(row.forest) ? row.forest.flatMap((item: Partial<ForestTree>): ForestTree[] => {
      if (!item || typeof item.id !== "string" || item.id.length > 300 || typeof item.at !== "number" || !Number.isFinite(item.at) || item.at <=0 || typeof item.minutes !== "number" || !Number.isFinite(item.minutes) || item.minutes < 10 || item.minutes > 1800 || typeof item.subject !== "string" || item.subject.length > 210) return [];
      return [{id:item.id,at:item.at,minutes:item.minutes,size:treeSize(item.minutes),subject:item.subject,species:speciesFor(item.subject)}];
    }) : [];
    const forest = [...new Map(trees.map(tree=>[tree.id, tree])).values()].sort((a,b)=>a.at-b.at);
    return { evidence, forest, layouts, biome: isBiome(row.biome) && canVisit(row.biome, evidence) ? row.biome : "home" };
  } catch { return initialWorld; }
}

/** Evidence is monotonic: take unique completed local days, never count future rows or time spent twice. */
export function gardenEvidence(old: GardenEvidence, rows: readonly HubActivity[], now: number, courses: readonly StudySubject[] = []): GardenEvidence {
  const daySets = [new Set(old.days), new Set(old.focusDays), new Set(old.paperDays), new Set(old.questionDays)];
  const subjects = new Map(Object.entries(old.subjects).map(([key, v]) => [key, { name: v.name, days: new Set(v.days) }]));
  const add = (key: string, name: string, day?: string) => {
    const subject = subjects.get(key) ?? { name, days: new Set<string>() };
    subject.name = name;
    if (day) subject.days.add(day);
    subjects.set(key, subject);
  };
  const courseName = (course: StudySubject) => `${course.name} · ${course.board} · ${course.level}`;
  for (const course of courses) if (safeSubjectKey(course.path)) add(course.path, courseName(course));
  const focusTotals = new Map<string, number>(), questionTotals = new Map<string, number>(), seen = new Set<string>();
  for (const row of rows) {
    if (!Number.isFinite(row.endedAt) || row.endedAt <= 0 || row.endedAt > now) continue;
    if (!(row.seconds > 0 || (row.questions ?? 0) > 0 || row.kind === "paper")) continue;
    const key = dayKey(row.endedAt);
    daySets[0].add(key);
    if (!seen.has(row.id)) {
      seen.add(row.id);
      if (row.kind === "focus" && row.seconds > 0) focusTotals.set(key, (focusTotals.get(key) ?? 0) + row.seconds);
      if (row.kind === "paper") daySets[2].add(key);
      if (row.kind === "questions" && (row.questions ?? 0) > 0) questionTotals.set(key, (questionTotals.get(key) ?? 0) + (row.questions ?? 0));
    }
    const details = row.details ?? row.paperDetails;
    if (!details?.subject) continue;
    const exactName = courses.filter(course => course.name.toLowerCase() === details.subject.toLowerCase());
    const matched = details.subjectKey ? courses.find(course => course.path === details.subjectKey) : exactName.length === 1 ? exactName[0] : undefined;
    const subjectKey = details.subjectKey && safeSubjectKey(details.subjectKey) ? details.subjectKey : matched ? matched.path : `subject:${clean(details.subject).toLowerCase()}`;
    add(subjectKey, matched ? courseName(matched) : subjects.get(subjectKey)?.name ?? clean(details.subject), key);
  }
  for (const [day, seconds] of focusTotals) if (seconds >= 600) daySets[1].add(day);
  for (const [day, count] of questionTotals) if (count >= 3) daySets[3].add(day);
  return { days: [...daySets[0]].sort(), focusDays: [...daySets[1]].sort(), paperDays: [...daySets[2]].sort(), questionDays: [...daySets[3]].sort(), subjects: Object.fromEntries([...subjects.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([key, v]) => [key, { name: v.name, days: [...v.days].sort() }])) };
}

export const expeditions = [
  { id: "alpine", name: "Alpine meadow", days: 3, variety: 2, story: "Follow the mountain trail and discover blue gentians among the rocks.", reward: "seed-alpine", extra: "seed-sunflower", color: "#85a9bc" },
  { id: "glasshouse", name: "Tropical glasshouse", days: 7, variety: 4, story: "A warm greenhouse full of rare orchids and lush foliage.", reward: "seed-orchid", extra: "decor-pond", color: "#4c986c" },
  { id: "courtyard", name: "Quiet courtyard", days: 14, variety: 7, story: "Find a cherry tree and a lantern beside a peaceful reflecting pool.", reward: "seed-sakura", extra: "decor-lantern", color: "#bd8296" },
  { id: "orchard", name: "The orchard", days: 21, variety: 10, story: "Your long-term study days accumulate into a place filled with fruit trees.", reward: "seed-apple", extra: "decor-bench", color: "#cf9a55" },
] as const;

export function expeditionProgress(e: GardenEvidence, expedition: typeof expeditions[number]) {
  // Count distinct days of a concrete study activity, not number of minutes on a single day.
  const activityDays = mergeDates(mergeDates(e.focusDays, e.paperDays), e.questionDays).length;
  const days = Math.min(expedition.days, e.days.length);
  const variety = Math.min(expedition.variety, activityDays);
  return { days, variety, unlocked: days >= expedition.days && variety >= expedition.variety };
}
export function canVisit(biome: GardenBiome, evidence: GardenEvidence) {
  if (biome === "home") return true;
  const expedition = expeditions.find(e => e.id === biome);
  return Boolean(expedition && expeditionProgress(evidence, expedition).unlocked);
}

export function gardenInventory(evidence: GardenEvidence, bonuses: GardenInventory = {}): Record<GardenItem, number> {
  const result = Object.fromEntries(gardenWorldItems.map(item => [item.id, item.starter + Math.max(0, Math.floor(bonuses[item.id] ?? 0))])) as Record<GardenItem, number>;
  for (const expedition of expeditions) if (expeditionProgress(evidence, expedition).unlocked) {
    result[expedition.reward] += 2;
    result[expedition.extra] += 1;
  }
  return result;
}
export function availableGardenInventory(world: GardenWorld, bonuses: GardenInventory = {}) {
  const all = gardenInventory(world.evidence, bonuses);
  for (const layout of Object.values(world.layouts)) for (const item of Object.values(layout ?? {})) all[item] = Math.max(0, all[item] - 1);
  return all;
}
export function changeGardenTile(world: GardenWorld, biome: GardenBiome, target: number, edit: { kind: "place"; item: GardenItem } | { kind: "move"; source: number } | { kind: "remove" }, bonuses: GardenInventory = {}): GardenWorld {
  if (!canVisit(biome, world.evidence) || !Number.isInteger(target) || target < 0 || target >= plotSize) return world;
  const layout = { ...world.layouts[biome] };
  if (edit.kind === "place") {
    if (layout[target] || availableGardenInventory(world, bonuses)[edit.item] < 1) return world;
    layout[target] = edit.item;
  } else if (edit.kind === "move") {
    if (!layout[edit.source] || layout[target] || edit.source === target || !Number.isInteger(edit.source) || edit.source < 0 || edit.source >= plotSize) return world;
    layout[target] = layout[edit.source];
    delete layout[edit.source];
  } else {
    if (!layout[target]) return world;
    delete layout[target];
  }
  return { ...world, layouts: { ...world.layouts, [biome]: layout } };
}

export function gardenWorldStorageKey(owner: string) { return `elevateu:garden-world:v1:${encodeURIComponent(owner)}`; }

/** Completed session trees are collectibles too, independent of the capped recent activity list. */
export function gardenForestHistory(previous: readonly ForestTree[], rows: readonly HubActivity[], now: number): ForestTree[] {
  const claimed = new Map(previous.map(tree => [tree.id, tree]));
  for (const tree of forestTrees(rows, now)) if (!claimed.has(tree.id)) claimed.set(tree.id, tree);
  return [...claimed.values()].sort((a,b)=>a.at-b.at);
}
