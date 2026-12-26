"use client";

import { useCallback, useSyncExternalStore } from "react";
import { defaultRoom, parseRoom, roomStorageKey, type RoomPreferences, parseRoomPresets, presetStorageKey, roomDecor, MAX_ROOM_PRESETS, type RoomDecor, type RoomPreset } from "@/lib/studyRoom";

const changed = "elevateu:study-room-change";
const cache = new Map<string, { raw: string | null; value: RoomPreferences }>();
function subscribe(callback: () => void) {
  const update = (e: StorageEvent) => { if (!e.key || (e.key.startsWith("elevateu:study-room:v1:") || e.key.startsWith("elevateu:room-presets:v1:"))) callback(); };
  window.addEventListener("storage", update);
  window.addEventListener(changed, callback);
  return () => {window.removeEventListener("storage", update); window.removeEventListener(changed, callback);};
}
function read(owner: string) {
  const key = roomStorageKey(owner);
  try {
    const raw = localStorage.getItem(key);
    const known = cache.get(key);
    if (known && known.raw === raw) return known.value;
    const value = parseRoom(raw);
    cache.set(key, {raw, value});
    return value;
  } catch {return defaultRoom;}
}
export function useRoomPreferences(owner: string) {
  const preferences = useSyncExternalStore(subscribe, useCallback(() => read(owner), [owner]), () => defaultRoom);
  const update = (patch: Partial<RoomPreferences>) => {
    const value = parseRoom(JSON.stringify({...read(owner), ...patch}));
    const key = roomStorageKey(owner);
    try {
      const raw = JSON.stringify(value);
      localStorage.setItem(key, raw);
      cache.set(key,{raw,value});
      window.dispatchEvent(new Event(changed));
      return true;
    } catch {return false;}
  };
  return {preferences, update};
}

const emptyPresets: RoomPreset[]=[];
const presetCache=new Map<string,{raw:string|null;value:RoomPreset[]}>();
function readPresets(owner:string):RoomPreset[] {
  const key=presetStorageKey(owner);
  try{
    const raw=localStorage.getItem(key),cached=presetCache.get(key);
    if(cached&&cached.raw===raw)return cached.value;
    const value=parseRoomPresets(raw);presetCache.set(key,{raw,value});return value;
  }catch{return emptyPresets;}
}
export function useRoomPresets(owner:string) {
  const presets=useSyncExternalStore(subscribe,useCallback(()=>readPresets(owner),[owner]),()=>emptyPresets);
  function change(update:(current:RoomPreset[])=>RoomPreset[]) {
    const current=readPresets(owner),next=update(current);
    if(next===current)return false;
    try {
      const key=presetStorageKey(owner),raw=JSON.stringify(next),value=parseRoomPresets(raw);
      localStorage.setItem(key,JSON.stringify(value));presetCache.set(key,{raw:JSON.stringify(value),value});
      window.dispatchEvent(new Event(changed));return true;
    }catch{return false;}
  }
  return {
    presets,
    save(name:string,decor:RoomDecor) {
      name=name.trim().slice(0,40);
      if(!name)return false;
      return change(current=>{
        if(current.length>=MAX_ROOM_PRESETS)return current;
        return [...current,{id:"room-"+(crypto.randomUUID?.()??Date.now().toString(36)+"-"+Math.random().toString(36).slice(2)),name,decor:roomDecor(decor)}];
      });
    },
    rename(id:string,name:string) {
      name=name.trim().slice(0,40);
      if(!name)return false;
      return change(current=>current.some(p=>p.id===id)?current.map(p=>p.id===id?{...p,name}:p):current);
    },
    remove(id:string){return change(current=>current.some(p=>p.id===id)?current.filter(p=>p.id!==id):current);},
  };
}
