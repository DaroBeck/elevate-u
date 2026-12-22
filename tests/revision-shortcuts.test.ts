import test from "node:test";
import assert from "node:assert/strict";
import { parseShortcutHref, parseShortcutFilters, toggleShortcut, readShortcuts, type ShortcutFilters } from "../src/lib/revisionShortcuts";
import type { BankStorage } from "../src/lib/questionBankStorage";
const filters:ShortcutFilters={topics:["mechanics:forces"],examLevel:"a-level",schoolYear:"13",spec:"current",tier:"all",paper:"all",sitting:"June 2024",era:"current",difficulties:["core"],bands:[],types:[],formats:[],skillRules:{calculation:"only"},search:"force",sort:"newest",show:"parts",hideRepeats:true};
const href="/a-level/further-mathematics/ocr-b/question-bank?"+new URLSearchParams({shortcutFilters:JSON.stringify(filters),progress:"unmarked"});
test("restores an exact course plus filters without storing scores or working",()=>{
  assert.equal(parseShortcutHref(href),href);
  assert.deepEqual(parseShortcutFilters(new URL(href,"https://x.test").searchParams.get("shortcutFilters")),filters);
});
test("rejects external or malformed URLs, unrecognised parameters, and bad filters",()=>{
  for(const s of ["//evil.example", "https://evil.example", "/gcse/biology/aqa/redirect", "/gcse/biology/aqa?next=https://evil.example", "/gcse/biology/aqa/question-bank?shortcutFilters=%7B%7D", "/gcse/biology/aqa/question-bank?progress=all&progress=unmarked"]) assert.equal(parseShortcutHref(s),undefined);
  assert.equal(parseShortcutHref("/national-5/biology/sqa/past-papers"),"/national-5/biology/sqa/past-papers");
});
test("account-specific pins can be removed without touching other accounts",()=>{
  const map=new Map<string,string>();
  const storage:BankStorage={get length(){return map.size;},key:i=>[...map.keys()][i]??null,getItem:k=>map.get(k)??null,setItem:(k,v)=>{map.set(k,v);},removeItem:k=>{map.delete(k);}};
  const item={href,label:"MEI FM · Mechanics · Unattempted"};
  assert.ok(toggleShortcut(storage,"alice",item));assert.deepEqual(readShortcuts(storage,"alice"),[item]);assert.deepEqual(readShortcuts(storage,"bob"),[]);
  assert.ok(toggleShortcut(storage,"bob",item));assert.ok(toggleShortcut(storage,"alice",item));assert.deepEqual(readShortcuts(storage,"alice"),[]);assert.deepEqual(readShortcuts(storage,"bob"),[item]);
});
