import { dayKey, type HubActivity } from "./hubActivity";
import type { StudySubject } from "./studyWorkspace";
import { forestTrees, speciesFor, treeSize, type ForestTree } from "./forest";

export const plotSize = 25;
export const maxPlotSize = 45;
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
  { id: "seed-daisy", name: "Meadow daisies", starter: 2, description: "Little white flowers for a cottage garden." },
  { id: "seed-tulip", name: "Tulip trio", starter: 0, description: "A cheerful blush-pink spring flower." },
  { id: "seed-rose", name: "Climbing roses", starter: 0, description: "Crimson blooms arching over a tiny trellis." },
  { id: "seed-fern", name: "Fern", starter: 1, description: "Soft fronds from a shady woodland." },
  { id: "seed-moonflower", name: "Moonflower", starter: 0, description: "Ivory blooms for quiet evenings." },
  { id: "seed-succulent", name: "Echeveria", starter: 0, description: "A compact rosette that thrives in a sunny place." },
  { id: "seed-spruce", name: "Mountain spruce", starter: 0, description: "A blue-green evergreen." },
  { id: "seed-palm", name: "Little palm", starter: 0, description: "An island tree with broad fronds." },
  { id: "seed-waterlily", name: "Waterlily", starter: 0, description: "Pink petals on a silver pool." },
  { id: "seed-pear", name: "Pear tree", starter: 0, description: "Golden fruit among glossy leaves." },
  { id: "seed-maple", name: "Autumn maple", starter: 0, description: "Copper and apricot leaves." },
  { id: "seed-cactus", name: "Bunny-ear cactus", starter: 0, description: "A tiny desert cactus with cheerful flowers." },
  { id: "seed-bluebell", name: "Woodland bluebells", starter: 0, description: "Drooping blue bells among moss." },
  { id: "seed-wisteria", name: "Wisteria arch", starter: 0, description: "Soft lilac flowers over an archway." },
  { id: "seed-lotus", name: "Starlight lotus", starter: 0, description: "A rare blue lotus for the night garden." },
  { id: "decor-birdhouse", name: "Birdhouse", starter: 1, description: "A wooden home for garden birds." },
  { id: "decor-fountain", name: "Stone fountain", starter: 0, description: "Cool running water in a carved basin." },
  { id: "decor-bridge", name: "Little bridge", starter: 0, description: "A curved bridge across a miniature stream." },
  { id: "decor-butterfly", name: "Butterfly meadow", starter: 0, description: "A patch of clover visited by butterflies." },
  { id: "decor-fence", name: "Picket fence", starter: 2, description: "A painted wooden fence for your paths." },
  { id: "decor-book-nook", name: "Book nook", starter: 0, description: "A sheltered shelf for taking a book outdoors." },
  { id: "decor-flowerpot", name: "Terracotta pots", starter: 1, description: "Three warm clay pots for fresh seedlings." },
  { id: "decor-mushrooms", name: "Toadstool trio", starter: 0, description: "Tiny spotted fungi on a woodland floor." },
  { id: "decor-rocks", name: "Alpine stone cairn", starter: 0, description: "Balanced stones from a mountain trail." },
  { id: "decor-sundial", name: "Garden sundial", starter: 0, description: "A marker for a sunny corner." },
  { id: "decor-beehive", name: "Beehive", starter: 0, description: "A golden hive for the orchard." },
  { id: "decor-hammock", name: "Hammock", starter: 0, description: "A gentle reminder to rest." },
  { id: "decor-telescope", name: "Stargazer", starter: 0, description: "A telescope for your night garden." },
  { id: "decor-gazebo", name: "Garden pavilion", starter: 0, description: "A special reward for the cottage collection." },
  { id: "decor-windchime", name: "Wind chime", starter: 0, description: "A place for a little breeze and reflection." },
] as const;
export type GardenItem = typeof gardenWorldItems[number]["id"];
export type GardenInventory = Partial<Record<GardenItem, number>>;
export const gardenBiomes = ["home", "alpine", "glasshouse", "courtyard", "orchard", "woodland", "coast", "desert", "starlight"] as const;
export const gardenTimes = ["morning", "golden", "night"] as const;
export type GardenTime = typeof gardenTimes[number];
export type GardenBiome = typeof gardenBiomes[number];
export type GardenEvidence = { days: string[]; focusDays: string[]; paperDays: string[]; questionDays: string[]; subjects: Record<string, { name: string; days: string[] }> };
export type GardenWorld = { evidence: GardenEvidence; forest: ForestTree[]; biome: GardenBiome; time: GardenTime; retainedInventory: GardenInventory; layouts: Partial<Record<GardenBiome, Record<string, GardenItem>>> };
export const emptyGardenEvidence: GardenEvidence = { days: [], focusDays: [], paperDays: [], questionDays: [], subjects: {} };
export const initialWorld: GardenWorld = { evidence: emptyGardenEvidence, forest: [], biome: "home", time: "morning", retainedInventory: {}, layouts: { home: { "6": "seed-lavender", "11": "decor-path", "12": "decor-path", "13": "decor-path", "16": "decor-pond", "17": "decor-bench" } } };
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
    const evidence = { days: dates(e.days), focusDays: dates(e.focusDays), paperDays: dates(e.paperDays), questionDays: dates(e.questionDays), subjects };
    const layouts: GardenWorld["layouts"] = {};
    for (const biome of gardenBiomes) {
      const tiles = row.layouts?.[biome];
      if (!tiles || typeof tiles !== "object") continue;
      layouts[biome] = {};
      for (const [key, item] of Object.entries(tiles)) if (/^(?:[0-9]|[1-4][0-9])$/.test(key) && Number(key) < gardenPlotSize(evidence) && isItem(item)) layouts[biome]![key] = item;
    }
    if (!layouts.home) layouts.home = initialWorld.layouts.home;
    const trees: ForestTree[] = Array.isArray(row.forest) ? row.forest.flatMap((item: Partial<ForestTree>): ForestTree[] => {
      if (!item || typeof item.id !== "string" || item.id.length > 300 || typeof item.at !== "number" || !Number.isFinite(item.at) || item.at <=0 || typeof item.minutes !== "number" || !Number.isFinite(item.minutes) || item.minutes < 10 || item.minutes > 1800 || typeof item.subject !== "string" || item.subject.length > 210) return [];
      return [{id:item.id,at:item.at,minutes:item.minutes,size:treeSize(item.minutes),subject:item.subject,species:speciesFor(item.subject)}];
    }) : [];
    const forest = [...new Map(trees.map(tree=>[tree.id, tree])).values()].sort((a,b)=>a.at-b.at);
    const retainedInventory: GardenInventory = {};
    for (const item of gardenWorldItems) {
      const count = row.retainedInventory?.[item.id];
      if (Number.isSafeInteger(count) && count >= 0 && count <= 1000000) retainedInventory[item.id] = count;
    }
    // Never discard already placed items (including valid version-one layouts).
    const counts = placedItemCounts(layouts);
    for (const item of gardenWorldItems) if (counts[item.id]) retainedInventory[item.id] = Math.max(retainedInventory[item.id] ?? 0, counts[item.id]);
    const time = gardenTimes.find(time => time === row.time) ?? "morning";
    return { evidence, forest, layouts, retainedInventory, time, biome: isBiome(row.biome) && canVisit(row.biome, evidence) ? row.biome : "home" };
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
  { id: "woodland", name: "Woodland sanctuary", days: 35, variety: 18, story: "Follow a winding footpath among maples, bluebells and toadstools.", reward: "seed-maple", extra: "decor-mushrooms", color: "#7c9769" },
  { id: "coast", name: "Sea glass cove", days: 50, variety: 26, story: "Find a quiet coastal retreat with a hammock, palms and a sea breeze.", reward: "seed-palm", extra: "decor-hammock", color: "#78b7c1" },
  { id: "desert", name: "Desert conservatory", days: 75, variety: 38, story: "Explore warm sandstone cliffs and a collection of sun-loving plants.", reward: "seed-cactus", extra: "decor-sundial", color: "#cf9c68" },
  { id: "starlight", name: "Starlight observatory", days: 100, variety: 50, story: "Bring your study journey to a tranquil night garden of moonflowers and stars.", reward: "seed-lotus", extra: "decor-telescope", color: "#7777a8" },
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

export const gardenMilestoneGifts = [
  { days: 2, item: "seed-tulip", count: 2 }, { days: 3, item: "seed-spruce", count: 1 },
  { days: 5, item: "decor-rocks", count: 2 }, { days: 7, item: "seed-fern", count: 2 },
  { days: 9, item: "seed-rose", count: 2 }, { days: 12, item: "decor-bridge", count: 1 },
  { days: 14, item: "seed-waterlily", count: 2 }, { days: 18, item: "decor-fountain", count: 1 },
  { days: 21, item: "seed-pear", count: 2 }, { days: 25, item: "decor-beehive", count: 1 },
  { days: 28, item: "decor-book-nook", count: 1 }, { days: 35, item: "seed-bluebell", count: 2 },
  { days: 42, item: "decor-windchime", count: 1 }, { days: 50, item: "decor-butterfly", count: 2 },
  { days: 60, item: "seed-succulent", count: 2 }, { days: 75, item: "decor-sundial", count: 1 },
  { days: 90, item: "seed-moonflower", count: 2 }, { days: 120, item: "decor-telescope", count: 1 },
  { days: 150, item: "seed-lotus", count: 2 }, { days: 180, item: "seed-wisteria", count: 2 },
] as const satisfies readonly { days: number; item: GardenItem; count: number }[];
export const gardenCollections = [
  { id: "cottage", name: "Cottage favourites", items: ["seed-daisy", "seed-lavender", "seed-tulip", "seed-sunflower", "decor-birdhouse", "decor-bench"], reward: "decor-gazebo" },
  { id: "mountain", name: "Mountain trail", items: ["seed-alpine", "seed-spruce", "decor-rocks", "decor-path"], reward: "decor-book-nook" },
  { id: "tropical", name: "Under glass", items: ["seed-orchid", "seed-fern", "seed-rose", "decor-flowerpot"], reward: "seed-wisteria" },
  { id: "water", name: "Waterside", items: ["decor-pond", "seed-waterlily", "decor-bridge", "decor-fountain"], reward: "decor-butterfly" },
  { id: "harvest", name: "Harvest time", items: ["seed-apple", "seed-pear", "decor-beehive", "decor-fence"], reward: "decor-hammock" },
  { id: "forest", name: "Forest floor", items: ["seed-maple", "seed-bluebell", "decor-mushrooms", "seed-fern"], reward: "decor-windchime" },
  { id: "sun", name: "Sunlit garden", items: ["seed-palm", "seed-cactus", "seed-succulent", "decor-sundial"], reward: "decor-fountain" },
  { id: "night", name: "By moonlight", items: ["seed-moonflower", "seed-lotus", "decor-lantern", "decor-telescope"], reward: "seed-sakura" },
] as const satisfies readonly { id: string; name: string; items: readonly GardenItem[]; reward: GardenItem }[];

function positiveCount(value: unknown) { return typeof value === "number" && Number.isFinite(value) ? Math.min(1000000, Math.max(0, Math.floor(value))) : 0; }
export function gardenInventory(evidence: GardenEvidence, bonuses: GardenInventory = {}, retained: GardenInventory = {}): Record<GardenItem, number> {
  const result = Object.fromEntries(gardenWorldItems.map(item => [item.id, item.starter + positiveCount(bonuses[item.id])])) as Record<GardenItem, number>;
  for (const expedition of expeditions) if (expeditionProgress(evidence, expedition).unlocked) {
    result[expedition.reward] += 2;
    result[expedition.extra] += 1;
  }
  for (const grant of gardenMilestoneGifts) if (evidence.days.length >= grant.days) result[grant.item] += grant.count;
  // Collection bonuses are deterministic, never consumable or repeatable. Compute set completion
  // before adding collection prizes, so a prize cannot accidentally mint itself again on refresh.
  const discoveries = Object.fromEntries(gardenWorldItems.map(item => [item.id, Math.max(result[item.id], positiveCount(retained[item.id]))])) as Record<GardenItem, number>;
  for (const set of gardenCollections) if (set.items.every(item => discoveries[item] > 0)) result[set.reward] += 1;
  for (const item of gardenWorldItems) result[item.id] = Math.max(result[item.id], positiveCount(retained[item.id]));
  return result;
}
function placedItemCounts(layouts: GardenWorld["layouts"]): Record<GardenItem,number> {
  const counts = Object.fromEntries(gardenWorldItems.map(item=>[item.id,0])) as Record<GardenItem,number>;
  for (const layout of Object.values(layouts)) for (const item of Object.values(layout ?? {})) if (isItem(item)) counts[item]++;
  return counts;
}
export function ownedGardenInventory(world: GardenWorld, bonuses: GardenInventory = {}) {
  const all = gardenInventory(world.evidence, bonuses, world.retainedInventory);
  const placed = placedItemCounts(world.layouts);
  for (const item of gardenWorldItems) all[item.id] = Math.max(all[item.id],placed[item.id]);
  return all;
}
export function retainGardenInventory(world: GardenWorld, bonuses: GardenInventory = {}): GardenWorld {
  return {...world,retainedInventory:ownedGardenInventory(world,bonuses)};
}
export function availableGardenInventory(world: GardenWorld, bonuses: GardenInventory = {}) {
  const total = ownedGardenInventory(world, bonuses);
  const placed = placedItemCounts(world.layouts);
  for (const item of gardenWorldItems) total[item.id] = Math.max(0,total[item.id]-placed[item.id]);
  return total;
}
export function gardenPlotSize(evidence: GardenEvidence) {
  return evidence.days.length >= 45 ? 45 : evidence.days.length >= 14 ? 35 : plotSize;
}
export function nextGardenExpansion(evidence: GardenEvidence) {
  return evidence.days.length < 14 ? {days:14,plots:35} : evidence.days.length < 45 ? {days:45,plots:45} : null;
}
export type GardenLayout = Record<string,GardenItem>;
const sameLayout = (a: GardenLayout, b: GardenLayout) => Object.keys(a).length === Object.keys(b).length && Object.entries(a).every(([key,item])=>b[key]===item);
const validPlot = (world: GardenWorld, target: number) => Number.isInteger(target) && target >= 0 && target < gardenPlotSize(world.evidence);
export function replaceGardenLayout(world: GardenWorld, biome: GardenBiome, expected: GardenLayout, next: GardenLayout, bonuses: GardenInventory = {}): GardenWorld {
  if (!canVisit(biome, world.evidence) || !sameLayout(world.layouts[biome]??{},expected) || sameLayout(expected,next)) return world;
  if (Object.entries(next).some(([key,item])=>!/^\d+$/.test(key) || String(Number(key))!==key || !validPlot(world,Number(key)) || !isItem(item))) return world;
  const newLayouts = {...world.layouts,[biome]:{...next}};
  const counts = placedItemCounts(newLayouts), owned = ownedGardenInventory(world,bonuses);
  if (gardenWorldItems.some(item=>counts[item.id]>owned[item.id])) return world;
  return {...world,retainedInventory:owned,layouts:newLayouts};
}
export function changeGardenTile(world: GardenWorld, biome: GardenBiome, target: number, edit: { kind: "place"; item: GardenItem } | { kind: "move" | "swap"; source: number } | { kind: "remove" }, bonuses: GardenInventory = {}): GardenWorld {
  if (!canVisit(biome, world.evidence) || !validPlot(world,target)) return world;
  const before=world.layouts[biome]??{}, layout={...before};
  if (edit.kind === "place") {
    if (layout[target] || availableGardenInventory(world, bonuses)[edit.item] < 1) return world;
    layout[target] = edit.item;
  } else if (edit.kind === "move" || edit.kind === "swap") {
    if (!validPlot(world,edit.source) || !layout[edit.source] || edit.source===target || (edit.kind==="move" && layout[target]) || (edit.kind==="swap" && !layout[target])) return world;
    const destination=layout[target];
    layout[target] = layout[edit.source];
    if (destination) layout[edit.source]=destination; else delete layout[edit.source];
  } else {
    if (!layout[target]) return world;
    delete layout[target];
  }
  return replaceGardenLayout(world,biome,before,layout,bonuses);
}
export const gardenPresets = [
  {id:"path",name:"Stone trail",description:"Place stepping stones in empty spots, using a row when possible.",items:["decor-path","decor-path","decor-path"]},
  {id:"bed",name:"Flower border",description:"Add a cluster of three available flower varieties.",items:["seed-daisy","seed-lavender","seed-tulip","seed-sunflower","seed-rose"]},
  {id:"rest",name:"Quiet corner",description:"Arrange a bench, pond, lantern or birdhouse together.",items:["decor-bench","decor-pond","decor-lantern","decor-birdhouse"]},
] as const satisfies readonly {id:string;name:string;description:string;items:readonly GardenItem[]}[];
export function previewGardenPreset(world:GardenWorld,biome:GardenBiome,preset:typeof gardenPresets[number],bonuses:GardenInventory={}) {
  const layout={...world.layouts[biome]};
  if (!canVisit(biome,world.evidence)) return {layout,added:0};
  const available=availableGardenInventory(world,bonuses);
  const empty=Array.from({length:gardenPlotSize(world.evidence)},(_,i)=>i).filter(i=>!layout[i]);
  // Find a contiguous row for a path; other sets append to free plots in order.
  const contiguous=empty.find(i=>i%5<=2 && empty.includes(i+1) && empty.includes(i+2));
  const spaces=preset.id==="path"&&contiguous!==undefined?[contiguous,contiguous+1,contiguous+2]:empty;
  let added=0;
  for(const item of preset.items) {
    if(added>=3||added>=spaces.length)break;
    if(available[item]<=0)continue;
    layout[spaces[added++]]=item;available[item]--;
  }
  return {layout,added};
}
export function gardenItemUnlockHint(id:GardenItem) {
  const grant=gardenMilestoneGifts.find(g=>g.item===id);
  const expedition=expeditions.find(e=>e.reward===id||e.extra===id);
  const set=gardenCollections.find(c=>c.reward===id);
  const hints=[grant?`${grant.days} study days`:null,expedition?`${expedition.name} expedition`:null,set?`${set.name} collection`:null].filter(Boolean);
  return hints.length?hints.join(" · "):"Daily, weekly or seasonal study rewards";
}

export function gardenWorldStorageKey(owner: string) { return `elevateu:garden-world:v1:${encodeURIComponent(owner)}`; }

/** Completed session trees are collectibles too, independent of the capped recent activity list. */
export function gardenForestHistory(previous: readonly ForestTree[], rows: readonly HubActivity[], now: number): ForestTree[] {
  const claimed = new Map(previous.map(tree => [tree.id, tree]));
  for (const tree of forestTrees(rows, now)) if (!claimed.has(tree.id)) claimed.set(tree.id, tree);
  return [...claimed.values()].sort((a,b)=>a.at-b.at);
}
