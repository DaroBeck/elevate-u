import { bankStorageKey, type BankStorage } from "./questionBankStorage";

export type Shortcut = { href: string; label: string };
export type ShortcutFilters = {
  topics: string[]; examLevel: string; schoolYear: string; spec: string; tier: string; paper: string;
  sitting: string; era: string; difficulties: string[]; bands: string[]; types: string[];
  formats: string[]; skillRules: Record<string, "only" | "exclude">; search: string;
  sort: string; show: string; hideRepeats: boolean;
};
const clean = (value: unknown, max=180): value is string => typeof value==="string" && value.length<=max && !/[\u0000-\u001f\u007f]/.test(value);
export function parseShortcutFilters(raw: string | null): ShortcutFilters | undefined {
  if (!raw || raw.length>6000) return;
  try {
    const f=JSON.parse(raw);
    if(!f || typeof f!=="object")return;
    const singles=["examLevel","schoolYear","spec","tier","paper","sitting","era","search","sort","show"] as const;
    if(singles.some(k=>!clean(f[k]))) return;
    const arrays=["topics","difficulties","bands","types","formats"] as const;
    if(arrays.some(k=>!Array.isArray(f[k])||f[k].length>250||f[k].some((x:unknown)=>!clean(x))))return;
    if(!["all","as-level","a-level"].includes(f.examLevel)||!["all","12","13"].includes(f.schoolYear)||
      !["parts","whole"].includes(f.show)||typeof f.hideRepeats!=="boolean"||!f.skillRules||typeof f.skillRules!=="object"||Array.isArray(f.skillRules)) return;
    const rules=Object.entries(f.skillRules);
    if(rules.length>30||rules.some(([k,v])=>!clean(k)||!["only","exclude"].includes(String(v))||["__proto__","constructor","prototype"].includes(k)))return;
    return {...Object.fromEntries(singles.map(k=>[k,f[k]])),...Object.fromEntries(arrays.map(k=>[k,[...new Set(f[k])]])),skillRules:Object.fromEntries(rules),hideRepeats:f.hideRepeats} as ShortcutFilters;
  }catch{return;}
}
const pathPattern=/^\/(?:gcse|igcse|o-level|as-level|a-level|ib|ap|level-2|level-3|national-5|higher|advanced-higher|btecs|t-levels)\/[a-z0-9-]+\/[a-z0-9-]+(?:\/(?:past-papers|question-bank|learning-checklist|topic-frequency|blurt-mode|revision-notes|topic-practice|flashcards|mindmaps|mock-papers|full-course|subject-mastery|course-overview|specification|grade-boundaries))?$/;
const contextKeys=new Set(["tier","format","specCode","topic","topicId","item","focusPaper","paper","session","examLevel","spec","group","progress","saved","shortcutFilters"]);
export function parseShortcutHref(href:unknown): string|undefined {
  if(typeof href!=="string"||href.length>9000||!href.startsWith("/")||href.startsWith("//")||/[\\\u0000-\u001f\u007f]/.test(href))return;
  try{
    const u=new URL(href,"https://elevateu.invalid");
    if(u.origin!=="https://elevateu.invalid"||!pathPattern.test(u.pathname)||u.hash)return;
    for(const [key,value] of u.searchParams){
      if(!contextKeys.has(key)||u.searchParams.getAll(key).length!==1)return;
      if(key==="shortcutFilters"){
        if(!u.pathname.endsWith("/question-bank")||!parseShortcutFilters(value))return;
      }else if(!clean(value,1400))return;
      if(key==="progress"&&!["all","marked","unmarked","retry"].includes(value))return;
      if(key==="saved"&&value!=="1")return;
    }
    return u.pathname+u.search;
  }catch{return;}
}
export const shortcutStorageKey=(owner:string)=>bankStorageKey(owner,"revision-shortcuts");
export function readShortcuts(storage:BankStorage,owner:string):Shortcut[]{
  try {
    const items=JSON.parse(storage.getItem(shortcutStorageKey(owner))??"[]");
    return Array.isArray(items)?items.flatMap(item=>{
      const href=parseShortcutHref(item?.href);
      return href&&clean(item?.label,230)&&item.label.trim()?[{href,label:item.label.trim()}]:[];
    }):[];
  }catch{return [];}
}
export function toggleShortcut(storage:BankStorage,owner:string,item:Shortcut):boolean{
  const href=parseShortcutHref(item.href);
  if(!owner||!href||!clean(item.label,230)||!item.label.trim())return false;
  try{
    const current=readShortcuts(storage,owner);
    const next=current.some(x=>x.href===href)?current.filter(x=>x.href!==href):[{href,label:item.label.trim()},...current];
    storage.setItem(shortcutStorageKey(owner),JSON.stringify(next));return true;
  }catch{return false;}
}
