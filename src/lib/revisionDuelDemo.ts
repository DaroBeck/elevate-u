import type { ArcadeQuestion } from "./arcadeQuestions";
import { duelCoursePath, duelRow, duelView, isDuelDifficulty, isDuelLength, isDuelMode, selectDuelQuestions, validDuelAnswers, type DuelPlayer, type DuelSnapshot, type LocalDuelRoundKind } from "./revisionDuels";

type LocalMatch={snapshot:DuelSnapshot;players:DuelPlayer[];seat:1|2};
type State={matches:LocalMatch[]};
const memory=new Map<string,State>();
const localKey=(owner:string)=>"elevateu:revision-duels-demo:v1:"+encodeURIComponent(owner);
function validLocalMatch(match:LocalMatch) {
  const s=match?.snapshot;
  return s&&typeof s.id==="string"&&duelCoursePath(s.coursePath)&&isDuelMode(s.mode)&&isDuelDifficulty(s.difficulty)
    &&(s.topic===undefined||(typeof s.topic==="string"&&s.topic.length>0&&s.topic.length<=200))
    &&(s.roundKind===undefined||["fresh","retry","replay"].includes(s.roundKind))
    &&Number.isFinite(Date.parse(s.expiresAt))&&Array.isArray(s.questions)&&s.questions.length>=(s.roundKind?1:3)&&s.questions.length<=10
    &&s.questions.every(q=>q&&typeof q.prompt==="string"&&Array.isArray(q.choices)&&q.choices.length>=2&&Number.isInteger(q.correctIndex)&&q.correctIndex>=0&&q.correctIndex<q.choices.length)
    &&(match.seat===1||match.seat===2)&&Array.isArray(match.players)&&match.players.length>=1&&match.players.length<=2
    &&match.players.some(p=>p.seat===match.seat)&&match.players.every(p=>p&&(p.seat===1||p.seat===2)&&typeof p.submitted==="boolean"&&(p.submitted?validDuelAnswers(s.questions,p.answers):p.answers===null));
}
function read(owner:string) {
  try {
    const raw=window.localStorage.getItem(localKey(owner));
    if(raw&&raw.length<2_000_000) {
      const state=JSON.parse(raw) as State;
      if(Array.isArray(state.matches)&&state.matches.length<=12&&state.matches.every(validLocalMatch))return state;
    }
  }catch{/* fall back to the current tab */}
  return memory.get(owner)??{matches:[]};
}
function save(owner:string,state:State) {
  memory.set(owner,state);
  try{window.localStorage.setItem(localKey(owner),JSON.stringify(state));return true;}catch{return false;}
}
const json=(body:object,status=200)=>Response.json(body,{status});
const error=(message:string,status:number)=>json({error:message},status);
const missing=()=>error("That local revision round is no longer available.",404);
export type DuelTransport=(suffix:string,init?:RequestInit)=>Promise<Response>;

/** Explicit same-device pass-and-play; never contacts a remote peer, sends
 * an invite, impersonates another account or fabricates an opponent's score.
 * Both people use this browser in turn. This local mode is not tamper-proof. */
export function localDuelTransport(owner:string,getQuestions:(coursePath:string)=>ArcadeQuestion[]):DuelTransport {
  return async(suffix,init)=>{
    if(typeof window==="undefined")return error("Local revision rounds open in your browser.",503);
    if(!owner)return error("Wait for your profile to load.",403);
    init?.signal?.throwIfAborted();
    const state=read(owner),now=Date.now(),params=new URLSearchParams(suffix.replace(/^\?/,""));
    state.matches=state.matches.filter(match=>Date.parse(match.snapshot.expiresAt)>now);
    if(!init?.method||init.method==="GET") {
      if(params.has("groups"))return json({groups:[]});
      if(params.has("match")) {
        const match=state.matches.find(m=>m.snapshot.id===params.get("match"));
        return match?json({match:duelView(match.snapshot,match.players,match.seat)}):missing();
      }
      return json({matches:state.matches.flatMap(match=>duelRow(match.snapshot,match.players,match.seat)??[])});
    }
    if(init.method!=="POST"||typeof init.body!=="string"||init.body.length>3000)return error("Invalid local revision request.",400);
    let input:Record<string,unknown>;
    try {
      const value=JSON.parse(init.body);
      if(!value||typeof value!=="object"||Array.isArray(value))return error("Invalid local revision request.",400);
      input=value;
    }catch{return error("Invalid local revision request.",400);}
    const {action,match:id}=input;
    if(action==="create") {
      const {coursePath,mode,difficulty,topic,length}=input;
      if(!duelCoursePath(coursePath)||!isDuelMode(mode)||!isDuelDifficulty(difficulty))return error("Choose an exact course, round type and difficulty.",400);
      if(topic!==undefined&&(typeof topic!=="string"||!topic.trim()||topic.length>200))return error("Choose a topic from the course.",400);
      if(length!==undefined&&!isDuelLength(length))return error("Choose a supported round length.",400);
      if(state.matches.length>=12)return error("Close a local round before opening another. You can keep up to 12.",409);
      const questions=selectDuelQuestions(getQuestions(coursePath),difficulty,Math.random,{topic,length});
      if(!questions.length)return error("Not enough eligible original questions in this exact selection. Choose fewer questions or adjust the topic or difficulty.",400);
      const snapshot:DuelSnapshot={id:crypto.randomUUID(),coursePath,mode,difficulty,questions,...(topic?{topic}:{}),expiresAt:new Date(now+14*86_400_000).toISOString(),groupBound:false};
      const match:LocalMatch={snapshot,seat:1,players:[{seat:1,submitted:false,answers:null}]};
      state.matches.unshift(match);
      const stored=save(owner,state);
      return json({match:duelView(snapshot,match.players,1),stored},201);
    }
    if(action==="join"||action==="new-invite")return error("This is same-device pass-and-play. No remote invites are generated.",403);
    const match=state.matches.find(m=>m.snapshot.id===id);
    if(!match)return missing();
    if(action==="rematch"){
      const first=match.players.find(p=>p.seat===1),second=match.players.find(p=>p.seat===2);
      const s=match.snapshot;
      if(!first?.submitted||!second?.submitted||!validDuelAnswers(s.questions,first.answers)||!validDuelAnswers(s.questions,second.answers))return error("Finish both turns before starting a rematch.",409);
      if(state.matches.length>=12)return error("Close an earlier local round before starting a rematch.",409);
      const kind=input.kind;
      if(kind!=="fresh"&&kind!=="retry"&&kind!=="replay")return error("Choose a fresh rematch or a review round.",400);
      const roundKind:LocalDuelRoundKind=kind;
      const firstAnswers=first.answers,secondAnswers=second.answers;
      // These learning rounds intentionally reuse a frozen question set only
      // when players explicitly choose replay/retry. A fresh round never does.
      const questions=kind==="fresh"?selectDuelQuestions(getQuestions(s.coursePath),s.difficulty,Math.random,
          {topic:s.topic,length:s.questions.length,excludeIds:s.questions.map(q=>q.id)}):
        kind==="retry"?s.questions.filter((q,i)=>firstAnswers[i]!==q.correctIndex||secondAnswers[i]!==q.correctIndex):
          [...s.questions];
      if(!questions.length)return error(kind==="retry"?"Both players answered every question correctly. Try a fresh round instead.":"Not enough different questions in this exact selection. Change the round settings or replay these questions.",400);
      const snapshot:DuelSnapshot={...s,id:crypto.randomUUID(),roundKind,questions,expiresAt:new Date(now+14*86_400_000).toISOString()};
      const rematch:LocalMatch={snapshot,seat:1,players:[{seat:1,submitted:false,answers:null}]};
      state.matches.unshift(rematch);
      return json({match:duelView(snapshot,rematch.players,1),stored:save(owner,state)},201);
    }
    if(action==="leave") {
      state.matches=state.matches.filter(m=>m.snapshot.id!==id);
      return json({closed:true,stored:save(owner,state)});
    }
    if(action==="switch-seat") {
      const first=match.players.find(p=>p.seat===1)!;
      if(!first.submitted)return error("The first player needs to submit before handing over.",409);
      if(match.seat===1) {
        if(!match.players.some(p=>p.seat===2))match.players.push({seat:2,submitted:false,answers:null});
        match.seat=2;
      }else {
        if(!match.players.find(p=>p.seat===2)?.submitted)return error("Finish player two’s round before switching back.",409);
        match.seat=1;
      }
      return json({match:duelView(match.snapshot,match.players,match.seat),stored:save(owner,state)});
    }
    if(action==="submit") {
      const me=match.players.find(p=>p.seat===match.seat)!;
      if(me.submitted)return error("Your answers are already locked.",409);
      if(!validDuelAnswers(match.snapshot.questions,input.answers))return error("Answer every question before submitting.",400);
      me.answers=[...input.answers];me.submitted=true;
      return json({match:duelView(match.snapshot,match.players,match.seat),stored:save(owner,state)});
    }
    return error("That local action isn’t available.",400);
  };
}
