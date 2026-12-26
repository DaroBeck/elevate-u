/** A transparent, bounded learning-step + adaptive interval scheduler.
 * This is ElevateU's own SM-2-inspired heuristic, not FSRS, and makes no
 * individual memory-retention prediction. All times are elapsed durations. */
export const flashcardProfiles={
  steady:{label:"Steady",steps:[1,10],relearn:10,graduate:1,easy:4,multiplier:1,maxInterval:365},
  gentle:{label:"Light workload",steps:[3,20],relearn:15,graduate:2,easy:5,multiplier:1.2,maxInterval:365},
  intensive:{label:"Closer review",steps:[1,5],relearn:5,graduate:1,easy:3,multiplier:.8,maxInterval:120},
} as const;
export type FlashcardProfile=keyof typeof flashcardProfiles;
export type FlashcardRating="again"|"hard"|"remembered"|"easy";
export type FlashcardPhase="new"|"learning"|"review"|"relearning";
export type FlashcardReviewEvent={at:number;rating:FlashcardRating;dueAt:number;phase:FlashcardPhase};
export type FlashcardSchedule={
  profile:FlashcardProfile;phase:FlashcardPhase;learningStep:number;
  intervalDays:number;ease:number;lapses:number;history:FlashcardReviewEvent[];
};
const minute=60_000, DAY=86_400_000, lastDate=253_402_300_799_999;
const phases:readonly FlashcardPhase[]=["new","learning","review","relearning"];
export const validFlashcardRating=(v:unknown):v is FlashcardRating=>v==="again"||v==="hard"||v==="remembered"||v==="easy";
export const validProfile=(v:unknown):v is FlashcardProfile=>typeof v==="string"&&Object.hasOwn(flashcardProfiles,v);
const validPhase=(v:unknown):v is FlashcardPhase=>phases.includes(v as FlashcardPhase);
const finite=(v:unknown,min:number,max:number)=>typeof v==="number"&&Number.isFinite(v)&&v>=min&&v<=max;
const time=(v:unknown):v is number=>Number.isSafeInteger(v)&&Number(v)>=0&&Number(v)<=lastDate;
const bounded=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
export const initialFlashcardSchedule=(profile:FlashcardProfile="steady"):FlashcardSchedule=>({profile,phase:"new",learningStep:0,intervalDays:0,ease:2.5,lapses:0,history:[]});

export function sanitizeFlashcardSchedule(value:unknown):FlashcardSchedule|undefined{
  if(!value||typeof value!=="object")return;
  const v=value as Partial<FlashcardSchedule>;
  if(!validProfile(v.profile)||!validPhase(v.phase)||!finite(v.learningStep,0,20)||!Number.isInteger(v.learningStep)||!finite(v.intervalDays,0,365)||!finite(v.ease,1.3,3.5)||!finite(v.lapses,0,10_000)||!Number.isInteger(v.lapses))return;
  const history=(Array.isArray(v.history)?v.history:[]).filter(e=>e&&typeof e==="object"&&time(e.at)&&time(e.dueAt)&&e.dueAt>=e.at&&validPhase(e.phase)&&validFlashcardRating(e.rating)).slice(-100);
  return {profile:v.profile,phase:v.phase,learningStep:Math.min(v.learningStep!,flashcardProfiles[v.profile].steps.length-1),intervalDays:v.intervalDays!,ease:v.ease!,lapses:v.lapses!,history:history.map(e=>({at:e.at,dueAt:e.dueAt,rating:e.rating,phase:e.phase}))};
}

/** Upgrade on demand, keeping every existing due time. Use the last real
 * scheduled interval as the starting point; no fictitious history is added. */
export function upgradeFlashcardSchedule(card:{attempts:number;dueAt:number;lastReviewedAt?:number;lastRating?:FlashcardRating;schedule?:FlashcardSchedule},profile:FlashcardProfile):FlashcardSchedule{
  if(card.schedule)return {...card.schedule,profile};
  if(card.attempts===0)return initialFlashcardSchedule(profile);
  const interval=card.lastReviewedAt===undefined?1:bounded((card.dueAt-card.lastReviewedAt)/DAY,1,365);
  return {...initialFlashcardSchedule(profile),phase:card.lastRating==="again"?"relearning":"review",intervalDays:interval};
}

export function scheduleFlashcardReview(current:FlashcardSchedule,rating:FlashcardRating,now:number,previousReviewedAt?:number,previousDueAt?:number){
  const cfg=flashcardProfiles[current.profile], next={...current};
  let delay:number;
  function graduate(days:number){next.phase="review";next.learningStep=0;next.intervalDays=bounded(Math.round(days),1,cfg.maxInterval);return next.intervalDays*DAY;}
  if(current.phase==="new"||current.phase==="learning"){
    const step=bounded(current.learningStep,0,cfg.steps.length-1);
    // New and learning failures do not reduce ease.
    if(rating==="again"){next.phase="learning";next.learningStep=0;delay=cfg.steps[0]*minute;}
    else if(rating==="hard"){next.phase="learning";delay=(step===0?Math.max(cfg.steps[0],Math.round((cfg.steps[0]+cfg.steps[1])/2)):Math.round(cfg.steps[step]*1.5))*minute;}
    else if(rating==="easy")delay=graduate(cfg.easy);
    else if(current.phase==="new"||step<cfg.steps.length-1){next.phase="learning";next.learningStep=step+1;delay=cfg.steps[next.learningStep]*minute;}
    else delay=graduate(cfg.graduate);
  }else if(current.phase==="relearning"){
    // This card already suffered the one interval/ease reduction upon lapse.
    if(rating==="again"||rating==="hard"){delay=cfg.relearn*minute*(rating==="hard"?2:1);}
    else delay=graduate(Math.max(cfg.graduate,current.intervalDays)*(rating==="easy"?1.3:1));
  }else{
    const base=Math.max(1,current.intervalDays);
    const late=previousDueAt!==undefined&&previousReviewedAt!==undefined&&now>=previousDueAt?bounded((now-previousDueAt)/DAY,0,base):0;
    if(rating==="again"){next.phase="relearning";next.learningStep=0;next.intervalDays=Math.max(1,Math.round(base*.5));next.ease=bounded(current.ease-.2,1.3,3.5);next.lapses=Math.min(10_000,current.lapses+1);delay=cfg.relearn*minute;}
    else{
      const hard=Math.max(base+1,Math.round((base+late*.1)*1.2*cfg.multiplier));
      const good=Math.max(hard+1,Math.round((base+late*.5)*current.ease*cfg.multiplier));
      const easy=Math.max(good+1,Math.round((base+late)*current.ease*1.3*cfg.multiplier));
      next.ease=bounded(current.ease+(rating==="hard"?-.15:rating==="easy"?.15:0),1.3,3.5);
      delay=graduate(rating==="hard"?hard:rating==="remembered"?good:easy);
    }
  }
  const dueAt=Math.min(lastDate,Math.round(now+delay));
  next.history=[...current.history,{at:now,dueAt,rating,phase:next.phase}].slice(-100);
  return {schedule:next,dueAt};
}

export function formatRecallInterval(now:number,dueAt:number){
  const minutes=Math.max(1,Math.round((dueAt-now)/minute));
  if(minutes<60)return `${minutes} min`;
  if(minutes<1440)return `${Math.round(minutes/60)} hr`;
  const days=Math.round(minutes/1440);
  return `${days} ${days===1?"day":"days"}`;
}
