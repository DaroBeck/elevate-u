"use client";

import { useEffect, useState } from "react";
import type { BankTopicData } from "@/lib/questionBankRoutes";

const loaded = new Map<string, Promise<BankTopicData | undefined>>();
function load(path: string) {
  if (!loaded.has(path)) loaded.set(path, fetch(`/api/question-bank/topics?course=${encodeURIComponent(path)}`)
    .then(r => r.ok ? r.json() as Promise<BankTopicData> : undefined).catch(() => { loaded.delete(path); return undefined; }));
  return loaded.get(path)!;
}

/** Each course's question → topic map (fetched once per page, only for the courses given). */
export function useBankTopicData(paths: readonly string[]) {
  const [data, setData] = useState<Record<string, BankTopicData>>({});
  const key = [...paths].sort().join(",");
  useEffect(() => {
    let live = true;
    for (const path of key ? key.split(",") : []) void load(path).then(d => { if (live && d) setData(old => old[path] ? old : { ...old, [path]: d }); });
    return () => { live = false; };
  }, [key]);
  return data;
}
