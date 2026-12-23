// Room decoration and task selection are personal preferences, independent of
// the single site-wide timer. No reward, study duration or completion is invented.
import { dateKey, type PlannerEntry } from "./studyPlanner";
import type { StudyRewardLedger } from "./studyRewards";

export const roomStyles = {
  sage: { label: "Sage & oak", wall: "#e6e5d3", trim: "#a5ae8c", wood: "#b78b62", shade: "#816044", shelf: "#c39c77", lamp: "#e5b45f" },
  terracotta: { label: "Peach & walnut", wall: "#f2d7c7", trim: "#cb9d89", wood: "#a67761", shade: "#66493d", shelf: "#ba8c75", lamp: "#d67d65" },
  midnight: { label: "Midnight library", wall: "#343c58", trim: "#666f91", wood: "#73605b", shade: "#514243", shelf: "#977b66", lamp: "#eebc75" },
  linen: { label: "Oat & linen", wall: "#f2e9d9", trim: "#bdb1a0", wood: "#d1b28a", shade: "#947255", shelf: "#d8bb98", lamp: "#9eb9b1" },
  lavender: { label: "Lavender loft", wall: "#e8e2f2", trim: "#aba3c8", wood: "#c3acb1", shade: "#7e687e", shelf: "#ccc0c8", lamp: "#e1b6df" },
  marine: { label: "Sea glass", wall: "#dbece6", trim: "#80aca7", wood: "#b7c5bb", shade: "#547878", shelf: "#c5d4cb", lamp: "#85c2c2" },
  academia: { label: "Old campus", wall: "#554b43", trim: "#9b8568", wood: "#896443", shade: "#4b392d", shelf: "#b18a59", lamp: "#e8b465" },
  rose: { label: "Rosewater", wall: "#f7e1df", trim: "#c9a0a7", wood: "#c8a99c", shade: "#967168", shelf: "#d8b5a9", lamp: "#b9acc7" },
} as const;
export const roomWindows = { forest: "Woodland", rain: "Rainy afternoon", coast: "Quiet coast", stars: "Starry night", city: "City evening", alpine: "Alpine peaks", snow: "Snowy morning", autumn: "Autumn walk", meadow:"Wildflower meadow", sunrise:"Golden sunrise" } as const;
export const roomPlants = { fern: "Fern", cactus: "Cactus", blossoms: "Blossoms", monstera:"Monstera", bonsai:"Bonsai", lavender:"Lavender", none: "No plant" } as const;
export const roomShelves = { books: "Books", keepsakes: "Keepsakes", science:"Science shelf", music:"Records & music", tea:"Tea cabinet", minimal: "Minimal" } as const;
export const roomSounds = { rain: "Gentle rain", waves: "Sea waves", breeze: "Woodland breeze", noise: "Brown noise", fireplace:"Quiet fireplace", pink:"Pink noise", stream:"Flowing stream", fan:"Soft fan hum" } as const;
export const roomLighting = { warm:"Golden lamp", white:"Daylight lamp", cool:"Cool reading lamp", dim:"Soft evening" } as const;
export const deskFinishes = { matching:"Match room", oak:"Light oak", walnut:"Walnut", slate:"Dark slate", ivory:"Ivory" } as const;
export const windowFinishes = { linen:"Linen curtains", blind:"Wooden blinds", open:"Open view", velvet:"Velvet curtains" } as const;
export const deskItems = { notebook:"Open notebook", laptop:"Laptop", books:"Textbooks", sketch:"Sketchpad", clean:"Clear desk" } as const;
export const roomRugs = { none:"No rug", round:"Round woven", patterned:"Vintage runner", soft:"Soft cloud" } as const;
export const roomMugs = { jade:"Jade", cream:"Cream", rose:"Rose", ink:"Ink blue", none:"No mug" } as const;

export const roomCollectibles = {
  none:{label:"No keepsake",icon:"",hint:"",medal:null},
  bookmark:{label:"Brass bookend",icon:"📗",hint:"Record your first study day.",medal:"first-session"},
  sundial:{label:"Little hourglass",icon:"⌛",hint:"Study on three days in one week.",medal:"three-days"},
  specimen:{label:"Specimen globe",icon:"🌍",hint:"Review your first saved mistake.",medal:"first-correction"},
  trophy:{label:"Paper trophy",icon:"🏆",hint:"Log five completed paper sessions.",medal:"paper-practice"},
  crystal:{label:"Amethyst crystal",icon:"💎",hint:"Study on ten different days.",medal:"growing-roots"},
  telescope:{label:"Stargazer telescope",icon:"🔭",hint:"Study on twenty-one different days.",medal:"steady-growth"},
} as const;
export type RoomCollectible = keyof typeof roomCollectibles;
export function collectibleUnlocked(id: RoomCollectible, medals: StudyRewardLedger["medals"]):boolean {
  const medal=roomCollectibles[id].medal;
  return medal===null || Boolean(medals[medal]);
}

export type RoomDecor = {
  style: keyof typeof roomStyles;
  window: keyof typeof roomWindows;
  plant: keyof typeof roomPlants;
  shelf: keyof typeof roomShelves;
  lamp: boolean;
  clock: boolean;
  light: keyof typeof roomLighting;
  desk: keyof typeof deskFinishes;
  curtains: keyof typeof windowFinishes;
  item: keyof typeof deskItems;
  rug: keyof typeof roomRugs;
  mug: keyof typeof roomMugs;
  collectible: RoomCollectible;
  sound: keyof typeof roomSounds;
  volume: number;
};
export type RoomPreferences = RoomDecor & {
  task: string;
  planId: string;
  subjectKey: string;
  breakEvery: 0|20|30|45|60;
};
export const defaultDecor: RoomDecor = {
  style: "sage", window: "forest", plant: "fern", shelf: "books", lamp:true, clock:true,
  light:"warm", desk:"matching", curtains:"linen", item:"notebook", rug:"none", mug:"jade", collectible:"none",
  sound:"rain", volume:35,
};
export const defaultRoom: RoomPreferences = {...defaultDecor,task:"",planId:"",subjectKey:"",breakEvery:0};
function known<T extends object>(options: T, value: unknown, fallback: keyof T): keyof T {
  return typeof value === "string" && Object.hasOwn(options, value) ? value as keyof T : fallback;
}
function cleanText(value: unknown, max: number) {
  return typeof value === "string" ? value.replace(/[\p{Cc}\p{Cf}]/gu, "").slice(0, max) : "";
}
function object(value:unknown):Record<string,unknown> {
  return value && typeof value==="object" && !Array.isArray(value)?value as Record<string,unknown>:{};
}
export function roomDecor(value: unknown): RoomDecor {
  const data=object(value);
  return {
    style: known(roomStyles,data.style,defaultDecor.style),
    window: known(roomWindows,data.window,defaultDecor.window),
    plant: known(roomPlants,data.plant,defaultDecor.plant),
    shelf: known(roomShelves,data.shelf,defaultDecor.shelf),
    lamp: typeof data.lamp==="boolean"?data.lamp:defaultDecor.lamp,
    clock: typeof data.clock==="boolean"?data.clock:defaultDecor.clock,
    light:known(roomLighting,data.light,defaultDecor.light),
    desk:known(deskFinishes,data.desk,defaultDecor.desk),
    curtains:known(windowFinishes,data.curtains,defaultDecor.curtains),
    item:known(deskItems,data.item,defaultDecor.item),
    rug:known(roomRugs,data.rug,defaultDecor.rug),
    mug:known(roomMugs,data.mug,defaultDecor.mug),
    collectible:known(roomCollectibles,data.collectible,defaultDecor.collectible),
    sound:known(roomSounds,data.sound,defaultDecor.sound),
    volume:typeof data.volume==="number"&&Number.isFinite(data.volume)?Math.round(Math.min(100,Math.max(0,data.volume))):defaultDecor.volume,
  };
}
export function parseRoom(raw: string | null): RoomPreferences {
  try {
    if (!raw || raw.length > 5000) return defaultRoom;
    const parsed=JSON.parse(raw);
    if (!parsed||typeof parsed!=="object"||Array.isArray(parsed))return defaultRoom;
    const data=object(parsed);
    return {
      ...roomDecor(parsed),
      task:cleanText(data.task,140),
      planId:typeof data.planId==="string"&&/^[\w-]{1,128}$/.test(data.planId)?data.planId:"",
      subjectKey:typeof data.subjectKey==="string"&&/^(?:\/[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+|custom:[a-z0-9-]{1,60})$/.test(data.subjectKey)?data.subjectKey:"",
      breakEvery:([0,20,30,45,60] as const).find(n=>n===data.breakEvery)??0,
    };
  } catch {return defaultRoom;}
}
export const roomStorageKey=(owner:string)=>"elevateu:study-room:v1:"+encodeURIComponent(owner);
export const presetStorageKey=(owner:string)=>"elevateu:room-presets:v1:"+encodeURIComponent(owner);
export type RoomPreset={id:string;name:string;decor:RoomDecor};
export const MAX_ROOM_PRESETS=12;
export const starterPresets:readonly RoomPreset[]=[
  {id:"starter-woodland",name:"Woodland retreat",decor:{...defaultDecor,rug:"round",desk:"oak",plant:"monstera",sound:"breeze"}},
  {id:"starter-midnight",name:"Midnight library",decor:{...defaultDecor,style:"midnight",window:"stars",light:"dim",desk:"walnut",shelf:"books",rug:"patterned",sound:"noise",mug:"cream"}},
  {id:"starter-coast",name:"Seaside afternoon",decor:{...defaultDecor,style:"marine",window:"coast",desk:"ivory",curtains:"open",plant:"bonsai",shelf:"keepsakes",rug:"soft",sound:"waves"}},
  {id:"starter-campus",name:"Old campus",decor:{...defaultDecor,style:"academia",window:"rain",shelf:"science",desk:"walnut",light:"warm",curtains:"velvet",rug:"patterned",mug:"ink",sound:"fireplace"}},
  {id:"starter-sunrise",name:"Morning light",decor:{...defaultDecor,style:"linen",window:"sunrise",light:"white",desk:"oak",shelf:"tea",plant:"lavender",rug:"round",sound:"stream"}},
  {id:"starter-lavender",name:"Lavender skies",decor:{...defaultDecor,style:"lavender",window:"city",light:"cool",desk:"ivory",plant:"blossoms",shelf:"music",rug:"soft",sound:"pink"}},
];
export function parseRoomPresets(raw:string|null):RoomPreset[]{
  if(!raw||raw.length>30_000)return [];
  try {
    const data:unknown=JSON.parse(raw);
    if(!Array.isArray(data))return [];
    const seen=new Set<string>(),presets:RoomPreset[]=[];
    for(const row of data) {
      const value=object(row),id=value.id,name=cleanText(value.name,40).trim();
      if(typeof id!=="string"||!/^room-[\w-]{1,100}$/.test(id)||!name||seen.has(id))continue;
      seen.add(id);presets.push({id,name,decor:roomDecor(value.decor)});
      if(presets.length>=MAX_ROOM_PRESETS)break;
    }
    return presets;
  }catch{return [];}
}
export function applyRoomPreset(room:RoomPreferences,preset:RoomPreset,medals:StudyRewardLedger["medals"]):RoomPreferences {
  const decor=roomDecor(preset.decor);
  if(!collectibleUnlocked(decor.collectible,medals)) decor.collectible="none";
  // Replacing appearance/sound never touches the current goal, subject or break preference.
  return {...room,...decor};
}
export function roomPlanChoices(entries: readonly PlannerEntry[], now: Date) {
  const today = dateKey(now);
  return entries.filter(entry => entry.date >= today && entry.status !== "done" && entry.status !== "skipped" && entry.status !== "moved")
    .sort((a,b) => (a.date + a.time).localeCompare(b.date + b.time));
}
/** Gentle on-page reminder only after measured active focus, not wall time.
 * Acknowledging doesn't pause, change timer or create any study records. */
export function roomBreakReminder(elapsed:number,every:RoomPreferences["breakEvery"],acknowledged:number) {
  if(!every||!Number.isFinite(elapsed)||elapsed<0)return 0;
  const milestone=Math.floor(elapsed/(every*60_000));
  return milestone>acknowledged?milestone:0;
}
