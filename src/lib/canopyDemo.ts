import { canopyPreviewDurations, canopyReportReasons, cleanCanopyPlanText, freeCanopySeat, transitionTimer, visibleTimer, type CanopyRoom, type TimerAction } from "./canopy";
import { canopyGardenMinimumSeconds, canopyGardenWeeklyTarget, initialRoomSettings, parseRoomSettings, parseScheduledStudy, gardenDate, summarizeCanopyLeague, validGardenTarget, type RoomSettings, type ScheduledStudy, type CanopyWorld } from "./canopyWorld";
import { activityKind, cleanStudyText, runningSeconds, type GroupStudy, type StudyGoal, type StudyLog } from "./canopyStudy";

const KEY = "elevateu:canopy-preview:v1";
export const CANOPY_SAMPLE_INVITE = "000000000000000000000002";
const SAMPLE_PRIVATE = "00000000-0000-4000-8000-000000000002";
type Room = CanopyRoom & { code:string; sample?:true; goal:StudyGoal|null; untimed?:true; startedAt?:number; elapsedMs?:number; space?:RoomSettings; sessions?:ScheduledStudy[]; leagueSince?:number; gardenTarget?:number; rsvp?:string[] };
type LocalLog = StudyLog & {room:string};
type State = { rooms:Room[]; logs:LocalLog[]; blocked:string[]; reports:Record<string,string>; custom:string[]; cheers:string[] };
const initialClock = {status:"ready" as const, remainingMs:1_500_000, deadline:null, durationMs:1_500_000};
function initial():State {
  const sample = { ...initialClock, sample:true as const, host:false, members:[{seat:1,you:false},{seat:2,you:false}], goal:null };
  return {
    rooms:[
      {...sample, id:"00000000-0000-4000-8000-000000000001", name:"After-school focus (sample)", code:"000000000000000000000001", publicGroup:true, collaboration:null},
      {...sample, id:SAMPLE_PRIVATE, name:"Saturday study club (sample)", code:CANOPY_SAMPLE_INVITE, publicGroup:false, collaboration:{agenda:"Work on one overdue topic, then share a win.",tasks:[]}},
      {...sample, id:"00000000-0000-4000-8000-000000000003", name:"Exam prep room (sample)", code:"000000000000000000000003", publicGroup:true, collaboration:null},
    ], logs:[], blocked:[], reports:{}, custom:[], cheers:[],
  };
}
const transient=new Map<string,State>();
const demoKey=(owner:string)=>owner==="visitor"?KEY:`${KEY}:${encodeURIComponent(owner)}`;
function read(owner:string):State {
  try {
    const json = window.localStorage.getItem(demoKey(owner));
    if (json && json.length<400_000) {
      const state = JSON.parse(json) as State;
      if ([state.rooms,state.logs,state.blocked,state.custom,state.cheers].every(Array.isArray) && state.reports && typeof state.reports==="object") return state;
    }
  } catch { /* Use an in-memory preview when storage is not available. */ }
  return transient.get(owner) ?? initial();
}
function save(state:State,owner:string) {
  transient.set(owner,state);
  try { window.localStorage.setItem(demoKey(owner),JSON.stringify(state)); }
  catch { /* The current tab can still demonstrate the feature. */ }
}
const stamp = (n:number) => new Date(n).toISOString();
const day = (n:number) => new Intl.DateTimeFormat("en-CA",{ timeZone:"Europe/London",year:"numeric",month:"2-digit",day:"2-digit" }).format(n);
const DAY=86_400_000;
function linkCode() { return crypto.randomUUID().replaceAll("-","").slice(0,24); }
function clientRoom(room:Room,now:number):CanopyRoom {
  const r:CanopyRoom & Pick<Room,"untimed"|"startedAt"|"elapsedMs">={id:room.id,name:room.name,host:room.host,publicGroup:room.publicGroup,members:room.members,
    collaboration:room.collaboration,durationMs:room.durationMs,remainingMs:room.remainingMs,deadline:room.deadline,status:room.status,
    ...(room.untimed?{untimed:true,startedAt:room.startedAt,elapsedMs:room.elapsedMs}:{})};
  return r.untimed?r:{...r,...visibleTimer(r,now)};
}
function personalLog(l:LocalLog):StudyLog {
  return {id:l.id,subject:l.subject,activity:l.activity,detail:l.detail,shared:l.shared,source:l.source,
    seconds:l.seconds,outcome:l.outcome,startedAt:l.startedAt,runningAt:l.runningAt,completedAt:l.completedAt};
}
function rankingSample(room:Room,now:number) {
  return room.sample?room.members.filter(m=>!m.you).map((member,i)=>{
    const id = room.id.slice(0,-2)+`1${member.seat}`;
    const completedAt=stamp(now-(i+1)*1_200_000);
    const seconds= (i ? 25 : 45)*60;
    return {id,seat:member.seat,you:false,kudos:0,cheered:false,subject:i?"Mathematics":"Biology",activity:i?"homework" as const:"notes" as const,source:"manual" as const,seconds,startedAt:stamp(Date.parse(completedAt)-seconds*1000),runningAt:null,completedAt};
  }):[];
}
function study(state:State,room:Room,offset:number,now:number):GroupStudy {
  const today = day(now);
  const midnight=Date.parse(today+"T00:00:00Z");
  const monday=midnight-((new Date(midnight).getUTCDay()+6)%7)*DAY;
  const startsOn=stamp(monday-offset*7*DAY).slice(0,10);
  const endsBefore=stamp(monday+(1-offset)*7*DAY).slice(0,10);
  const thisWeek=stamp(monday).slice(0,10);
  const logs=state.logs.filter(l=>l.room===room.id);
  const completed=logs.filter(l=>l.completedAt).sort((a,b)=>b.completedAt!.localeCompare(a.completedAt!));
  const open=state.logs.find(l=>!l.completedAt);
  const openRoom=state.rooms.find(r=>r.id===open?.room);
  const sample=rankingSample(room,now).map(x=>({...x,cheered:state.cheers.includes(x.id),kudos:state.cheers.includes(x.id)?1:0}));
  const personal=completed.map(personalLog);
  const rows=personal.flatMap(l=>{
    const d=day(Date.parse(l.completedAt!));
    return d>=startsOn&&d<endsBefore?[{day:d,subject:l.subject,seconds:l.seconds}]:[];
  });
  const total=(ls:{completedAt:string|null;seconds:number}[],since:string)=>ls.reduce((s,l)=>s+(l.completedAt && day(Date.parse(l.completedAt))>=since?l.seconds:0),0);
  const sharedOwn=personal.filter(l=>l.shared);
  const feed=[
    ...sample,
    ...sharedOwn.map(l=>({id:l.id,subject:l.subject,activity:l.activity,source:l.source,seconds:l.seconds,
      startedAt:l.startedAt,runningAt:l.runningAt,completedAt:l.completedAt,seat:room.members.find(m=>m.you)!.seat,you:true,kudos:0,cheered:false})),
  ].sort((a,b)=>b.completedAt!.localeCompare(a.completedAt!)).slice(0,30);
  return {
    serverTime:now, custom:[...state.custom].sort(), mine:personal.slice(0,40),
    open:open ? personalLog(open) : null, reflectionAvailable:true, openGroup:openRoom ? {id:openRoom.id,name:openRoom.name}:null,
    feed, totals:room.members.map(m=>{
      const ls=m.you?sharedOwn:sample.filter(l=>l.seat===m.seat);
      return {...m,today:total(ls,today),week:total(ls,thisWeek),active:m.you&&open?.room===room.id&&open.shared&&!!open.runningAt,
        goalCount:room.goal ? ls.filter(l=>l.completedAt && day(Date.parse(l.completedAt))>=thisWeek && (!room.goal!.subject||l.subject.toLowerCase()===room.goal!.subject.toLowerCase())).length : 0};
    }), today:total(personal,today), week:total(personal,thisWeek), studyWeek:{startsOn,offset,rows}, canManageGoal:room.host, goal:room.goal,
  };
}
const fail=(message:string,status:number)=>Response.json({error:message},{status});
const missing=()=>fail("That preview group or invite is no longer available in this browser.",404);
const invalid=(message="Check the details and try again.")=>fail(message,400);
const forbidden=()=>fail("That change isn’t available for your role or group.",403);

function studyMutation(state:State,room:Room,p:Record<string,unknown>,now:number):Response|void {
  const {action,id}=p;
  if (action==="subject") {
    const value=cleanStudyText(p.subject,60);
    if (!value) return invalid("Enter a subject name of up to 60 characters.");
    if (state.custom.some(s=>s.toLowerCase()===value.toLowerCase())) return;
    if (state.custom.length>=60) return invalid("The preview can save up to 60 custom subjects.");
    state.custom.push(value); return;
  }
  if (action==="goal"||action==="unpin-goal") {
    if (!room.host) return forbidden();
    if (action==="unpin-goal") {room.goal=null;return;}
    const subject=p.subject===""?"":cleanStudyText(p.subject,100), sessions=p.sessions;
    if (subject===null||typeof sessions!=="number"||!Number.isInteger(sessions)||sessions<1||sessions>100) return invalid("Set a goal of 1 to 100 sessions.");
    room.goal={subject,sessions}; return;
  }
  if (action==="start"||action==="manual") {
    const subject=cleanStudyText(p.subject,100), detail=p.detail===""||p.detail===undefined?"":cleanStudyText(p.detail,160),activity=p.activity;
    if(!subject||!activityKind(activity)||detail===null||(activity==="other"&&!detail)) return invalid("Choose a subject and study activity.");
    const minutes=p.minutes;
    if(action==="manual"&&(typeof minutes!=="number"||!Number.isInteger(minutes)||minutes<1||minutes>720)) return invalid("Enter between 1 minute and 12 hours.");
    if(action==="start"&&state.logs.some(l=>!l.completedAt)) return fail("Finish or discard your current stopwatch before starting another.",409);
    if(state.logs.length>=500) return fail("This browser demonstration has reached its study-log limit. Remove a log you no longer need before adding another.",409);
    const seconds=action==="manual"?Number(minutes)*60:0;
    state.logs.push({id:crypto.randomUUID(),room:room.id,subject,detail,activity,shared:p.shared===true,source:action==="manual"?"manual":"timer",seconds,startedAt:stamp(now-seconds*1000),runningAt:action==="start"?stamp(now):null,completedAt:action==="manual"?stamp(now):null});
    return;
  }
  if(action==="cheer" && typeof id==="string" && rankingSample(room,now).some(x=>x.id===id)) {
    state.cheers=state.cheers.filter(i=>i!==id);
    if(p.cheered===true) state.cheers.push(id);
    return;
  }
  const index=state.logs.findIndex(l=>l.room===room.id&&l.id===id);
  if(index<0) return fail("That activity is no longer available.",404);
  const log=state.logs[index];
  if (action==="delete") { state.logs.splice(index,1); return; }
  if(action==="reflection"&&log.completedAt) {
    const outcome=p.outcome===""?"":cleanStudyText(p.outcome,160);
    if(outcome===null)return invalid("Use up to 160 characters.");
    log.outcome=outcome;return;
  }
  if (action==="adjust") {
    const s=p.seconds;
    if(typeof s!=="number"||!Number.isInteger(s)||s<1||s>43200) return invalid("Enter a duration greater than zero and no more than 12 hours.");
    Object.assign(log,{seconds:s,source:"manual",runningAt:null,completedAt:log.completedAt??stamp(now)}); return;
  }
  if (action==="privacy"&&log.completedAt&&typeof p.shared==="boolean") {log.shared=p.shared;return;}
  if (action==="resume"&&!log.completedAt&&!log.runningAt&&log.seconds<43200) {log.runningAt=stamp(now);return;}
  if (!log.completedAt&&(action==="finish"||(action==="pause"&&log.runningAt))) {
    const elapsed=runningSeconds(log,now);
    if(!elapsed&&action==="finish") return fail("Let the stopwatch run for at least one second, or discard it.",409);
    Object.assign(log,{seconds:elapsed,runningAt:null,completedAt:action==="finish"?stamp(now):null});return;
  }
  return fail("That activity has already changed. Refresh the group and try again.",409);
}

/** Fictional Canopy only; no network, real accounts, or shared backend. */
export async function canopyDemoRequest(suffix:string,init?:RequestInit,owner="visitor"):Promise<Response> {
  if (typeof window==="undefined") return fail("The Canopy preview is available in your browser only.",503);
  init?.signal?.throwIfAborted();
  const [path,q]=suffix.split("?");
  if (path!==""&&path!=="/study"&&path!=="/world") return fail("That preview operation isn’t available.",404);
  const state=read(owner), now=Date.now(), params=new URLSearchParams(q);
  const member=(id:unknown)=>state.rooms.find(r=>r.id===id&&r.members.some(m=>m.you));
  const reply=(x:object)=>Response.json({ ...x,serverTime:now });
  const saved=(x:object)=>{save(state,owner);return reply(x);};
  if (!init?.method||init.method==="GET") {
    if(path==="/world") {
      const room=member(params.get("room")); if(!room) return missing();
      const qualifying=state.logs.filter(log=>log.room===room.id&&log.shared&&log.source==="timer"&&log.seconds>=canopyGardenMinimumSeconds&&log.completedAt);
      const asDay=(log:LocalLog)=>({seat:room.members.find(m=>m.you)!.seat,you:true,day:gardenDate(Date.parse(log.completedAt!))});
      const garden=room.publicGroup?null:qualifying.map(asDay);
      const optedIn=room.leagueSince!==undefined;
      const league=room.publicGroup?null:summarizeCanopyLeague(optedIn?qualifying.filter(log=>Date.parse(log.completedAt!)>room.leagueSince!).map(asDay):[],now,optedIn,optedIn?1:0);
      const world:CanopyWorld={settings:room.space??initialRoomSettings,
        sessions:room.publicGroup?null:(room.sessions??[]).filter(session=>Date.parse(session.startsAt)+session.minutes*60_000>now).sort((a,b)=>a.startsAt.localeCompare(b.startsAt))
          .map(session=>({...session,attendance:{going:room.rsvp?.includes(session.id)??false,count:room.rsvp?.includes(session.id)?1:0}})),
        garden,gardenTarget:room.publicGroup?null:room.gardenTarget??canopyGardenWeeklyTarget,league,serverTime:now};
      return reply(world);
    }
    if(path==="/study") {
      const room=member(params.get("room")); if(!room) return missing();
      const offset=Number(params.get("weeksAgo")??0);
      if(!Number.isInteger(offset)||offset<0||offset>52) return invalid("Choose a week in the past year.");
      return reply(study(state,room,offset,now));
    }
    if(params.has("blocked")) return reply({blocked:state.rooms.filter(r=>state.blocked.includes(r.id)).map(({id,name})=>({id,name}))});
    if(params.has("find")) {
      const query=params.get("find")!.trim().toLowerCase().slice(0,48);
      return reply({groups:state.rooms.filter(r=>r.publicGroup&&!state.blocked.includes(r.id)&&r.name.toLowerCase().includes(query))
        .map(r=>({id:r.id,name:r.name,members:r.members.length,joined:r.members.some(m=>m.you)}))});
    }
    if(params.has("room")) {
      const room=member(params.get("room"));
      return room?reply({room:clientRoom(room,now)}):missing();
    }
    return reply({rooms:state.rooms.filter(r=>r.members.some(m=>m.you)).map(r=>({id:r.id,name:r.name,publicGroup:r.publicGroup,status:clientRoom(r,now).status}))});
  }
  if(init.method!=="POST"||typeof init.body!=="string"||init.body.length>3500) return invalid();
  let p:Record<string,unknown>;
  try {
    p=JSON.parse(init.body);
    if (!p||typeof p!=="object"||Array.isArray(p)) return invalid();
  } catch {return invalid();}
  const {action}=p, joined=member(p.room);
  if (path==="/world") {
    if(!joined) return missing();
    if(action==="league-opt-in") {
      if(joined.publicGroup)return forbidden();
      if(typeof p.enabled!=="boolean")return invalid("Choose whether to participate.");
      if(p.enabled)joined.leagueSince??=now;
      else delete joined.leagueSince;
      return saved({saved:true});
    }
    if(action==="rsvp") {
      if(joined.publicGroup)return forbidden();
      if(typeof p.going!=="boolean"||typeof p.id!=="string")return invalid("Choose a session and RSVP.");
      const session=joined.sessions?.find(s=>s.id===p.id&&Date.parse(s.startsAt)+s.minutes*60_000>now);
      if(!session)return missing();
      const going=new Set(joined.rsvp??[]);
      if(p.going)going.add(session.id);else going.delete(session.id);
      joined.rsvp=[...going];return saved({saved:true});
    }
    if(!joined.host) return forbidden();
    if(action==="garden-goal") {
      if(joined.publicGroup)return forbidden();
      if(!validGardenTarget(p.target))return invalid("Choose a weekly planting target.");
      joined.gardenTarget=p.target;return saved({saved:true});
    }
    if(action==="settings") {
      const settings=parseRoomSettings(p); if(!settings)return invalid("Choose a room type and safe subject label.");
      joined.space=settings;return saved({saved:true});
    }
    if(joined.publicGroup)return forbidden();
    if(action==="schedule") {
      const session=parseScheduledStudy(p,now,canopyPreviewDurations);if(!session)return invalid("Choose an upcoming time, a valid duration and a title without contact details.");
      const upcoming=(joined.sessions??[]).filter(s=>Date.parse(s.startsAt)+s.minutes*60_000>now);
      if(upcoming.length>=12)return fail("You already have 12 upcoming sessions.",409);
      if(upcoming.some(row=>Date.parse(row.startsAt)<Date.parse(session.startsAt)+session.minutes*60_000&&Date.parse(row.startsAt)+row.minutes*60_000>Date.parse(session.startsAt)))return fail("That session overlaps with another scheduled session.",409);
      joined.rsvp=(joined.rsvp??[]).filter(id=>upcoming.some(s=>s.id===id));
      joined.sessions=[...upcoming,{...session,id:crypto.randomUUID()}];return saved({saved:true});
    }
    if(action==="cancel") {
      if(!joined.sessions?.some(s=>s.id===p.id))return missing();
      joined.sessions=joined.sessions.filter(s=>s.id!==p.id);joined.rsvp=(joined.rsvp??[]).filter(id=>id!==p.id);return saved({saved:true});
    }
    return invalid();
  }
  if (path==="/study") {
    if(!joined) return missing();
    return studyMutation(state,joined,p,now)??saved({saved:true});
  }
  if(action==="create") {
    const name=cleanCanopyPlanText(p.name,48,2);
    if(!name) return invalid("Use a group name of 2–48 characters without contact details or links.");
    if(state.rooms.filter(r=>r.host).length>=8) return fail("Make space before creating another preview group.",429);
    const id=crypto.randomUUID(),code=linkCode(),publicGroup=p.publicGroup===true;
    const room={...initialClock,id,name,code,publicGroup,goal:null,host:true,members:[{seat:1,you:true}],collaboration:publicGroup?null:{agenda:"",tasks:[]}};
    state.rooms.push(room); return saved({room:clientRoom(room,now),code});
  }
  if(action==="join"||action==="join-public") {
    const room=state.rooms.find(r=>action==="join"?typeof p.code==="string"&&r.code===p.code.trim().toLowerCase():r.publicGroup&&r.id===p.room);
    if(!room||state.blocked.includes(room.id)) return missing();
    if(!room.members.some(m=>m.you)) {
      const seat=freeCanopySeat(room.members);
      if(!seat) return fail("This room already has eight people.",409);
      room.members.push({seat,you:true});
    }
    return saved({room:clientRoom(room,now)});
  }
  if(action==="unblock-group"&&typeof p.room==="string") {
    state.blocked=state.blocked.filter(id=>id!==p.room);return saved({unblocked:true});
  }
  if(!joined) return missing();
  const room=joined;
  const updated=()=>saved({room:clientRoom(room,now)});
  if(action==="leave"||action==="block-group") {
    if(room.host&&(action==="block-group"||p.confirmClose!==true)) return forbidden();
    delete room.leagueSince;delete room.rsvp;
    if(room.host) state.rooms=state.rooms.filter(r=>r.id!==room.id);
    else room.members=room.members.filter(m=>!m.you);
    if(action==="block-group"&&!state.blocked.includes(room.id)) state.blocked.push(room.id);
    state.logs=state.logs.filter(l=>l.room!==room.id);
    return saved({left:true});
  }
  if(action==="report-group") {
    if(!canopyReportReasons.some(([reason])=>reason===p.reason)) return invalid();
    state.reports[room.id]=p.reason as string;
    // Preview reports are not sent anywhere and can't accumulate unboundedly.
    const reports=Object.entries(state.reports).slice(-30);
    state.reports=Object.fromEntries(reports);
    return saved({reported:true});
  }
  if(action==="new-invite"&&room.host) {room.code=linkCode();return saved({code:room.code});}
  if(action==="make-private"&&room.host) {
    room.publicGroup=false;
    room.collaboration??={agenda:"",tasks:[]};return updated();
  }
  if(action==="agenda"||action==="task-add"||action==="task-state"||action==="task-remove") {
    if(room.publicGroup||!room.collaboration) return forbidden();
    const plan=room.collaboration;
    if(action==="agenda") {
      if(!room.host) return forbidden();
      const text=cleanCanopyPlanText(p.text,160);
      if(text===undefined) return invalid("Use plain text without contact details or links.");
      plan.agenda=text;return updated();
    }
    if(action==="task-add") {
      const title=cleanCanopyPlanText(p.text,120,2);
      if(title===undefined) return invalid("Use plain text without contact details or links.");
      if(plan.tasks.length>=30) return fail("This group already has 30 project tasks.",409);
      plan.tasks.push({id:crypto.randomUUID(),title,done:false,removable:true});return updated();
    }
    const task=plan.tasks.find(t=>t.id===p.task);
    if(!task) return fail("That task is no longer available.",404);
    if(action==="task-state"&&typeof p.done==="boolean") {task.done=p.done;return updated();}
    if(action==="task-remove"&&task.removable) {plan.tasks=plan.tasks.filter(t=>t.id!==p.task);return updated();}
    return forbidden();
  }
  if(typeof action==="string"&&["start","pause","resume","finish","reset"].includes(action)) {
    if(!room.host) return forbidden();
    const stale=()=>fail("The timer has already changed. Try again after it refreshes.",409);
    if(action==="start"&&p.untimed===true) {
      if(room.status!=="ready") return stale();
      Object.assign(room,{status:"running",untimed:true,startedAt:now,elapsedMs:0,remainingMs:1,deadline:null});return updated();
    }
    if(room.untimed) {
      const elapsed=(room.elapsedMs??0)+(room.startedAt!==undefined?Math.max(0,now-room.startedAt):0);
      if(action==="pause"&&room.status==="running") Object.assign(room,{status:"paused",elapsedMs:elapsed,startedAt:undefined});
      else if(action==="resume"&&room.status==="paused") Object.assign(room,{status:"running",startedAt:now});
      else if(action==="finish"&&(room.status==="running"||room.status==="paused")) Object.assign(room,{status:"finished",elapsedMs:elapsed,startedAt:undefined});
      else if(action==="reset"&&room.status==="finished") {
        delete room.untimed;delete room.startedAt;delete room.elapsedMs; Object.assign(room,initialClock);
      } else return stale();
      return updated();
    }
    const selected=action==="start"&&canopyPreviewDurations.some(n=>n===p.minutes)?Number(p.minutes)*60_000:room.durationMs;
    const from=visibleTimer(room,now);
    const next=transitionTimer({...from,remainingMs:from.status==="ready"?selected:from.remainingMs},action as TimerAction,now,selected);
    if(!next) return stale();
    Object.assign(room,next,{durationMs:selected});return updated();
  }
  return invalid("That preview action isn’t available.");
}
