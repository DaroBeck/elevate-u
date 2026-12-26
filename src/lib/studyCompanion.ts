import { dayKey, type HubActivity } from "./hubActivity";

/** Fictional, original companions. All are equally good; choice is cosmetic. */
export const companionSpecies = [
  { id: "moss", name: "Mossling", description: "A curious little woodland explorer", body: "#79B894", light: "#C5E3BA", dark: "#3D8269", cheeks: "#F0B4AA", days: 0, family: "Woodland" },
  { id: "ember", name: "Ember fox", description: "A warm-hearted desk companion", body: "#DF9163", light: "#FFE2B8", dark: "#B66656", cheeks: "#F6AB9D", days: 0, family: "Woodland" },
  { id: "cloud", name: "Cloud hare", description: "A quiet, imaginative stargazer", body: "#AFA5D8", light: "#EEE4FA", dark: "#7F71AD", cheeks: "#F3B7CF", days: 0, family: "Skylight" },
  { id: "bookowl", name: "Book owl", description: "A gentle keeper of little stories", body: "#AB8A6A", light: "#F1DAB8", dark: "#7B5C4B", cheeks: "#E8B0A2", days: 3, family: "Woodland" },
  { id: "slate", name: "Slate kitten", description: "A tiny guardian of sunny shelves", body: "#91A6AF", light: "#DAE9E9", dark: "#566C7C", cheeks: "#E9AFB6", days: 7, family: "Homebody" },
  { id: "pebble", name: "Pebble otter", description: "A riverside finder of hidden treasures", body: "#B49377", light: "#F5DDB6", dark: "#805F55", cheeks: "#EDB3AA", days: 14, family: "Waterside" },
  { id: "orchid", name: "Orchid axolotl", description: "A cheerful explorer of peaceful pools", body: "#E5A1BE", light: "#FCE0E9", dark: "#B7689B", cheeks: "#E887AF", days: 21, family: "Waterside" },
  { id: "dusk", name: "Dusk bat", description: "A soft-winged twilight wanderer", body: "#A694C6", light: "#E9DFF4", dark: "#705988", cheeks: "#E7A8C7", days: 35, family: "Skylight" },
  { id: "aurora", name: "Aurora dragon", description: "A pocket-sized keeper of wonder", body: "#83BFC5", light: "#D8F4E7", dark: "#4D858C", cheeks: "#F2B5BC", days: 60, family: "Skylight" },
] as const;
export type CompanionSpecies = typeof companionSpecies[number]["id"];
export type CompanionSlot = "neck" | "face" | "carry" | "head";
export const companionSlots: readonly CompanionSlot[] = ["head", "face", "neck", "carry"];
export const companionAccessories = [
  { id: "none", name: "Natural", days: 0, slot: "neck", icon: "🌿" },
  { id: "scarf", name: "Cosy scarf", days: 2, slot: "neck", icon: "🧣" },
  { id: "glasses", name: "Reading glasses", days: 5, slot: "face", icon: "👓" },
  { id: "satchel", name: "Explorer satchel", days: 10, slot: "carry", icon: "🎒" },
  { id: "crown", name: "Blossom crown", days: 20, slot: "head", icon: "🌸" },
  { id: "star", name: "Starlight charm", days: 40, slot: "neck", icon: "⭐" },
  { id: "bow", name: "Peach bow tie", days: 1, slot: "neck", icon: "🎀" },
  { id: "beret", name: "Sage beret", days: 4, slot: "head", icon: "🟢" },
  { id: "bookbag", name: "Library book", days: 6, slot: "carry", icon: "📗" },
  { id: "rounds", name: "Golden round frames", days: 8, slot: "face", icon: "🕶️" },
  { id: "rainhat", name: "Rainy day hat", days: 12, slot: "head", icon: "☂️" },
  { id: "neckleaf", name: "Fern kerchief", days: 15, slot: "neck", icon: "🍃" },
  { id: "strawbag", name: "Picnic basket", days: 18, slot: "carry", icon: "🧺" },
  { id: "headphones", name: "Study headphones", days: 24, slot: "face", icon: "🎧" },
  { id: "nightcap", name: "Moonlight cap", days: 28, slot: "head", icon: "🌙" },
  { id: "lanternbag", name: "Little lantern", days: 35, slot: "carry", icon: "🏮" },
  { id: "satintie", name: "Lavender ribbon", days: 45, slot: "neck", icon: "🎀" },
  { id: "sunny", name: "Sunbeam shades", days: 50, slot: "face", icon: "🕶️" },
  { id: "stargazer", name: "Star explorer hat", days: 60, slot: "head", icon: "🌟" },
  { id: "telescope", name: "Pocket telescope", days: 75, slot: "carry", icon: "🔭" },
] as const;
export type CompanionAccessory = typeof companionAccessories[number]["id"];
export const companionHabitats = [
  { id: "meadow", name: "Meadow nook", days: 0, description: "Soft green hills and a stack of books", colors: ["#dce9df", "#f8ecd1", "#bfdaca", "#a7cdb6", "#91b8a5", "#548870"] },
  { id: "sunset", name: "Peach sunset", days: 3, description: "Warm light and rose-coloured hills", colors: ["#f8e4d4", "#f7c59d", "#efcfbf", "#e2bda8", "#d5a58f", "#a7796e"] },
  { id: "shore", name: "Quiet shore", days: 7, description: "Blue-green waves and a little sandy cove", colors: ["#d7e9ec", "#fff0ca", "#abcfd6", "#86bdc5", "#d9c7a7", "#648e90"] },
  { id: "lavender", name: "Lavender twilight", days: 14, description: "Lilac skies and the first evening stars", colors: ["#e1dced", "#fff0d3", "#c9badc", "#b6a7ce", "#a195bc", "#81729e"] },
  { id: "autumn", name: "Golden woodland", days: 21, description: "Amber leaves and an autumn afternoon", colors: ["#f4e7d1", "#f8df97", "#e3c39a", "#dab083", "#c59970", "#957b58"] },
  { id: "moon", name: "Moonlit garden", days: 35, description: "A peaceful deep-blue night under stars", colors: ["#293e59", "#f0deaa", "#426078", "#527b86", "#6a9499", "#c0d5d4"] },
  { id: "snow", name: "Snowy cabin", days: 50, description: "A snowy window and crisp blue mountains", colors: ["#e6f0f2", "#fff7df", "#c7dbe5", "#dfe9ea", "#f3f6f3", "#8daeb8"] },
  { id: "aurora", name: "Aurora sky", days: 75, description: "Soft ribbons of light above distant hills", colors: ["#263d58", "#f7e1b8", "#536781", "#5f8f93", "#83b5ae", "#b9e3d4"] },
] as const;
export type CompanionHabitat = typeof companionHabitats[number]["id"];
export const companionCollectionSets = [
  { id: "woodland", name: "Woodland wanderings", description: "Little treasures from the green paths", icon: "🌿" },
  { id: "sky", name: "The skies above", description: "A collection for thoughtful stargazers", icon: "✨" },
  { id: "library", name: "Quiet library", description: "Objects for curious minds and cosy desks", icon: "📚" },
  { id: "shore", name: "By the water", description: "Small things found at the water's edge", icon: "🐚" },
  { id: "practice", name: "Skillful explorer", description: "Keepsakes for a mix of genuine study activities", icon: "🧭" },
  { id: "longjourney", name: "A long journey", description: "A reminder that persistence matters more than speed", icon: "🏮" },
] as const;
export type StudyDayKind = HubActivity["kind"];
export type CompanionDiscovery = { id: string; day: number; name: string; icon: string; text: string; set: typeof companionCollectionSets[number]["id"]; method?: StudyDayKind; };
export const companionDiscoveries: readonly CompanionDiscovery[] = [
  { id: "acorn", day: 1, name: "Golden acorn", icon: "🌰", text: "A tiny keepsake to mark your first study day.", set:"woodland" },
  { id: "feather", day: 3, name: "Sky feather", icon: "🪶", text: "Found on a quiet walk through the garden.",set:"sky" },
  { id: "leaf", day: 4, name: "Amber leaf", icon: "🍂", text: "A beautiful leaf that never fades.",set:"woodland" },
  { id: "book", day: 7, name: "Pocket field guide", icon: "📗", text: "A notebook of curious little things.",set:"library" },
  { id: "bookmark", day: 9, name: "Ribbon bookmark", icon: "🔖", text: "Save a little space for the next story.",set:"library" },
  { id: "shell", day: 14, name: "Moon shell", icon: "🐚", text: "A little reminder that progress comes in waves.",set:"shore" },
  { id: "fern", day: 18, name: "Pressed fern", icon: "🌱", text: "A soft souvenir from a quiet woodland." ,set:"woodland"},
  { id: "dew", day: 21, name: "Dewdrop pendant", icon: "💧", text: "A glimmer from a still morning by the river.",set:"shore" },
  { id: "constellation", day: 25, name: "Constellation map", icon: "🗺️", text: "Look how far the tiny steps have taken you.",set:"sky" },
  { id: "lantern", day: 30, name: "Glowing lantern", icon: "🏮", text: "Following the light of one study day at a time.",set:"longjourney" },
  { id: "ink", day: 35, name: "Moonstone ink", icon: "🖋️", text: "Write your own story, at your own pace.",set:"library" },
  { id: "pearl", day: 40, name: "River pearl", icon: "🦪", text: "A small, smooth treasure from the waterside.",set:"shore" },
  { id: "mushroom", day: 45, name: "Woodland mushroom", icon: "🍄", text: "Patient things thrive in their own time.",set:"woodland" },
  { id: "comet", day: 50, name: "Comet fragment", icon: "☄️", text: "A tiny piece of an extraordinary night.",set:"sky" },
  { id: "crystal", day: 60, name: "Dawn crystal", icon: "💎", text: "A treasure for a long journey, taken at your pace.",set:"longjourney" },
  { id: "quill", day: 75, name: "Silver quill", icon: "✒️", text: "Collected on one of many library afternoons.",set:"library" },
  { id: "sea-glass", day: 90, name: "Sea glass", icon: "🔹", text: "Smoothed and polished by time.",set:"shore" },
  { id: "northstar", day: 100, name: "North Star", icon: "⭐", text: "Not a race. Just a direction.",set:"sky" },
  { id: "hourglass", day: 120, name: "Garden hourglass", icon: "⌛", text: "The good moments in between make the journey.",set:"longjourney" },
  { id: "sun-dial", day: 180, name: "Brass sundial", icon: "☀️", text: "A little tribute to learning season by season.",set:"longjourney" },
  { id: "focus-stone", day: 1, name: "Focus stone", icon: "🪨", text: "For completing a real focus session.",set:"practice",method:"focus" },
  { id: "paper-plane", day: 1, name: "Paper plane", icon: "🛩️", text: "For finishing a paper, whatever its score.",set:"practice",method:"paper" },
  { id: "question-bell", day: 1, name: "Curiosity bell", icon: "🔔", text: "For marking a question and learning from it.",set:"practice",method:"questions" },
  { id: "focus-lantern", day: 7, name: "Study lantern", icon: "🕯️", text: "Seven separate focus days, not seven endless sessions.",set:"practice",method:"focus" },
  { id: "paper-seal", day: 5, name: "Paper seal", icon: "📜", text: "A mark of five days of paper practice.",set:"practice",method:"paper" },
  { id: "curiosity-key", day: 7, name: "Curiosity key", icon: "🗝️", text: "Seven separate days of marked questions.",set:"practice",method:"questions" },
];
export const companionStages = [
  { name: "New friend", days: 0, scale: 0.78 },
  { name: "Settling in", days: 3, scale: 0.9 },
  { name: "Curious explorer", days: 10, scale: 1 },
  { name: "Trusted companion", days: 30, scale: 1.08 },
  { name: "Garden guardian", days: 60, scale: 1.13 },
] as const;
export type CompanionState = { species: CompanionSpecies | null; name: string; hidden: boolean; accessory: CompanionAccessory; outfit?: CompanionAccessory[]; habitat?: CompanionHabitat; days: string[]; methods?: Partial<Record<StudyDayKind,string[]>> };
export const emptyCompanion: CompanionState = { species: null, name: "", hidden: false, accessory: "none", days: [] };
export const companionStorageKey = (owner: string) => `elevateu:study-companion:v1:${encodeURIComponent(owner)}`;
const methodNames: Record<StudyDayKind,string> = {focus:"focus",paper:"past paper",questions:"marked question"};
const methods = ["focus", "paper", "questions"] as const;
function validDay(v: unknown): v is string {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const [year, month, day] = v.split("-").map(Number);
  const date = new Date(0);
  date.setFullYear(year, month - 1, day);
  return year >= 1970 && dayKey(+date) === v;
}
const cleanDays = (value: unknown): string[] => [...new Set<string>(Array.isArray(value) ? value.filter(validDay) : [])].sort();
export function cleanCompanionName(value: unknown) {
  return typeof value === "string" ? value.replace(/[\p{Cc}\p{Cf}]/gu, "").trim().replace(/\s+/g, " ").slice(0, 24) : "";
}
function cleanOutfit(value: unknown, days: number): CompanionAccessory[] {
  if (!Array.isArray(value)) return [];
  const slots = new Map<CompanionSlot,CompanionAccessory>();
  for (const id of value) {
    const accessory = companionAccessories.find(item => item.id === id && item.id !== "none" && item.days <= days);
    if (accessory) slots.set(accessory.slot,accessory.id);
  }
  return companionSlots.flatMap(slot => { const id = slots.get(slot); return id ? [id] : []; });
}
export function companionOutfit(state: CompanionState) {
  return cleanOutfit(state.outfit ?? [state.accessory],state.days.length);
}
export function parseCompanion(raw: string | null): CompanionState {
  if (!raw || raw.length > 500_000) return emptyCompanion;
  try {
    const value = JSON.parse(raw);
    if (!value || typeof value !== "object") return emptyCompanion;
    const days = cleanDays(value.days);
    const species = companionSpecies.find(option => option.id === value.species && days.length>=option.days)?.id ?? null;
    if (!species) return value.hidden === true ? { ...emptyCompanion, hidden: true } : emptyCompanion;
    const accessory = companionAccessories.find(item => item.id === value.accessory && days.length >= item.days)?.id ?? "none";
    const outfit = cleanOutfit(value.outfit ?? [accessory],days.length);
    const habitat = companionHabitats.find(item=>item.id===value.habitat&&days.length>=item.days)?.id ?? "meadow";
    const daySet = new Set(days);
    const studiedMethods = Object.fromEntries(methods.map(kind=>[kind,cleanDays(value.methods?.[kind]).filter(day=>daySet.has(day))]));
    return { species, name: cleanCompanionName(value.name), hidden: value.hidden === true, days, accessory, outfit, habitat, methods: studiedMethods };
  } catch { return emptyCompanion; }
}
/** One milestone step per actual day of study, never counted by hours or streak length. */
export function companionStudyEvidence(rows: readonly HubActivity[], now: number) {
  const sets: Record<StudyDayKind,Set<string>> = {focus:new Set(),paper:new Set(),questions:new Set()};
  const days = new Set<string>();
  for (const row of rows) {
    if (!Number.isFinite(row.endedAt) || row.endedAt <= 0 || row.endedAt > now) continue;
    if ((row.kind === "focus" && row.seconds > 0) || row.kind === "paper" || (row.kind === "questions" && (row.questions ?? 0) > 0)) {
      const key = dayKey(row.endedAt); days.add(key); sets[row.kind].add(key);
    }
  }
  return {days:[...days].sort(), methods:Object.fromEntries(methods.map(kind=>[kind,[...sets[kind]].sort()])) as Record<StudyDayKind,string[]>};
}
export function companionStudyDays(rows: readonly HubActivity[], now: number) {return companionStudyEvidence(rows,now).days;}
/** Preserve every earned day, even when older study history rolls out of the log. */
export function growCompanion(state: CompanionState, days: readonly string[], evidence?: Partial<Record<StudyDayKind,readonly string[]>>) {
  if (!state.species) return state;
  const merged = cleanDays([...state.days, ...days]);
  const daySet = new Set(merged);
  const nextMethods:Partial<Record<StudyDayKind,string[]>> = {};
  let changed = merged.length !== state.days.length || !merged.every((day,i)=>day===state.days[i]);
  for (const kind of methods) {
    const old = state.methods?.[kind] ?? [];
    const next = cleanDays([...old,...(evidence?.[kind]??[])]).filter(day=>daySet.has(day));
    if(next.length!==old.length||!next.every((day,i)=>day===old[i])) changed=true;
    if(next.length)nextMethods[kind]=next;
  }
  return changed ? {...state,days:merged,methods:nextMethods} : state;
}
export function adoptCompanion(state: CompanionState, species: CompanionSpecies, name: string, days: readonly string[], evidence?: Partial<Record<StudyDayKind,readonly string[]>>) {
  const totalDays = cleanDays([...state.days,...days]).length;
  if (!companionSpecies.some(item=>item.id===species&&item.days<=totalDays))return state;
  return growCompanion({ ...state, species, name: cleanCompanionName(name), hidden: false }, days, evidence);
}
export function equipCompanion(state: CompanionState, accessory: CompanionAccessory): CompanionState {
  const item = companionAccessories.find(item=>item.id===accessory&&state.days.length>=item.days);
  if (!state.species || !item) return state;
  if(accessory==="none")return {...state,accessory:"none",outfit:[]};
  const previous = companionOutfit(state);
  const outfit = cleanOutfit([...previous,accessory],state.days.length);
  return {...state,accessory,outfit};
}
export function unequipCompanion(state:CompanionState, slot:CompanionSlot):CompanionState {
  const outfit=companionOutfit(state).filter(id=>companionAccessories.find(item=>item.id===id)?.slot!==slot);
  return {...state,outfit,accessory:outfit.at(-1)??"none"};
}
export function chooseCompanionHabitat(state:CompanionState,habitat:CompanionHabitat):CompanionState {
  return state.species&&companionHabitats.some(item=>item.id===habitat&&item.days<=state.days.length)?{...state,habitat}:state;
}
export function discoveryProgress(state:CompanionState,item:CompanionDiscovery) {
  const studied = item.method ? (state.methods?.[item.method]?.length??0) : state.days.length;
  return { current:Math.min(studied,item.day), target:item.day, unlocked:studied>=item.day, label:`${item.day} ${item.method?methodNames[item.method]+" ":"study "}${item.day===1?"day":"days"}` };
}
export function companionProgress(state: CompanionState) {
  const days = state.days.length;
  const stageIndex = companionStages.reduce((index, stage, i) => days >= stage.days ? i : index, 0);
  const stage = companionStages[stageIndex], next = companionStages[stageIndex + 1];
  const discoveries = companionDiscoveries.filter(item => discoveryProgress(state,item).unlocked);
  return { days, stage, next, stageIndex, progress: next ? (days - stage.days) / (next.days - stage.days) : 1,
    discoveries, accessories: companionAccessories.filter(item => days >= item.days), species:companionSpecies.filter(item=>days>=item.days), habitats:companionHabitats.filter(item=>days>=item.days), sets:companionCollectionSets.map(set=>{const items=companionDiscoveries.filter(item=>item.set===set.id);return {...set,items,found:items.filter(item=>discoveryProgress(state,item).unlocked).length};}) };
}
