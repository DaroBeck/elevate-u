import type { ArcadeQuestion } from "./arcadeQuestions";

export const duelModes=["duel","cooperative"] as const;
export type DuelMode=typeof duelModes[number];
export type DuelDifficulty="mixed"|"warmup"|"stretch";
export type PublicDuelQuestion=Pick<ArcadeQuestion,"id"|"topic"|"difficulty"|"prompt"|"choices">;
export type LocalDuelRoundKind="fresh"|"retry"|"replay";
export type DuelSnapshot={id:string;coursePath:string;mode:DuelMode;difficulty:DuelDifficulty;questions:ArcadeQuestion[];expiresAt:string;groupBound:boolean;topic?:string;roundKind?:LocalDuelRoundKind};
export type DuelPlayer={seat:1|2;submitted:boolean;answers:number[]|null};
export type DuelRow={id:string;coursePath:string;mode:DuelMode;difficulty:DuelDifficulty;seat:1|2;submitted:boolean;partnerJoined:boolean;partnerSubmitted:boolean;expiresAt:string;groupBound:boolean;topic?:string;questionCount?:number;roundKind?:LocalDuelRoundKind};
export type DuelReview={mine:number;partner:number;total:number;teamCovered:number;teamBoth:number;questions:{question:PublicDuelQuestion;yourChoice:number;correctIndex:number;explanation:string;youCorrect:boolean;partnerCorrect:boolean}[]};
export type DuelView=DuelRow&{questions:PublicDuelQuestion[];review?:DuelReview};

export const duelIdPattern=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const invitePattern=/^[a-f0-9]{24}$/;
export const isDuelMode=(value:unknown):value is DuelMode=>typeof value==="string"&&duelModes.some(x=>x===value);
export const isDuelDifficulty=(value:unknown):value is DuelDifficulty=>value==="mixed"||value==="warmup"||value==="stretch";
export const duelCoursePath=(value:unknown):value is string=>typeof value==="string"&&value.length<=210&&/^\/[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+$/.test(value);
export function parseDuelInvite(input:string) {
  const text=input.trim().toLowerCase();
  if(invitePattern.test(text))return text;
  try {const url=new URL(input.trim());if(url.protocol!=="https:"&&url.protocol!=="http:")return;
    const code=new URLSearchParams(url.hash.slice(1)).get("duel")?.toLowerCase();
    if(code&&invitePattern.test(code))return code;
  }catch{/* not an invite */}
}
export type LocalDuelSelection={topic?:string;length?:number;excludeIds?:readonly string[]};
export const duelLengths=[3,5,8,10] as const;
export const isDuelLength=(length:unknown):length is typeof duelLengths[number]=>duelLengths.some(n=>n===length);
/** Count and select from precisely the same eligible pool. Never relax a
 * student's choice of course, topic, or difficulty to fill a round. */
export function eligibleDuelQuestions(pool:readonly ArcadeQuestion[],difficulty:DuelDifficulty,{topic,excludeIds=[]}:LocalDuelSelection={}) {
  const excluded=new Set(excludeIds);
  return [...new Map(pool.filter(q=>(!topic||q.topic===topic)&&!excluded.has(q.id)&&(difficulty==="mixed"||(difficulty==="warmup"?q.difficulty===1:q.difficulty>=2)))
    .filter(q=>typeof q.id==="string"&&q.choices.length>=2&&Number.isInteger(q.correctIndex)&&q.correctIndex>=0&&q.correctIndex<q.choices.length)
    .map(q=>[q.id,q])).values()];
}
export function selectDuelQuestions(pool:readonly ArcadeQuestion[],difficulty:DuelDifficulty,random:()=>number=Math.random,selection:LocalDuelSelection={}) {
  const distinct=eligibleDuelQuestions(pool,difficulty,selection);
  for(let i=distinct.length-1;i>0;i--){const j=Math.floor(Math.min(.999999,Math.max(0,random()))*(i+1));[distinct[i],distinct[j]]=[distinct[j],distinct[i]];}
  if(selection.length!==undefined){
    // The optional exact length is for local rounds; the original remote
    // selector still returns three to five eligible questions by default.
    return Number.isInteger(selection.length)&&selection.length>=1&&selection.length<=10&&distinct.length>=selection.length?distinct.slice(0,selection.length):[];
  }
  return distinct.length>=3?distinct.slice(0,5):[];
}
/** Snapshot includes only the original arcade prompts and explanations, never
 * protected PDF notes, external questions or another account's resources. */
export function publicQuestion(q:ArcadeQuestion):PublicDuelQuestion {
  return {id:q.id,topic:q.topic,difficulty:q.difficulty,prompt:q.prompt,choices:[...q.choices]};
}
export function validDuelAnswers(questions:readonly ArcadeQuestion[],input:unknown):input is number[] {
  return Array.isArray(input)&&input.length===questions.length&&questions.every((question,i)=>Number.isInteger(input[i])&&input[i]>=0&&input[i]<question.choices.length);
}
export function duelReview(snapshot:DuelSnapshot,me:DuelPlayer,other:DuelPlayer):DuelReview|undefined {
  if(!me.submitted||!other.submitted||!validDuelAnswers(snapshot.questions,me.answers)||!validDuelAnswers(snapshot.questions,other.answers))return;
  const answers=me.answers,partners=other.answers;
  const questions=snapshot.questions.map((q,i)=>({question:publicQuestion(q),yourChoice:answers[i],correctIndex:q.correctIndex,explanation:q.explanation,
    youCorrect:answers[i]===q.correctIndex,partnerCorrect:partners[i]===q.correctIndex}));
  return {mine:questions.filter(q=>q.youCorrect).length,partner:questions.filter(q=>q.partnerCorrect).length,total:questions.length,
    teamCovered:questions.filter(q=>q.youCorrect||q.partnerCorrect).length,teamBoth:questions.filter(q=>q.youCorrect&&q.partnerCorrect).length,questions};
}
export type DuelReviewFilter="all"|"either"|"bothMissed"|"bothCorrect";
export function reviewMatches(row:DuelReview["questions"][number],filter:DuelReviewFilter) {
  switch(filter){
    case "either":return !row.youCorrect||!row.partnerCorrect;
    case "bothMissed":return !row.youCorrect&&!row.partnerCorrect;
    case "bothCorrect":return row.youCorrect&&row.partnerCorrect;
    default:return true;
  }
}
export function duelTopicSummary(review:DuelReview) {
  const topics=new Map<string,{topic:string;total:number;bothCorrect:number;oneCorrect:number;bothMissed:number}>();
  for(const row of review.questions){
    const topic=row.question.topic;
    const counts=topics.get(topic)??{topic,total:0,bothCorrect:0,oneCorrect:0,bothMissed:0};
    counts.total++;
    if(row.youCorrect&&row.partnerCorrect)counts.bothCorrect++;
    else if(row.youCorrect||row.partnerCorrect)counts.oneCorrect++;
    else counts.bothMissed++;
    topics.set(topic,counts);
  }
  return [...topics.values()].sort((a,b)=>b.bothMissed-a.bothMissed||b.oneCorrect-a.oneCorrect||a.topic.localeCompare(b.topic));
}
export function duelRow(snapshot:DuelSnapshot,players:readonly DuelPlayer[],seat:1|2):DuelRow|undefined {
  const me=players.find(p=>p.seat===seat),other=players.find(p=>p.seat!==seat);
  if(!me)return;
  return {id:snapshot.id,coursePath:snapshot.coursePath,mode:snapshot.mode,difficulty:snapshot.difficulty,seat,submitted:me.submitted,
    partnerJoined:!!other,partnerSubmitted:other?.submitted===true,expiresAt:snapshot.expiresAt,groupBound:snapshot.groupBound,
    questionCount:snapshot.questions.length,...(snapshot.topic?{topic:snapshot.topic}:{}),...(snapshot.roundKind?{roundKind:snapshot.roundKind}:{})};
}
export function duelView(snapshot:DuelSnapshot,players:readonly DuelPlayer[],seat:1|2):DuelView|undefined {
  const row=duelRow(snapshot,players,seat),me=players.find(p=>p.seat===seat),other=players.find(p=>p.seat!==seat);
  if(!row||!me)return;
  const review=other?duelReview(snapshot,me,other):undefined;
  return {...row,questions:snapshot.questions.map(publicQuestion),...(review?{review}:{})};
}
export function duelStatus(row:DuelRow) {
  return row.submitted&&row.partnerSubmitted?"Complete":row.submitted?row.partnerJoined?"Waiting for partner":"Waiting for invite":row.partnerSubmitted?"Partner finished":"Your turn";
}
