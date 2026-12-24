import { updateNotebookNote, type NotebookState } from "./notebook";
import { rateNotebookRecall, type NotebookRecallCard } from "./notebookRecall";
import { notebookNoteCourses } from "./notebookSubjectShelves";

export const arcadeModes = [
  { id:"memory", title:"Memory pairs", description:"Match each question to its own answer.", icon:"▦", minimum:2 },
  { id:"matching", title:"Definition match", description:"Pick the definition that belongs to your question.", icon:"◈", minimum:2 },
  { id:"sorting", title:"Sorting studio", description:"Group explicitly categorised cards or arrange a sequence you wrote.", icon:"≡", minimum:1 },
  { id:"missing", title:"Missing words", description:"Complete a sentence from your own flashcard answers.", icon:"✎", minimum:1 },
  { id:"labels", title:"Label lab", description:"Name a structure from your own clue or diagram.", icon:"◎", minimum:1 },
  { id:"reverse", title:"Reverse challenge", description:"Start from the answer and recover the original question.", icon:"⇄", minimum:2 },
  { id:"self", title:"Recall journal", description:"Write or think of your answer, reveal the card, then check your own wording.", icon:"✷", minimum:1 },
] as const;
export type ArcadeMode=typeof arcadeModes[number]["id"];
export type ArcadeDifficulty="relaxed"|"standard"|"stretch";
export type ArcadeCard={key:string;noteId:string;noteTitle:string;courses:string[];card:NotebookRecallCard};
export type ArcadeQuestion={key:string;source:ArcadeCard;kind:"choice"|"word"|"category"|"sequence"|"label"|"self";prompt:string;expected:string;options?:string[];ordered?:string[];originalAnswer:string};
export type ArcadeRoundPriority="shuffle"|"due"|"needs-recall";
export type ArcadeRoundOptions={priority?:ArcadeRoundPriority;now?:number;focusKeys?:ReadonlySet<string>};
export type ArcadeRound={mode:ArcadeMode;questions:ArcadeQuestion[];pairs?:{question:ArcadeCard;display:string}[];answers?:{key:string;display:string}[]};
const normalize=(text:string)=>text.normalize("NFKC").trim().replace(/\s+/gu," ").toLocaleLowerCase();
const normalizeWord=(text:string)=>normalize(text).replace(/^[\p{P}\s]+|[\p{P}\s]+$/gu,"");
export const arcadeAnswerMatches=(typed:string,expected:string)=>normalizeWord(typed)===normalizeWord(expected);
export const arcadeKey=(noteId:string,cardId:string)=>`${noteId}:${cardId}`;
export function arcadeCards(state:NotebookState):ArcadeCard[]{
  const cards:ArcadeCard[]=[];
  for(const note of state.notes){
    if(note.archivedAt!==null)continue;
    const section=state.sections.find(item=>item.id===note.sectionId);
    const courses=[...new Set([section?.coursePath,...notebookNoteCourses(note)].filter((value):value is string=>!!value))];
    for(const card of note.recall??[]){
      // Only source cards explicitly identified as original student writing.
      // Never derive questions by extracting protected course notes or attachments.
      if(card.personal!==true||card.suspended||!card.prompt.trim()||!card.answer.trim())continue;
      cards.push({key:arcadeKey(note.id,card.id),noteId:note.id,noteTitle:note.title,courses,card});
    }
  }
  return cards;
}
export function filterArcadeCards(cards:readonly ArcadeCard[],course:string,noteId:string,onlyDue:boolean,now:number){
  return cards.filter(item=>(course==="all"||(course==="general"?!item.courses.length:item.courses.includes(course)))&&(!noteId||noteId===item.noteId)&&(!onlyDue||item.card.dueAt<=now));
}
function shuffled<T>(items:readonly T[],random:()=>number):T[]{
  const out=[...items];for(let i=out.length-1;i>0;i--){const j=Math.max(0,Math.min(i,Math.floor(random()*(i+1))));[out[i],out[j]]=[out[j],out[i]];}return out;
}
function uniqueText(items:readonly string[]){const seen=new Set<string>();return items.filter(item=>{const key=normalize(item);if(seen.has(key))return false;seen.add(key);return true;});}
function uniqueCards(items:readonly ArcadeCard[]){
  const definitions=new Map<string,string>(),ambiguous=new Set<string>();
  for(const {card} of items){const p=normalize(card.prompt),a=normalize(card.answer);const existing=definitions.get(p);if(existing!==undefined&&existing!==a)ambiguous.add(p);else definitions.set(p,a);}
  const prompts=new Set<string>(),answers=new Set<string>();return items.filter(({card})=>{const p=normalize(card.prompt),a=normalize(card.answer);if(ambiguous.has(p)||prompts.has(p)||answers.has(a))return false;prompts.add(p);answers.add(a);return true;});
}
/** Explicit categorisation syntax only. No inferred categories from the subject or from loose text. */
function category(card:NotebookRecallCard){
  const term=/^(?:Category item|Sort):\s*(.{1,300})$/iu.exec(card.prompt.trim())?.[1]?.trim();
  const expected=/^Category:\s*(.{1,100})$/iu.exec(card.answer.trim())?.[1]?.trim();
  return term&&expected?{term,expected}:undefined;
}
/** An explicitly written ordered list, with numbered items in consecutive order. */
function sequence(card:NotebookRecallCard){
  const title=/^Order:\s*(.{1,300})$/iu.exec(card.prompt.trim())?.[1]?.trim();
  if(!title)return;
  const lines=card.answer.trim().split(/\r?\n/);
  if(lines.length<3||lines.length>8)return;
  const ordered=lines.map((line,i)=>{const match=/^\s*(\d+)[.)]\s+(.{1,180})$/u.exec(line);return match&&Number(match[1])===i+1?match[2].trim():"";});
  if(ordered.some(item=>!item)||uniqueText(ordered).length!==ordered.length)return;
  return {title,ordered};
}
function label(card:NotebookRecallCard){
  const clue=/^(?:Label|Diagram label):\s*(.{1,300})$/iu.exec(card.prompt.trim())?.[1]?.trim();
  // Labels are kept short and plainly student-authored; no generated images.
  const name=card.answer.trim();
  if(!clue||!name||name.length>90||/\r|\n/u.test(name))return;
  return {clue,name};
}
/** A clue must identify one answer; omit contradictory duplicate prompts in structured games. */
function unambiguous<T>(items:readonly T[],clue:(item:T)=>string,answer:(item:T)=>string){
  const answers=new Map<string,string>(),ambiguous=new Set<string>(),seen=new Set<string>();
  for(const item of items){const key=normalize(clue(item)),value=normalize(answer(item));const known=answers.get(key);if(known!==undefined&&known!==value)ambiguous.add(key);answers.set(key,value);}
  return items.filter(item=>{const key=normalize(clue(item));if(ambiguous.has(key)||seen.has(key))return false;seen.add(key);return true;});
}
function categoryCards(cards:readonly ArcadeCard[]){return unambiguous(cards.flatMap(source=>{const data=category(source.card);return data?[{source,...data}]:[];}),item=>item.term,item=>item.expected);}
function labelCards(cards:readonly ArcadeCard[]){return unambiguous(cards.flatMap(source=>{const data=label(source.card);return data?[{source,...data}]:[];}),item=>item.clue,item=>item.name);}
export function arcadeLabelSources(cards:readonly ArcadeCard[]){return labelCards(cards).map(item=>item.source);}
function sequenceCards(cards:readonly ArcadeCard[]){return unambiguous(cards.flatMap(source=>{const data=sequence(source.card);return data?[{source,...data}]:[];}),item=>item.title,item=>item.ordered.join(" → "));}
const stop=new Set("about above after again against also always among another around because before being below between both cannot could define description does during each either even every first from further have here into itself little many might more most much must never next only other over own same shall short since some such than that their them then there these they thing this those through under until upon very want were what when where which while will with within without would your".split(" "));
function wordChoices(text:string){
  if(text.length>500||text.length<16||!/\s/u.test(text))return [];
  const matches=[...text.matchAll(/\p{L}[\p{L}\p{M}-]{3,}/gu)];
  return matches.filter(word=>{const candidate=normalize(word[0]);return !stop.has(candidate)&&matches.filter(m=>normalize(m[0])===candidate).length===1;});
}
function cloze(card:NotebookRecallCard,random:()=>number){
  const choices=wordChoices(card.answer);if(!choices.length)return;
  const selected=choices[Math.max(0,Math.min(choices.length-1,Math.floor(random()*choices.length)))];
  const index=selected.index??0;
  return {prompt:card.answer.slice(0,index)+"_____"+card.answer.slice(index+selected[0].length),expected:selected[0]};
}
function simpleCards(cards:readonly ArcadeCard[]){return uniqueCards(cards.filter(item=>item.card.prompt.length<=300&&item.card.answer.length<=500&&!category(item.card)&&!sequence(item.card)&&!label(item.card)));}
function reverseCards(cards:readonly ArcadeCard[]){return simpleCards(unambiguous(cards,item=>item.card.answer,item=>item.card.prompt));}
export function arcadeAvailability(cards:readonly ArcadeCard[],mode:ArcadeMode){
  if(mode==="memory"||mode==="matching"||mode==="reverse"){const n=(mode==="reverse"?reverseCards(cards):simpleCards(cards)).length;return n>=2?n:0;}
  if(mode==="self")return unambiguous(cards,item=>item.card.prompt,item=>item.card.answer).length;
  if(mode==="missing")return cards.filter(item=>!category(item.card)&&!sequence(item.card)&&!label(item.card)&&wordChoices(item.card.answer).length).length;
  if(mode==="labels")return labelCards(cards).length;
  const categories=categoryCards(cards);
  return sequenceCards(cards).length+(uniqueText(categories.map(item=>item.expected)).length>=2?categories.length:0);
}
/** Prefer current review needs. The underlying deck and its review dates are never mutated. */
export function prioritizeArcadeCards(cards:readonly ArcadeCard[],priority:ArcadeRoundPriority,now:number){
  if(priority==="shuffle")return [...cards];
  const need=(item:ArcadeCard)=>item.card.lastRating==="again"?0:item.card.lastRating==="hard"?1:item.card.attempts===0?2:3;
  return [...cards].sort((a,b)=>{
    if(priority==="needs-recall")return need(a)-need(b)||Number(a.card.dueAt>now)-Number(b.card.dueAt>now)||a.card.dueAt-b.card.dueAt;
    return Number(a.card.dueAt>now)-Number(b.card.dueAt>now)||(a.card.dueAt<=now&&b.card.dueAt<=now?a.card.dueAt-b.card.dueAt:0);
  });
}
/** Select only missed cards whose original wording still exists; never replay a changed/deleted card. */
export function arcadeReplayKeys(questions:readonly ArcadeQuestion[],first:Readonly<Record<string,string>>,current:readonly ArcadeCard[]){
  const map=new Map(current.map(item=>[item.key,item]));
  return new Set(questions.filter(q=>{
    const existing=map.get(q.key)?.card,old=q.source.card;
    return first[q.key]==="missed"&&existing?.personal===true&&!existing.suspended&&existing.prompt===old.prompt&&existing.answer===old.answer&&existing.createdAt===old.createdAt;
  }).map(q=>q.key));
}
export function buildArcadeRound(cards:readonly ArcadeCard[],mode:ArcadeMode,difficulty:ArcadeDifficulty,size:number,random=Math.random,settings:ArcadeRoundOptions={}):ArcadeRound{
  const limit=Math.min(Math.max(1,Math.trunc(size)||1),mode==="memory"?8:12);
  const optionCount=difficulty==="relaxed"?2:difficulty==="stretch"?5:4;
  const questions:ArcadeQuestion[]=[];
  const sourceCards=prioritizeArcadeCards(shuffled(cards,random),settings.priority??"shuffle",settings.now??Date.now());
  const focused=(item:ArcadeCard)=>!settings.focusKeys||settings.focusKeys.has(item.key);
  if(mode==="self"){
    const items=unambiguous(sourceCards,item=>item.card.prompt,item=>item.card.answer).filter(focused).slice(0,limit);
    return {mode,questions:items.map(source=>({key:source.key,source,kind:"self",prompt:source.card.prompt,expected:source.card.answer,originalAnswer:source.card.answer}))};
  }
  if(mode==="memory"||mode==="matching"||mode==="reverse"){
    const options=mode==="reverse"?reverseCards(sourceCards):simpleCards(sourceCards);
    if(options.length<2)return {mode,questions};
    for(const source of options.filter(focused).slice(0,limit)){
      const reverse=mode==="reverse",expected=reverse?source.card.prompt:source.card.answer;
      const distractors=shuffled(options.filter(item=>item.key!==source.key).map(item=>reverse?item.card.prompt:item.card.answer),random).slice(0,optionCount-1);
      questions.push({key:source.key,source,kind:"choice",prompt:reverse?source.card.answer:source.card.prompt,expected,options:shuffled([expected,...distractors],random),originalAnswer:source.card.answer});
    }
    if(mode==="memory"&&questions.length>=2)return {mode,questions,pairs:shuffled(questions.map(q=>({question:q.source,display:q.prompt})),random),answers:shuffled(questions.map(q=>({key:q.key,display:q.expected})),random)};
    return {mode,questions:mode==="memory"?[]:questions};
  }
  const catCards=categoryCards(sourceCards), seqCards=sequenceCards(sourceCards), labelledCards=labelCards(sourceCards);
  const categoriesByKey=new Map(catCards.map(item=>[item.source.key,item]));
  const sequencesByKey=new Map(seqCards.map(item=>[item.source.key,item]));
  const labelsByKey=new Map(labelledCards.map(item=>[item.source.key,item]));
  const cats=uniqueText(catCards.map(item=>item.expected));
  const labels=uniqueText(labelledCards.map(item=>item.name));
  for(const source of sourceCards){
    if(questions.length>=limit)break;
    if(!focused(source))continue;
    const card=source.card;
    if(mode==="sorting"){
      const cat=categoriesByKey.get(source.key),order=sequencesByKey.get(source.key);
      if(order){let options=shuffled(order.ordered,random);if(options.every((item,i)=>item===order.ordered[i]))options=[...options.slice(1),options[0]];
        questions.push({key:source.key,source,kind:"sequence",prompt:order.title,expected:order.ordered.join(" → "),ordered:order.ordered,options,originalAnswer:card.answer});}
      else if(cat&&cats.length>=2){const other=shuffled(cats.filter(item=>normalize(item)!==normalize(cat.expected)),random).slice(0,optionCount-1);questions.push({key:source.key,source,kind:"category",prompt:cat.term,expected:cat.expected,options:shuffled([cat.expected,...other],random),originalAnswer:card.answer});}
    }else if(mode==="missing"&&!category(card)&&!sequence(card)&&!label(card)){
      const item=cloze(card,random);if(item)questions.push({key:source.key,source,kind:"word",prompt:item.prompt,expected:item.expected,originalAnswer:card.answer});
    }else if(mode==="labels"){
      const data=labelsByKey.get(source.key);if(!data)continue;
      const other=shuffled(labels.filter(item=>normalize(item)!==normalize(data.name)),random).slice(0,optionCount-1);
      questions.push({key:source.key,source,kind:"label",prompt:data.clue,expected:data.name,options:difficulty!=="stretch"&&other.length?shuffled([data.name,...other],random):undefined,originalAnswer:card.answer});
    }
  }
  return {mode,questions};
}

/** Schedule a missed original card once, without duplicating or overwriting a changed card. */
export function scheduleArcadeMiss(state:NotebookState,source:ArcadeCard,when:number):{state:NotebookState;status:"scheduled"|"changed"}{
  const note=state.notes.find(item=>item.id===source.noteId&&item.archivedAt===null);
  const card=note?.recall?.find(item=>item.id===source.card.id);
  if(!note||!card||card.personal!==true||card.suspended||card.prompt!==source.card.prompt||card.answer!==source.card.answer||card.createdAt!==source.card.createdAt||card.attempts!==source.card.attempts||card.dueAt!==source.card.dueAt||card.lastReviewedAt!==source.card.lastReviewedAt)return {state,status:"changed"};
  const rated=rateNotebookRecall(card,"again",when);
  // A card already overdue remains due immediately rather than being deferred by a game.
  const dueAt=Math.min(rated.dueAt,card.dueAt);
  const updated={...rated,dueAt};
  return {state:updateNotebookNote(state,note.id,{recall:note.recall?.map(item=>item.id===card.id?updated:item)},when),status:"scheduled"};
}
