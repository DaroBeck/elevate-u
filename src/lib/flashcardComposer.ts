import {addNotebookRecall, cleanCardTags, notebookAnswerLimit, notebookPromptLimit, notebookRecallLimit, type NotebookRecallCard} from "./notebookRecall";
import {initialFlashcardSchedule,type FlashcardProfile} from "./flashcardScheduler";
export type FlashcardDraft={prompt:string;answer:string};
export type FlashcardKind="basic"|"bidirectional"|"cloze";
const clean=(s:string)=>s.trim().replace(/\u0000/gu,"");
function pair(prompt:string,answer:string):FlashcardDraft|undefined{
  const a=clean(prompt),b=clean(answer);
  return a&&b&&a.length<=notebookPromptLimit&&b.length<=notebookAnswerLimit?{prompt:a,answer:b}:undefined;
}
/** Multiple masks with the same c-number are hidden together. Other masks
 * remain visible. All answers are student-authored; no generation or protected
 * source extraction is performed. */
export function clozeDrafts(input:string):FlashcardDraft[]{
  const source=clean(input);
  if(!source||source.length>4000)return [];
  const pattern=/\{\{c([1-9]\d?)::([^{}:]+?)(?:::(\S[^{}]*?))?\}\}/gu;
  const tokens=[...source.matchAll(pattern)];
  if(!tokens.length||source.replace(pattern,"").includes("{{")||source.replace(pattern,"").includes("}}"))return [];
  if(tokens.some(m=>!clean(m[2])||m[3]&&clean(m[3]).length>80))return [];
  const ids=[...new Set(tokens.map(m=>Number(m[1])))].sort((a,b)=>a-b);
  return ids.flatMap(id=>{
    const prompt=source.replace(pattern,(_,n,text,hint)=>Number(n)===id?hint?"["+clean(hint)+"]":"[…]":clean(text));
    const answer=tokens.filter(m=>Number(m[1])===id).map(m=>clean(m[2])).join(" · ");
    const p=pair(prompt,answer);
    return p?[p]:[];
  });
}
export function buildCardDrafts(kind:FlashcardKind,front:string,back=""){
  if(kind==="cloze")return clozeDrafts(front);
  const forward=pair(front,back);
  if(!forward)return [];
  if(kind==="basic")return [forward];
  const reverse=pair(back,front);
  return reverse&&!(reverse.prompt===forward.prompt&&reverse.answer===forward.answer)?[forward,reverse]:[];
}
/** Supports direct questions, reverse pairs, two-way pairs and cloze syntax.
 * Reject malformed or oversized rows rather than silently truncating a card. */
export function parseFlashcardDrafts(input:string){
  const drafts:FlashcardDraft[]=[];let skipped=0;
  for(const line of input.slice(0,80_000).split(/\r?\n/u)){
    const text=clean(line);if(!text)continue;
    let items:FlashcardDraft[];
    if(text.includes("{{c"))items=clozeDrafts(text);
    else{
      const match=/^(.+?)\s+(::|==|>>|<<|<>)\s+(.+)$/u.exec(text);
      const tab=match?undefined:/^([^\t]+)\t([^\t]+)$/u.exec(text);
      if(match)items=match[2]==="<>"?buildCardDrafts("bidirectional",match[1],match[3]):match[2]==="<<"?buildCardDrafts("basic",match[3],match[1]):buildCardDrafts("basic",match[1],match[3]);
      else if(tab)items=buildCardDrafts("basic",tab[1],tab[2]);
      else items=[];
    }
    if(!items.length||drafts.length+items.length>notebookRecallLimit){skipped++;continue;}
    drafts.push(...items);
  }
  return {drafts,skipped};
}
export function appendFlashcardDrafts(existing:NotebookRecallCard[],drafts:readonly FlashcardDraft[],options:{profile:FlashcardProfile;tags:string[];personal:boolean},now=Date.now()){
  let cards=existing,added=0,skipped=0;
  const tags=cleanCardTags(options.tags);
  for(const draft of drafts){
    const checked=pair(draft.prompt,draft.answer);
    if(!checked){skipped++;continue;}
    const next=addNotebookRecall(cards,checked.prompt,checked.answer,now);
    if(!next.card){skipped++;continue;}
    const enhanced:NotebookRecallCard={...next.card,schedule:initialFlashcardSchedule(options.profile),...(tags.length&&{tags}),...(options.personal&&{personal:true})};
    cards=[...cards,enhanced];added++;
  }
  return {cards,added,skipped};
}
