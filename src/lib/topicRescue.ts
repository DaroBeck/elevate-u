import type { ArcadeQuestion } from "./arcadeQuestions";
import type { Ratings } from "./topicReadiness";

export const rescueHabitats = [
  {id:"meadow",name:"Willow meadow",icon:"🌼",description:"Bring wildflowers and birds back to a sunny meadow."},
  {id:"woodland",name:"Fernwood hollow",icon:"🌿",description:"Restore a quiet green woodland with mossy paths and a woodland pond."},
  {id:"twilight",name:"Moonlight orchard",icon:"🌙",description:"Light up a violet orchard beneath a sky of stars."},
] as const;
export type RescueHabitat = typeof rescueHabitats[number]["id"];
export type RescueMission = "balanced" | "corrections" | "discovery";
export const rescueMissions = [
  {id:"balanced",name:"Balanced rescue",description:"Revisit tricky questions first, then try something new."},
  {id:"corrections",name:"Revive a memory",description:"Only revisit missed or supported answers until you can answer independently."},
  {id:"discovery",name:"Explore new ground",description:"Only questions you have not answered in Topic Rescue."},
] as const;
export type RescueDifficulty = "mixed" | 1 | 2 | 3;
export type RescueStep = { questionId: string; attempts: number; state: "ready" | "incorrect" | "correct" | "skipped"; selected?: number; usedHint?: boolean };
export type RescueRound = { id: string; topic: string; difficulty: RescueDifficulty; index: number; steps: RescueStep[]; startedAt: number; finishedAt?: number; habitat?: RescueHabitat; mission?: RescueMission };
export type RescueQuestionHistory = { attempts: number; misses: number; lastOutcome: "missed" | "correct"; lastAt: number; firstSolvedAt?: number; needsFollowUp?: boolean };
export type RescueCourse = { questions: Record<string,RescueQuestionHistory>; rounds: number; round?: RescueRound; habitats?: Partial<Record<RescueHabitat,{questionIds:string[]; completed:number}>> };
export type RescueProfile = { courses: Record<string,RescueCourse>; lastCourse?: string };
export const emptyRescue: RescueProfile = { courses:{} };
export const emptyRescueCourse: RescueCourse = { questions:{}, rounds:0 };
export const rescueRanks = [
  { threshold:0, name:"Seed keeper", image:"🌱", description:"Begin with one small step." },
  { threshold:3, name:"Meadow mender", image:"🌼", description:"The first flowers are back." },
  { threshold:8, name:"Pond caretaker", image:"💧", description:"Your restoration is taking root." },
  { threshold:15, name:"Orchard guardian", image:"🌳", description:"A thriving little sanctuary." },
  { threshold:30, name:"Garden steward", image:"🦋", description:"You have restored thirty distinct questions." },
  { threshold:60, name:"Wildlife protector", image:"🌿", description:"Your learning continues to grow." },
  { threshold:100, name:"Keeper of the grove", image:"✨", description:"One hundred distinct questions restored." },
] as const;
const routePattern=/^\/[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+$/;
const validPath=(path:unknown):path is string=>typeof path==="string"&&path.length<=210&&routePattern.test(path);
const safeId=(id:unknown):id is string=>typeof id==="string"&&id.length>0&&id.length<=220&&!/[\x00-\x1f\x7f]/.test(id)&&!['__proto__','constructor','prototype'].includes(id);
const safeDate=(value:unknown):value is number=>typeof value==="number"&&Number.isSafeInteger(value)&&value>0&&value<=8.64e15;
const count=(value:unknown)=>typeof value==="number"&&Number.isFinite(value)?Math.max(0,Math.min(1000000,Math.floor(value))):0;
const isHabitat=(x:unknown):x is RescueHabitat=>rescueHabitats.some(h=>h.id===x);
const isMission=(x:unknown):x is RescueMission=>rescueMissions.some(m=>m.id===x);
const isDifficulty=(x:unknown):x is RescueDifficulty=>x==="mixed"||x===1||x===2||x===3;
const safeRecord=(x:unknown):x is Record<string,unknown>=>Boolean(x)&&typeof x==="object"&&!Array.isArray(x);
const cleanText=(x:unknown)=>typeof x==="string"?x.trim().slice(0,160):"";

export function parseRescueProfile(raw:string|null):RescueProfile {
  if(!raw)return emptyRescue;
  try {
    const value:unknown=JSON.parse(raw);
    if(!safeRecord(value)||!safeRecord(value.courses))return emptyRescue;
    const courses:RescueProfile["courses"]={};
    for(const[path,source]of Object.entries(value.courses)){
      if(!validPath(path)||!safeRecord(source))continue;
      const questions:RescueCourse["questions"]={};
      if(safeRecord(source.questions))for(const[id,q]of Object.entries(source.questions)){
        if(!safeId(id)||!safeRecord(q)||!safeDate(q.lastAt)||!(q.lastOutcome==="missed"||q.lastOutcome==="correct")||count(q.attempts)<1)continue;
        const attempts=count(q.attempts);
        const firstSolvedAt=safeDate(q.firstSolvedAt)&&q.firstSolvedAt<=q.lastAt?q.firstSolvedAt:undefined;
        if(q.lastOutcome==="correct"&&!firstSolvedAt)continue;
        questions[id]={attempts,misses:Math.min(attempts,count(q.misses)),lastOutcome:q.lastOutcome,lastAt:q.lastAt,...(firstSolvedAt&&{firstSolvedAt}),...(q.needsFollowUp===true&&firstSolvedAt&&q.lastOutcome==="correct"&&{needsFollowUp:true})};
      }
      const course:RescueCourse={questions,rounds:count(source.rounds)};
      if(safeRecord(source.habitats)){
        const habitats:NonNullable<RescueCourse["habitats"]>={};
        for(const [id,h] of Object.entries(source.habitats)){
          if(!isHabitat(id)||!safeRecord(h)||!Array.isArray(h.questionIds))continue;
          const questionIds=[...new Set(h.questionIds.filter((q):q is string=>safeId(q)&&Boolean(questions[q]?.firstSolvedAt)))];
          if(questionIds.length)habitats[id]={questionIds,completed:count(h.completed)};
        }
        if(Object.keys(habitats).length)course.habitats=habitats;
      }
      const r=source.round;
      if(safeRecord(r)&&safeId(r.id)&&isDifficulty(r.difficulty)&&safeDate(r.startedAt)&&Array.isArray(r.steps)&&r.steps.length>0&&r.steps.length<=7){
        const steps:RescueStep[]=[];const seen=new Set<string>();
        for(const step of r.steps){
          if(!safeRecord(step)||!safeId(step.questionId)||seen.has(step.questionId)||!(step.state==="ready"||step.state==="incorrect"||step.state==="correct"||step.state==="skipped"))continue;
          const attempts=count(step.attempts),selected=Number.isInteger(step.selected)&&Number(step.selected)>=0&&Number(step.selected)<20?Number(step.selected):undefined;
          if((step.state==="incorrect"||step.state==="correct")&&(attempts<1||selected===undefined))continue;
          seen.add(step.questionId);steps.push({questionId:step.questionId,state:step.state,attempts,...(selected!==undefined&&{selected}),...(step.usedHint===true&&{usedHint:true})});
        }
        if(steps.length===r.steps.length){
          const index=Number(r.index),finishedAt=safeDate(r.finishedAt)&&r.finishedAt>=r.startedAt?r.finishedAt:undefined;
          const settled=(step:RescueStep)=>step.state==="correct"||step.state==="skipped";
          const validIndex=Number.isInteger(index)&&index>=0&&index<steps.length&&steps.slice(0,index).every(settled)&&steps.slice(index+1).every(step=>step.state==="ready"&&step.attempts===0);
          const validFinished=finishedAt&&index===steps.length&&steps.every(settled);
          if(validIndex&&!finishedAt||validFinished)course.round={id:r.id,topic:cleanText(r.topic)||"All topics",difficulty:r.difficulty,index,steps,startedAt:r.startedAt,...(finishedAt&&{finishedAt}),...(isHabitat(r.habitat)&&{habitat:r.habitat}),...(isMission(r.mission)&&{mission:r.mission})};
        }
      }
      courses[path]=course;
    }
    return {courses,...(validPath(value.lastCourse)&&{lastCourse:value.lastCourse})};
  }catch{return emptyRescue;}
}
export function rescueStorageKey(owner:string){return `elevateu:topic-rescue:v1:${encodeURIComponent(owner)}`;}
export function rescueCourse(profile:RescueProfile,coursePath:string){return profile.courses[coursePath]??emptyRescueCourse;}
function withCourse(profile:RescueProfile,coursePath:string,course:RescueCourse):RescueProfile{return {...profile,lastCourse:coursePath,courses:{...profile.courses,[coursePath]:course}};}
export function rescueStats(profile:RescueProfile){
  const entries=Object.values(profile.courses).flatMap(course=>Object.values(course.questions));
  const solved=entries.filter(q=>q.firstSolvedAt).length,review=entries.filter(q=>q.lastOutcome==="missed").length,rounds=Object.values(profile.courses).reduce((total,c)=>total+c.rounds,0);
  const rank=[...rescueRanks].reverse().find(r=>solved>=r.threshold)??rescueRanks[0];
  const nextRank=rescueRanks.find(r=>r.threshold>solved);
  return {solved,review,followUp:entries.filter(q=>q.needsFollowUp).length,rounds,rank,nextRank};
}
export function rescueSummary(round:RescueRound){
  const correct=round.steps.filter(s=>s.state==="correct");
  const restored=correct.length,firstTry=correct.filter(s=>s.attempts===1&&!s.usedHint).length;
  const corrected=correct.length-firstTry,skipped=round.steps.filter(s=>s.state==="skipped").length;
  return {restored, firstTry, corrected, skipped, total:round.steps.length};
}
function hash(text:string){let h=2166136261;for(const c of text)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
/** Shuffle display order, keep original choice indexes for scoring. Stable through refresh. */
export function rescueChoiceOrder(question:ArcadeQuestion,roundId:string){
  return question.choices.map((_,index)=>index).sort((a,b)=>hash(`${roundId}|${question.id}|${a}`)-hash(`${roundId}|${question.id}|${b}`)||a-b);
}
export function validRescueQuestion(question:ArcadeQuestion){
  return safeId(question.id)&&Boolean(cleanText(question.topic))&&[1,2,3].includes(question.difficulty)&&Boolean(question.prompt.trim())&&question.choices.length>=2&&question.choices.length<=20&&question.choices.every(c=>c.trim())&&new Set(question.choices.map(c=>c.trim().toLowerCase())).size===question.choices.length&&Number.isInteger(question.correctIndex)&&question.correctIndex>=0&&question.correctIndex<question.choices.length&&Boolean(question.explanation.trim());
}
export function rescueQuestions(questions:readonly ArcadeQuestion[],topic:string,difficulty:RescueDifficulty){
  return [...new Map(questions.filter(validRescueQuestion).filter(q=>(topic==="All topics"||q.topic===topic)&&(difficulty==="mixed"||q.difficulty===difficulty)).map(q=>[q.id,q])).values()];
}
export function rescueHabitatStats(profile:RescueProfile,habitat:RescueHabitat){
  const records=Object.entries(profile.courses).flatMap(([path,course])=>{const habitatRecord=course.habitats?.[habitat];return habitatRecord?[{path,...habitatRecord}]:[];});
  return {restored:records.reduce((sum,r)=>sum+r.questionIds.length,0),completed:records.reduce((sum,r)=>sum+r.completed,0)};
}
export function missionRescueQuestions(questions:readonly ArcadeQuestion[],course:RescueCourse,topic:string,difficulty:RescueDifficulty,mission:RescueMission){
  return rescueQuestions(questions,topic,difficulty).filter(q=>mission==="balanced"||(mission==="discovery"?!course.questions[q.id]:course.questions[q.id]?.lastOutcome==="missed"||course.questions[q.id]?.needsFollowUp));
}
export function beginRescueRound(profile:RescueProfile,coursePath:string,questions:readonly ArcadeQuestion[],options:{topic:string;difficulty:RescueDifficulty;length:number;roundId:string;now:number;habitat?:RescueHabitat;mission?:RescueMission}):RescueProfile{
  if(!validPath(coursePath)||!safeId(options.roundId)||!safeDate(options.now)||!isDifficulty(options.difficulty))return profile;
  const course=rescueCourse(profile,coursePath);
  if(course.round&&!course.round.finishedAt)return profile;
  const history=course.questions;
  const order=(id:string)=>history[id]?.lastOutcome==="missed"?0:history[id]?.needsFollowUp?1:!history[id]?.firstSolvedAt?2:3;
  const mission=isMission(options.mission)?options.mission:"balanced",habitat=isHabitat(options.habitat)?options.habitat:"meadow";
  const candidates=missionRescueQuestions(questions,course,options.topic,options.difficulty,mission).sort((a,b)=>order(a.id)-order(b.id)||(history[a.id]?.lastAt??0)-(history[b.id]?.lastAt??0)||hash(options.roundId+a.id)-hash(options.roundId+b.id));
  const steps=candidates.slice(0,Math.max(1,Math.min(7,count(options.length)))).map(q=>({questionId:q.id,state:"ready" as const,attempts:0}));
  if(!steps.length)return profile;
  return withCourse(profile,coursePath,{...course,round:{id:options.roundId,topic:options.topic,difficulty:options.difficulty,index:0,steps,startedAt:options.now,habitat,mission}});
}
type RescueAction = {kind:"answer";question:ArcadeQuestion;choice:number;now:number}|{kind:"retry"}|{kind:"hint"}|{kind:"skip"}|{kind:"continue"|"end";now:number};
/** Recheck exact round, question and step state, preventing duplicate scoring from clicks or stale tabs. */
export function actOnRescueRound(profile:RescueProfile,coursePath:string,expected:{roundId:string;index:number;questionId:string;attempts:number;state:RescueStep["state"]},action:RescueAction):RescueProfile {
  if(!validPath(coursePath))return profile;
  const course=rescueCourse(profile,coursePath),round=course.round;
  if(!round||round.finishedAt||round.id!==expected.roundId||round.index!==expected.index)return profile;
  const step=round.steps[round.index];if(!step||step.questionId!==expected.questionId||step.attempts!==expected.attempts||step.state!==expected.state)return profile;
  const steps=[...round.steps];
  const world=round.habitat??"meadow";
  const habitat=course.habitats?.[world]??{questionIds:[],completed:0};
  const recordHabitat=(ids:string[],full=false)=>({...course.habitats,[world]:{questionIds:[...new Set([...habitat.questionIds,...ids])],completed:count(habitat.completed+Number(full))}});
  if(action.kind==="hint"){
    if(step.state!=="ready"||step.usedHint)return profile;
    steps[round.index]={...step,usedHint:true};
    return withCourse(profile,coursePath,{...course,round:{...round,steps}});
  }
  if(action.kind==="answer"){
    const {question,choice,now}=action;
    if(step.state!=="ready"||question.id!==step.questionId||!validRescueQuestion(question)||!safeDate(now)||!Number.isInteger(choice)||choice<0||choice>=question.choices.length)return profile;
    const ok=question.correctIndex===choice,old=course.questions[step.questionId];
    const prior=old??{attempts:0,misses:0,lastAt:0,lastOutcome:"missed" as const};
    const at=Math.max(now,prior.lastAt,round.startedAt);
    const record:RescueQuestionHistory={attempts:count(prior.attempts+1),misses:count(prior.misses+Number(!ok)),lastOutcome:ok?"correct":"missed",lastAt:at,...((old?.firstSolvedAt??(ok?at:undefined))&&{firstSolvedAt:old?.firstSolvedAt??at}),...(ok&&(step.attempts>0||step.usedHint)&&{needsFollowUp:true})};
    steps[round.index]={...step,state:ok?"correct":"incorrect",attempts:count(step.attempts+1),selected:choice};
    return withCourse(profile,coursePath,{...course,questions:{...course.questions,[step.questionId]:record},...(ok&&{habitats:recordHabitat([step.questionId])}),round:{...round,steps}});
  }
  if(action.kind==="end"){
    if(!safeDate(action.now))return profile;
    const ended=steps.map(s=>s.state==="correct"||s.state==="skipped"?s:{...s,state:"skipped" as const});
    return withCourse(profile,coursePath,{...course,rounds:count(course.rounds+1),...(ended.every(s=>s.state==="correct")&&{habitats:recordHabitat(ended.map(s=>s.questionId),true)}),round:{...round,steps:ended,index:ended.length,finishedAt:Math.max(round.startedAt,action.now)}});
  }
  if(action.kind==="retry"){
    if(step.state!=="incorrect")return profile;
    steps[round.index]={questionId:step.questionId,state:"ready",attempts:step.attempts,...(step.usedHint&&{usedHint:true})};
  }else if(action.kind==="skip"){
    if(step.state!=="ready"&&step.state!=="incorrect")return profile;
    steps[round.index]={...step,state:"skipped"};
  }else {
    if(step.state!=="correct"&&step.state!=="skipped"||!safeDate(action.now))return profile;
    const index=round.index+1;
    return withCourse(profile,coursePath,{...course,rounds:count(course.rounds+Number(index===steps.length)),...(index===steps.length&&steps.every(s=>s.state==="correct")&&{habitats:recordHabitat(steps.map(s=>s.questionId),true)}),round:{...round,index,steps,...(index===steps.length&&{finishedAt:Math.max(round.startedAt,action.now)})}});
  }
  return withCourse(profile,coursePath,{...course,round:{...round,steps}});
}

// Deliberately explicit course/topic matches: do not guess weak topics from partial names or low overall scores.
const ratingTopics:Record<string,Record<string,readonly string[]>>={
  "/gcse/biology/aqa":{
    "cell-biology":["cell biology","cells","cell structure","cell division","cell transport","microscopy","transport in cells","osmosis and transport"],
    organisation:["organisation","digestion","circulatory system","plant transport","transport in plants","enzymes and digestion"],
    infection:["infection and response","infection","communicable diseases","immunity"],
    bioenergetics:["bioenergetics","photosynthesis","respiration"],
    homeostasis:["homeostasis and response","homeostasis","nervous system","hormonal coordination"],
    inheritance:["inheritance variation and evolution","inheritance","genetics","natural selection","evolution"],
    ecology:["ecology","ecosystems","biodiversity"],
    "biology-key-ideas":["key ideas and practical skills","practical skills"],
  },
  "/gcse/mathematics/edexcel":{
    number:["number","fractions","decimals","indices","standard form","surds","number and percentages"],
    algebra:["algebra","quadratics","linear equations","equations","graphs","sequences","equations and inequalities"],
    ratio:["ratio proportion and rates of change","ratio","proportion","ratio and proportion","percentages","number and percentages"],
    geometry:["geometry and measures","geometry","angles","trigonometry","area and volume","area","volume","pythagoras","geometry and trigonometry"],
    probability:["probability"],statistics:["statistics","data handling"],
  }
};
const normalizedTopic=(topic:string)=>topic.toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
export type RescueRecommendation={topic:string;reason:string;source:"arcade"|"confidence";count:number};
export function rescueRecommendations(coursePath:string,questions:readonly ArcadeQuestion[],course:RescueCourse,ratings:Ratings):RescueRecommendation[]{
  const topics=new Map<string,RescueRecommendation>();
  for(const question of rescueQuestions(questions,"All topics","mixed")){
    const evidence=course.questions[question.id];
    if(evidence?.lastOutcome!=="missed"&&!evidence?.needsFollowUp)continue;
    const prior=topics.get(question.topic),n=(prior?.count??0)+1;
    topics.set(question.topic,{topic:question.topic,source:"arcade",count:n,reason:`${n} ${n===1?"question":"questions"} to revisit after a miss or support`});
  }
  const known=ratingTopics[coursePath]??{};
  for(const question of questions){
    if(topics.has(question.topic))continue;
    const matched=Object.entries(known).find(([id,aliases])=>ratings[`${coursePath}:${id}`]==="needs-practice"&&aliases.includes(normalizedTopic(question.topic)));
    if(matched)topics.set(question.topic,{topic:question.topic,source:"confidence",count:0,reason:`Your Exam Runway marks ${matched[1][0]} as Needs practice`});
  }
  return [...topics.values()].sort((a,b)=>Number(b.source==="arcade")-Number(a.source==="arcade")||b.count-a.count||a.topic.localeCompare(b.topic));
}
