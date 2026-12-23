// Room decoration and task selection are personal preferences, independent of
// the single site-wide timer. No reward, study duration or completion is invented.
import { dateKey, type PlannerEntry } from "./studyPlanner";

export const roomStyles = {
  sage: { label: "Sage & oak", wall: "#e6e5d3", trim: "#a5ae8c", wood: "#b78b62", shade: "#816044", shelf: "#c39c77", lamp: "#e5b45f" },
  terracotta: { label: "Peach & walnut", wall: "#f2d7c7", trim: "#cb9d89", wood: "#a67761", shade: "#66493d", shelf: "#ba8c75", lamp: "#d67d65" },
  midnight: { label: "Midnight library", wall: "#343c58", trim: "#666f91", wood: "#73605b", shade: "#514243", shelf: "#977b66", lamp: "#eebc75" },
  linen: { label: "Oat & linen", wall: "#f2e9d9", trim: "#bdb1a0", wood: "#d1b28a", shade: "#947255", shelf: "#d8bb98", lamp: "#9eb9b1" },
} as const;
export const roomWindows = { forest: "Woodland", rain: "Rainy afternoon", coast: "Quiet coast", stars: "Starry night" } as const;
export const roomPlants = { fern: "Fern", cactus: "Cactus", blossoms: "Blossoms", none: "No plant" } as const;
export const roomShelves = { books: "Books", keepsakes: "Keepsakes", minimal: "Minimal" } as const;
export const roomSounds = { rain: "Gentle rain", waves: "Sea waves", breeze: "Woodland breeze", noise: "Brown noise" } as const;

export type RoomPreferences = {
  style: keyof typeof roomStyles;
  window: keyof typeof roomWindows;
  plant: keyof typeof roomPlants;
  shelf: keyof typeof roomShelves;
  lamp: boolean;
  clock: boolean;
  sound: keyof typeof roomSounds;
  volume: number;
  task: string;
  planId: string;
  subjectKey: string;
};
export const defaultRoom: RoomPreferences = {
  style: "sage", window: "forest", plant: "fern", shelf: "books", lamp: true, clock: true,
  sound: "rain", volume: 35, task: "", planId: "", subjectKey: "",
};
function known<T extends object>(options: T, value: unknown, fallback: keyof T): keyof T {
  return typeof value === "string" && Object.hasOwn(options, value) ? value as keyof T : fallback;
}
function cleanText(value: unknown, max: number) {
  return typeof value === "string" ? value.replace(/[\p{Cc}\p{Cf}]/gu, "").slice(0, max) : "";
}
export function parseRoom(raw: string | null): RoomPreferences {
  try {
    if (!raw || raw.length > 5000) return defaultRoom;
    const data = JSON.parse(raw);
    if (!data || typeof data !== "object" || Array.isArray(data)) return defaultRoom;
    return {
      style: known(roomStyles, data.style, defaultRoom.style),
      window: known(roomWindows, data.window, defaultRoom.window),
      plant: known(roomPlants, data.plant, defaultRoom.plant),
      shelf: known(roomShelves, data.shelf, defaultRoom.shelf),
      lamp: typeof data.lamp === "boolean" ? data.lamp : defaultRoom.lamp,
      clock: typeof data.clock === "boolean" ? data.clock : defaultRoom.clock,
      sound: known(roomSounds, data.sound, defaultRoom.sound),
      volume: Number.isFinite(data.volume) ? Math.round(Math.min(100, Math.max(0, data.volume))) : defaultRoom.volume,
      task: cleanText(data.task, 140),
      planId: typeof data.planId === "string" && /^[\w-]{1,128}$/.test(data.planId) ? data.planId : "",
      subjectKey: typeof data.subjectKey === "string" && /^(?:\/[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+|custom:[a-z0-9-]{1,60})$/.test(data.subjectKey) ? data.subjectKey : "",
    };
  } catch { return defaultRoom; }
}
export const roomStorageKey = (owner: string) => "elevateu:study-room:v1:" + encodeURIComponent(owner);
export function roomPlanChoices(entries: readonly PlannerEntry[], now: Date) {
  const today = dateKey(now);
  return entries.filter(entry => entry.date >= today && entry.status !== "done" && entry.status !== "skipped" && entry.status !== "moved")
    .sort((a,b) => (a.date + a.time).localeCompare(b.date + b.time));
}
