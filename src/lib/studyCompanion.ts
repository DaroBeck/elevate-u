import { dayKey, type HubActivity } from "./hubActivity";

/** Fictional, original companions. All are equally good; choice is cosmetic. */
export const companionSpecies = [
  { id: "moss", name: "Mossling", description: "A curious little woodland explorer", body: "#79B894", light: "#C5E3BA", dark: "#3D8269", cheeks: "#F0B4AA" },
  { id: "ember", name: "Ember fox", description: "A warm-hearted desk companion", body: "#DF9163", light: "#FFE2B8", dark: "#B66656", cheeks: "#F6AB9D" },
  { id: "cloud", name: "Cloud hare", description: "A quiet, imaginative stargazer", body: "#AFA5D8", light: "#EEE4FA", dark: "#7F71AD", cheeks: "#F3B7CF" },
] as const;
export type CompanionSpecies = typeof companionSpecies[number]["id"];
export const companionAccessories = [
  { id: "none", name: "Natural", days: 0, icon: "🌿" },
  { id: "scarf", name: "Cosy scarf", days: 2, icon: "🧣" },
  { id: "glasses", name: "Reading glasses", days: 5, icon: "👓" },
  { id: "satchel", name: "Explorer satchel", days: 10, icon: "🎒" },
  { id: "crown", name: "Blossom crown", days: 20, icon: "🌸" },
  { id: "star", name: "Starlight charm", days: 40, icon: "⭐" },
] as const;
export type CompanionAccessory = typeof companionAccessories[number]["id"];
export const companionDiscoveries = [
  { id: "acorn", day: 1, name: "Golden acorn", icon: "🌰", text: "A tiny keepsake to mark your first study day." },
  { id: "feather", day: 3, name: "Sky feather", icon: "🪶", text: "Found on a quiet walk through the garden." },
  { id: "book", day: 7, name: "Pocket field guide", icon: "📗", text: "A notebook of curious little things." },
  { id: "shell", day: 14, name: "Moon shell", icon: "🐚", text: "A little reminder that progress comes in waves." },
  { id: "lantern", day: 30, name: "Glowing lantern", icon: "🏮", text: "Following the light of one study day at a time." },
  { id: "crystal", day: 60, name: "Dawn crystal", icon: "💎", text: "A treasure for a long journey, taken at your pace." },
] as const;
export const companionStages = [
  { name: "New friend", days: 0, scale: 0.78 },
  { name: "Settling in", days: 3, scale: 0.9 },
  { name: "Curious explorer", days: 10, scale: 1 },
  { name: "Trusted companion", days: 30, scale: 1.08 },
  { name: "Garden guardian", days: 60, scale: 1.13 },
] as const;

export type CompanionState = { species: CompanionSpecies | null; name: string; hidden: boolean; accessory: CompanionAccessory; days: string[] };
export const emptyCompanion: CompanionState = { species: null, name: "", hidden: false, accessory: "none", days: [] };
export const companionStorageKey = (owner: string) => `elevateu:study-companion:v1:${encodeURIComponent(owner)}`;

function validDay(v: unknown): v is string {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const [year, month, day] = v.split("-").map(Number);
  const date = new Date(0);
  date.setFullYear(year, month - 1, day);
  return year >= 1970 && dayKey(+date) === v;
}
export function cleanCompanionName(value: unknown) {
  return typeof value === "string" ? value.replace(/[\p{Cc}\p{Cf}]/gu, "").trim().replace(/\s+/g, " ").slice(0, 24) : "";
}
export function parseCompanion(raw: string | null): CompanionState {
  if (!raw || raw.length > 500_000) return emptyCompanion;
  try {
    const value = JSON.parse(raw);
    if (!value || typeof value !== "object") return emptyCompanion;
    const species = companionSpecies.find(option => option.id === value.species)?.id ?? null;
    if (!species) return value.hidden === true ? { ...emptyCompanion, hidden: true } : emptyCompanion;
    const days = [...new Set<string>(Array.isArray(value.days) ? value.days.filter(validDay) : [])].sort();
    return { species, name: cleanCompanionName(value.name), hidden: value.hidden === true, days,
      accessory: companionAccessories.find(item => item.id === value.accessory && days.length >= item.days)?.id ?? "none" };
  } catch { return emptyCompanion; }
}

/** One milestone step per actual day of study, never counted by hours or streak length. */
export function companionStudyDays(rows: readonly HubActivity[], now: number) {
  const days = new Set<string>();
  for (const row of rows) {
    if (!Number.isFinite(row.endedAt) || row.endedAt <= 0 || row.endedAt > now) continue;
    if ((row.kind === "focus" && row.seconds > 0) || row.kind === "paper" || (row.kind === "questions" && (row.questions ?? 0) > 0)) days.add(dayKey(row.endedAt));
  }
  return [...days].sort();
}
/** Preserve every earned day, even when older study history rolls out of the log. */
export function growCompanion(state: CompanionState, days: readonly string[]) {
  if (!state.species) return state;
  const merged = [...new Set([...state.days, ...days.filter(validDay)])].sort();
  if (merged.length === state.days.length && merged.every((day, i) => day === state.days[i])) return state;
  return { ...state, days: merged };
}
export function adoptCompanion(state: CompanionState, species: CompanionSpecies, name: string, days: readonly string[]) {
  return growCompanion({ ...state, species, name: cleanCompanionName(name), hidden: false }, days);
}
export function equipCompanion(state: CompanionState, accessory: CompanionAccessory): CompanionState {
  if (!state.species || !companionAccessories.some(item => item.id === accessory && state.days.length >= item.days)) return state;
  return { ...state, accessory };
}
export function companionProgress(state: CompanionState) {
  const days = state.days.length;
  const stageIndex = companionStages.reduce((index, stage, i) => days >= stage.days ? i : index, 0);
  const stage = companionStages[stageIndex], next = companionStages[stageIndex + 1];
  return { days, stage, next, stageIndex, progress: next ? (days - stage.days) / (next.days - stage.days) : 1,
    discoveries: companionDiscoveries.filter(item => days >= item.day), accessories: companionAccessories.filter(item => days >= item.days) };
}
