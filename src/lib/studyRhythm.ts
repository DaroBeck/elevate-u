import { dayKey, type HubActivity } from "./hubActivity";

export const rhythmStorageKey=(owner:string)=>"elevateu:study-rhythm:v1:"+encodeURIComponent(owner);
export type RhythmSource="manual"|"focus"|"recall";
export type RhythmSchedule={kind:"days";days:number[]}|{kind:"flex";target:number};
export type RhythmHabit={id:string;label:string;source:RhythmSource;amount:number;schedule:RhythmSchedule;created:string;activeFrom:string;archived:boolean};
export type RhythmDraft=Pick<RhythmHabit,"label"|"source"|"amount"|"schedule">;
export const readinessOptions=[
  {id:"light",label:"A gentle day",icon:"🌿",prompt:"Choose a small win or take the time you need to rest."},
  {id:"steady",label:"Steady pace",icon:"☀️",prompt:"Choose one clear goal, then take a short break."},
  {id:"stretch",label:"Ready for a challenge",icon:"✨",prompt:"Try a focused study block or a practice question at your pace."},
] as const;
export type Readiness=typeof readinessOptions[number]["id"];
export const trails=[
  {id:"woodland",name:"Woodland walk",icon:"🌳",tone:"#789f7f",stops:[
    {name:"Fern gate",icon:"🌿",story:"A tiny path appeared between the ferns. There is always room for another small step."},
    {name:"Moss bridge",icon:"🪵",story:"The stepping stones were uneven, but each one took your companion a little further."},
    {name:"Foxglove clearing",icon:"🌷",story:"A patch of flowers was growing in the shade. Good things can happen quietly."},
    {name:"Oak lookout",icon:"🌳",story:"From the old oak, the whole path looked smaller. Look how those little steps added up."},
  ]},
  {id:"lakeside",name:"Lakeside trail",icon:"🏞️",tone:"#6f9eaa",stops:[
    {name:"Pebble beach",icon:"🪨",story:"Your companion found a smooth pebble and paused to look at the water."},
    {name:"Reed garden",icon:"🌾",story:"The reeds swayed with the current. There is more than one way to reach a goal."},
    {name:"Moon shell shore",icon:"🐚",story:"A shell caught the evening light. Take a moment to enjoy something you learned."},
    {name:"Still water",icon:"🦢",story:"The water was calm at sunset. Rest is part of the journey, too."},
  ]},
  {id:"library",name:"Secret library",icon:"📚",tone:"#b59776",stops:[
    {name:"The little bookshop",icon:"📖",story:"Pages and pages of new ideas. Pick just one to be curious about."},
    {name:"Reading nook",icon:"🪑",story:"A soft seat waited beside the window. A quiet few minutes can be enough."},
    {name:"Puzzle shelf",icon:"🧩",story:"A missing piece made a picture clearer. Every corrected mistake is a useful clue."},
    {name:"Archive tower",icon:"🏛️",story:"Your companion found a whole shelf of discoveries, collected one by one."},
  ]},
  {id:"highlands",name:"Highland skies",icon:"⛰️",tone:"#8b95be",stops:[
    {name:"Cloud meadow",icon:"☁️",story:"The clouds drifted slowly above the hills. Nobody needs to race."},
    {name:"The mountain pass",icon:"⛰️",story:"The trail bent around a steep slope. Find the route that works for you."},
    {name:"First stars",icon:"⭐",story:"The sky grew brighter as the evening darkened. Your effort matters even on hard days."},
    {name:"Aurora crest",icon:"🌌",story:"Ribbons of light covered the sky. What a beautiful place to stop and look back."},
  ]},
] as const;
export type TrailId=typeof trails[number]["id"];
export const rhythmShop=[
  {id:"teapot",name:"Little tea set",icon:"🫖",slot:"table",price:1,description:"A cup of comfort for a quiet afternoon."},
  {id:"vase",name:"Wildflower vase",icon:"💐",slot:"table",price:2,description:"Fresh flowers, right by your companion."},
  {id:"bookstack",name:"Favourite books",icon:"📚",slot:"table",price:3,description:"A little stack for your next discovery."},
  {id:"lantern",name:"Reading lantern",icon:"🏮",slot:"sky",price:2,description:"A warm light for your favourite study nook."},
  {id:"bunting",name:"Pastel bunting",icon:"🎏",slot:"sky",price:3,description:"A ribbon of cheerful colours."},
  {id:"stars",name:"Paper stars",icon:"✨",slot:"sky",price:4,description:"Little stars for the sky above your friend."},
  {id:"cushion",name:"Soft cushion",icon:"🛋️",slot:"ground",price:1,description:"A cosy spot to sit and take a break."},
  {id:"basket",name:"Picnic basket",icon:"🧺",slot:"ground",price:3,description:"A few little treats for the next adventure."},
  {id:"plant",name:"Potted fern",icon:"🪴",slot:"ground",price:4,description:"A cheerful plant that never needs watering."},
] as const;
export type ShopId=typeof rhythmShop[number]["id"];
export type ShopSlot=typeof rhythmShop[number]["slot"];
export type RhythmState={
  version:1; started:string|null; habits:RhythmHabit[]; checkoffs:Record<string,string[]>; rests:string[];
  readiness:Record<string,Readiness>; coinDays:string[];
  purchases:{id:ShopId;day:string}[]; decor:Partial<Record<ShopSlot,ShopId>>;
  adventures:{earned:string;claimed:string;trail:TrailId;stop:number}[];
};
export const EMPTY_RHYTHM:RhythmState={version:1,started:null,habits:[],checkoffs:{},rests:[],readiness:{},coinDays:[],purchases:[],decor:{},adventures:[]};
const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==="object"&&!Array.isArray(value);
export function rhythmDate(value:unknown):value is string {
  return typeof value==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&value>="1970-01-01"&&Number.isFinite(Date.parse(value+"T00:00:00Z"))&&new Date(value+"T00:00:00Z").toISOString().slice(0,10)===value;
}
const tidy=(value:unknown,max:number)=>typeof value==="string"?value.replace(/[\p{Cc}\p{Cf}]/gu," ").trim().replace(/\s+/g," ").slice(0,max):"";
const idOkay=(value:unknown):value is string=>typeof value==="string"&&/^[a-zA-Z0-9_-]{1,128}$/.test(value)&&!Object.hasOwn(Object.prototype,value);
function uniqueDays(value:unknown):string[] {return Array.isArray(value)?[...new Set(value.filter(rhythmDate))].sort():[];}
function cleanSchedule(value:unknown):RhythmSchedule|undefined {
  if(!record(value))return;
  if(value.kind==="flex"&&typeof value.target==="number"&&Number.isInteger(value.target)&&value.target>=1&&value.target<=7)return {kind:"flex",target:value.target};
  if(value.kind==="days"&&Array.isArray(value.days)){
    const days=[...new Set(value.days.filter((day):day is number=>typeof day==="number"&&Number.isInteger(day)&&day>=0&&day<=6))].sort();
    if(days.length&&days.length===new Set(value.days).size)return {kind:"days",days};
  }
}
function cleanDraft(value:unknown):RhythmDraft|undefined {
  if(!record(value))return;
  const {source}=value,label=tidy(value.label,72),schedule=cleanSchedule(value.schedule);
  if(!label||!schedule||!(source==="manual"||source==="focus"||source==="recall"))return;
  const amount=source==="manual"?1:value.amount;
  if(typeof amount!=="number"||!Number.isInteger(amount)||amount<1||amount>(source==="focus"?120:source==="recall"?200:1))return;
  return {label,schedule,source,amount};
}
function cleanHabit(value:unknown):RhythmHabit|undefined{
  const draft=cleanDraft(value);
  if(!draft||!record(value)||!idOkay(value.id)||!rhythmDate(value.created)||!rhythmDate(value.activeFrom)||value.activeFrom<value.created||typeof value.archived!=="boolean")return;
  return {...draft,id:value.id,created:value.created,activeFrom:value.activeFrom,archived:value.archived};
}
export function rhythmWeek(day:string){
  if(!rhythmDate(day))return [];
  const base=new Date(day+"T12:00:00");base.setDate(base.getDate()-(base.getDay()+6)%7);
  return Array.from({length:7},(_,index)=>{const date=new Date(base);date.setDate(date.getDate()+index);return dayKey(+date);});
}
function weekday(day:string){return new Date(day+"T12:00:00").getDay();}
export function habitDue(habit:RhythmHabit,day:string){
  return !habit.archived&&rhythmDate(day)&&day>=habit.activeFrom&&(habit.schedule.kind==="flex"||habit.schedule.days.includes(weekday(day)));
}
export function habitWeekProgress(state:RhythmState,habit:RhythmHabit,day:string){
  const days=rhythmWeek(day),done=days.filter(value=>(state.checkoffs[habit.id]??[]).includes(value));
  const goal=habit.schedule.kind==="flex"?habit.schedule.target:habit.schedule.days.length;
  // Completed dates were eligible under the schedule at the time of recording.
  // Editing a schedule must not retroactively take away this week’s checks.
  const count=done.length;
  return {days,done,count,goal};
}
export function addHabit(state:RhythmState,draft:RhythmDraft,id:string,day:string):RhythmState|undefined{
  const clean=cleanDraft(draft);
  if(!clean||!idOkay(id)||!rhythmDate(day)||state.habits.some(h=>h.id===id)||state.habits.filter(h=>!h.archived).length>=30)return;
  const habit:RhythmHabit={...clean,id,created:day,activeFrom:day,archived:false};
  return {...state,habits:[...state.habits,habit]};
}
export function editHabit(state:RhythmState,id:string,patch:Pick<RhythmDraft,"label"|"schedule">,day:string):RhythmState|undefined{
  const existing=state.habits.find(h=>h.id===id);
  if(!existing||existing.archived||!rhythmDate(day)||day<existing.activeFrom)return;
  const clean=cleanDraft({...existing,...patch});
  if(!clean)return;
  return {...state,habits:state.habits.map(h=>h.id===id?{...h,label:clean.label,schedule:clean.schedule,activeFrom:day}:h)};
}
export function archiveHabit(state:RhythmState,id:string,archived:boolean,day:string):RhythmState|undefined {
  const existing=state.habits.find(h=>h.id===id);
  if(!existing||!rhythmDate(day)||day<existing.activeFrom||existing.archived===archived)return;
  if(!archived&&state.habits.filter(h=>!h.archived).length>=30)return;
  return {...state,habits:state.habits.map(h=>h.id===id?{...h,archived,activeFrom:day}:h)};
}
export function toggleHabitCheck(state:RhythmState,id:string,day:string,today:string):RhythmState|undefined{
  const habit=state.habits.find(h=>h.id===id);
  if(!habit||habit.source!=="manual"||day!==today||!habitDue(habit,day))return;
  const history=state.checkoffs[id]??[];
  return {...state,checkoffs:{...state.checkoffs,[id]:history.includes(day)?history.filter(value=>value!==day):[...history,day].sort()}};
}
export function toggleRhythmRest(state:RhythmState,day:string){
  if(!rhythmDate(day))return state;
  return {...state,rests:state.rests.includes(day)?state.rests.filter(value=>value!==day):[...state.rests,day].sort()};
}
export function checkInRhythm(state:RhythmState,day:string,value:Readiness|undefined){
  if(!rhythmDate(day)||value!==undefined&&!readinessOptions.some(r=>r.id===value))return state;
  const readiness={...state.readiness};
  if(value===undefined)delete readiness[day];else readiness[day]=value;
  return {...state,readiness};
}
/** Timer records and marked questions are evidence. Separately entered manual
 * logs never count here, and duplicate/future records never add rewards. */
export function rhythmEvidence(rows:readonly HubActivity[],now:number){
  const days=new Map<string,{seconds:number;questions:number}>();
  const ids=new Set<string>();
  for(const row of rows){
    if(!row.id||ids.has(row.id)||row.id.startsWith("manual:")||!Number.isFinite(row.endedAt)||row.endedAt<=0||row.endedAt>now)continue;
    ids.add(row.id);
    const day=dayKey(row.endedAt),entry=days.get(day)??{seconds:0,questions:0};
    if(row.kind==="focus"||row.kind==="paper")entry.seconds+=Number.isInteger(row.seconds)&&row.seconds>=0&&row.seconds<=108_000?row.seconds:0;
    if(row.kind==="questions")entry.questions+=Number.isInteger(row.questions)&&row.questions!>0&&row.questions!<=500?row.questions!:0;
    days.set(day,entry);
  }
  return days;
}
export function accrueRhythm(state:RhythmState,rows:readonly HubActivity[],now:number):RhythmState{
  if(!Number.isFinite(now)||now<=0)return state;
  const today=dayKey(now),started=state.started??today;
  const evidence=rhythmEvidence(rows,now),coinDays=new Set(state.coinDays),checkoffs={...state.checkoffs};
  let changed=state.started!==started;
  for(const [day,data] of evidence){
    if(day>=started&&(data.seconds>=300||data.questions>0)&&!coinDays.has(day)){
      coinDays.add(day);changed=true;
    }
    for(const habit of state.habits){
      if(habit.source==="manual"||!habitDue(habit,day))continue;
      const complete=habit.source==="focus"?data.seconds>=habit.amount*60:data.questions>=habit.amount;
      if(complete&&!(checkoffs[habit.id]??[]).includes(day)){checkoffs[habit.id]=[...(checkoffs[habit.id]??[]),day].sort();changed=true;}
    }
  }
  return changed?{...state,started,coinDays:[...coinDays].sort(),checkoffs}:state;
}
export function coinBalance(state:RhythmState){
  const earned=new Set(state.coinDays).size,spent=state.purchases.reduce((sum,row)=>sum+(rhythmShop.find(item=>item.id===row.id)?.price??0),0);
  return {earned,spent,available:Math.max(0,earned-spent)};
}
export function buyRhythmDecor(state:RhythmState,id:ShopId,day:string):RhythmState|undefined{
  const item=rhythmShop.find(row=>row.id===id);
  if(!item||!rhythmDate(day)||state.purchases.some(row=>row.id===id)||coinBalance(state).available<item.price||state.coinDays.filter(value=>value<=day).length<coinBalance(state).spent+item.price)return;
  return {...state,purchases:[...state.purchases,{id,day}],decor:{...state.decor,[item.slot]:id}};
}
export function equipRhythmDecor(state:RhythmState,id:ShopId):RhythmState|undefined{
  const item=rhythmShop.find(row=>row.id===id);
  if(!item||!state.purchases.some(row=>row.id===id))return;
  const decor={...state.decor};
  if(decor[item.slot]===id)delete decor[item.slot];else decor[item.slot]=id;
  return {...state,decor};
}
export function adventureTickets(state:RhythmState){
  const spent=new Set(state.adventures.map(row=>row.earned));
  return [...new Set(state.coinDays)].filter(day=>!spent.has(day)).sort();
}
export function takeAdventure(state:RhythmState,trail:TrailId,today:string):RhythmState|undefined {
  const route=trails.find(row=>row.id===trail);
  const stop=state.adventures.filter(row=>row.trail===trail).length,earned=adventureTickets(state).find(day=>day<=today);
  if(!route||stop>=route.stops.length||!earned||!rhythmDate(today))return;
  return {...state,adventures:[...state.adventures,{earned,claimed:today,trail,stop}]};
}
/** Strict parse returns undefined for damaged storage so callers can retain it
 * instead of replacing it with a blank wallet or losing private checkoffs. */
export function parseRhythm(raw:string|null):RhythmState|undefined {
  if(raw===null)return EMPTY_RHYTHM;
  if(raw.length>3_000_000)return;
  try{
    const data:unknown=JSON.parse(raw);
    if(!record(data)||data.version!==1||(data.started!==null&&!rhythmDate(data.started))||!Array.isArray(data.habits)||!record(data.checkoffs)||!Array.isArray(data.rests)||!record(data.readiness)||!Array.isArray(data.coinDays)||!Array.isArray(data.purchases)||!record(data.decor)||!Array.isArray(data.adventures))return;
    const habits=data.habits.map(cleanHabit);
    if(habits.some(h=>h===undefined))return;
    const validHabits=habits as RhythmHabit[],idSet=new Set(validHabits.map(h=>h.id));
    if(idSet.size!==validHabits.length)return;
    const checkoffs:RhythmState["checkoffs"]={};
    for(const [id,value] of Object.entries(data.checkoffs)){
      const habit=validHabits.find(h=>h.id===id);
      if(!habit||!Array.isArray(value)||value.some(day=>!rhythmDate(day)||day<habit.created))return;
      checkoffs[id]=uniqueDays(value);
    }
    if(data.rests.some(day=>!rhythmDate(day))||data.coinDays.some(day=>!rhythmDate(day)||data.started===null||day<(data.started as string)))return;
    const coinDays=uniqueDays(data.coinDays);
    const readiness:RhythmState["readiness"]={};
    for(const [day,value] of Object.entries(data.readiness)){
      if(!rhythmDate(day)||!readinessOptions.some(r=>r.id===value))return;
      readiness[day]=value as Readiness;
    }
    const purchases:RhythmState["purchases"]=[];
    let spent=0;
    const purchased=new Set<ShopId>();
    for(const row of data.purchases){
      if(!record(row)||!rhythmDate(row.day))return;
      const item=rhythmShop.find(item=>item.id===row.id);
      if(!item||purchased.has(item.id)||spent+item.price>coinDays.filter(day=>day<=(row.day as string)).length)return;
      purchases.push({id:item.id,day:row.day});spent+=item.price;purchased.add(item.id);
    }
    const decor:RhythmState["decor"]={};
    for(const [slot,value] of Object.entries(data.decor)){
      const item=rhythmShop.find(item=>item.slot===slot&&item.id===value);
      if(!item||!purchased.has(item.id))return;
      decor[item.slot]=item.id;
    }
    const adventures:RhythmState["adventures"]=[],tickets=new Set<string>();
    for(const row of data.adventures){
      if(!record(row)||!rhythmDate(row.earned)||!rhythmDate(row.claimed)||row.claimed<row.earned||!coinDays.includes(row.earned)||tickets.has(row.earned))return;
      const trail=trails.find(trail=>trail.id===row.trail),stop=adventures.filter(item=>item.trail===row.trail).length;
      if(!trail||row.stop!==stop||stop>=trail.stops.length)return;
      adventures.push({earned:row.earned,claimed:row.claimed,trail:trail.id,stop});tickets.add(row.earned);
    }
    return {version:1,started:data.started,habits:validHabits,checkoffs,rests:uniqueDays(data.rests),readiness,coinDays,purchases,decor,adventures};
  }catch{return;}
}
