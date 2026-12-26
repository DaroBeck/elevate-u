"use client";

import Link from "next/link";
import { Armchair, ArrowUpRight, CheckCircle2, Coffee, Headphones, Maximize2, Minimize2, Pause, Play, Square, Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useAccountOwner } from "@/components/auth/AccountStatus";
import {GrowingPlant,PlantPicker} from "@/components/studyTimer/FocusPlant";
import {speciesFor} from "@/lib/forest";
import { getTimer, useTimer, useSummary } from "@/components/studyTimer/studyTimerStore";
import { subjectForPath, useNow, useTimerActions } from "@/components/studyTimer/useStudyTimer";
import { customSubject, elapsedMs, formatClock, remainingMs, type TimerMode, type TimerSubject } from "@/lib/studyTimer";
import { collectibleUnlocked, roomBreakReminder, roomPlanChoices, roomSounds, roomStyles, roomWindows, type RoomPreferences } from "@/lib/studyRoom";
import type { PlannerEntry } from "@/lib/studyPlanner";
import type { StudySubject } from "@/lib/studyWorkspace";
import { quickFocus, useLegacyFocusRun } from "./FocusTimer";
import { usePlannedStudy } from "./plannedStudyStorage";
import { createRoomAmbience } from "./roomAmbience";
import { StudyRoomScene } from "./StudyRoomScene";
import { useRoomPreferences } from "./studyRoomStorage";
import { StudyRoomStudio } from "./StudyRoomStudio";
import { useStudyRewards } from "./studyRewardsStorage";
import "./study-room.css";

const general = customSubject("Independent study")!;
const modes: {label: string; value: TimerMode}[] = [
  {label:"Stopwatch",value:"stopwatch"}, {label:"Countdown",value:"countdown"}, {label:"Pomodoro",value:"pomodoro"},
];
const emptyEntries: readonly PlannerEntry[] = [];

/** The room only controls the site-wide timer, never a second running clock. */
export function StudyRoom(props: {userId:string; subjects:readonly StudySubject[]; entries?:readonly PlannerEntry[]}) {
  // A profile switch unmounts private input, dialogs and audio.
  return <Room key={props.userId} {...props} />;
}

function Room({userId, subjects, entries=emptyEntries}:{userId:string;subjects:readonly StudySubject[]; entries?:readonly PlannerEntry[]}) {
  const {preferences:room, update} = useRoomPreferences(userId);
  const [seed,setSeed]=useState<number>(),[seedGoal,setSeedGoal]=useState(10);
  const [error,setError] = useState("");
  const {medals}=useStudyRewards(userId);
  const sceneRoom=collectibleUnlocked(room.collectible,medals)?room:{...room,collectible:"none" as const};
  const [prep,setPrep]=useState<readonly string[]>([]);
  const [acknowledged,setAcknowledged]=useState<{session:string;interval:number;milestone:number}|null>(null);
  const edit = (patch: Partial<RoomPreferences>) => { if (!update(patch)) setError("Your room changes could not be saved. Check browser storage."); else setError(""); };
  const timer = useTimer();
  const timerOwner = useAccountOwner();
  const summary = useSummary();
  const actions = useTimerActions();
  const legacyRun = useLegacyFocusRun(userId);
  const plannedRun = usePlannedStudy(userId);
  const occupied = Boolean(legacyRun || (plannedRun && !plannedRun.receipt));
  const now=useNow(true);
  const session=timer.session;
  const subjectChoices = new Map<string,TimerSubject>();
  for (const s of subjects) subjectChoices.set(s.path,{key:s.path,name:s.name,detail:[s.board,s.level].filter(Boolean).join(" ")});
  subjectChoices.set(general.key,general);
  const planChoices=roomPlanChoices(entries,new Date(now));
  const plan=planChoices.find(row=>row.id===room.planId);
  const planSubject=plan?.subjectKey ? subjectChoices.get(plan.subjectKey) ?? subjectForPath(plan.subjectKey) : undefined;
  if(planSubject) subjectChoices.set(planSubject.key,planSubject);
  const selected = planSubject ?? subjectChoices.get(room.subjectKey) ?? [...subjectChoices.values()][0] ?? general;
  const time = session ? session.phase==="break" ? Math.max(0,(session.breakEndsAt ?? now)-now) : remainingMs(session,now) ?? elapsedMs(session,now)
    : timer.mode==="countdown" ? timer.countdownMinutes*60_000 : timer.mode==="pomodoro" ? timer.focusMinutes*60_000 : 0;
  const task=plan?.title ?? room.task.trim();
  const ack=acknowledged?.session===session?.id&&acknowledged?.interval===room.breakEvery?acknowledged?.milestone??0:0;
  const reminder=session?.runningSince&&session.phase!=="break"&&timer.mode!=="pomodoro"?roomBreakReminder(elapsedMs(session,now),room.breakEvery,ack):0;
  function acknowledgeBreak(pause=false){
    if(session)setAcknowledged({session:session.id,interval:room.breakEvery,milestone:reminder});
    if(pause)actions.pause();
  }
  const full=useRef<HTMLDialogElement>(null);
  const focusButton=useRef<HTMLButtonElement>(null);
  // The standard session summary sits outside the immersive top layer.
  useEffect(()=>{if(summary && full.current?.open) full.current.close();},[summary]);
  const leave = () => full.current?.close();
  const openTimer = () => {leave();actions.open("timer");};
  function startRoomTimer() {
    // Recheck immediately in case the shared timer was started from another tab
    // after this view rendered. Never switch away from someone’s active session.
    if (!timerOwner) return;
    if (getTimer(timerOwner).session || quickFocus(userId,25,false)==="busy") {
      setError("A study session is already active. Finish it before starting another.");
      return;
    }
    setError("");actions.start(selected,task||undefined,plan?.sourceHref,plan?.planKey?.startsWith("assignment:")?plan.planKey.slice(11):undefined,{species:seed,goalMinutes:seedGoal});
  }

  const soundRef=useRef<Awaited<ReturnType<typeof createRoomAmbience>>|null>(null);
  const generation=useRef(0);
  const [playing,setPlaying]=useState(false);
  const [soundError,setSoundError]=useState("");
  function stopSound(){
    generation.current++;
    soundRef.current?.stop();
    soundRef.current=null;
    setPlaying(false);
  }
  async function toggleSound() {
    if(playing || soundRef.current) {stopSound();return;}
    const ticket=++generation.current;
    setPlaying(true);setSoundError("");
    try {
      const audio=await createRoomAmbience(room.sound,room.volume);
      if(ticket!==generation.current) {audio.stop();return;}
      soundRef.current=audio;
    } catch {if(ticket===generation.current){setPlaying(false);setSoundError("Couldn’t play the sound. Try again or use silent mode.");}}
  }
  useEffect(()=>()=>{generation.current++;soundRef.current?.stop();soundRef.current=null;},[]);

  const soundControls=(mini=false)=><div className={"study-room-audio"+(mini?" study-room-audio-mini":"")}>
    <button className="hub-soft study-room-audio-toggle" type="button" onClick={toggleSound} aria-pressed={playing}>{playing?<Volume2 size={18}/>:<VolumeX size={18}/>} {playing?"Mute ambience":"Play ambience"}</button>
    {!mini&&<label className="study-room-field"><span>Soundscape</span><select value={room.sound} onChange={e=>{stopSound();edit({sound:e.target.value as RoomPreferences["sound"]});}}>
      {Object.entries(roomSounds).map(([key,label])=><option key={key} value={key}>{label}</option>)}
    </select></label>}
    <label className="study-room-volume"><span>Volume</span><input aria-label="Ambience volume" type="range" min="0" max="100" step="5" value={room.volume} onChange={e=>{const volume=Number(e.target.value);edit({volume});soundRef.current?.volume(volume);}}/><span className="tabular-nums">{room.volume}%</span></label>
    {soundError&&<p role="status" className="text-xs text-secondary">{soundError}</p>}
  </div>;

  const timerControls = (immersive=false) => <section className={"study-room-timer "+(immersive?"study-room-timer-immersive":"")} aria-label="Study timer and current task">
    <div className="study-room-timer-heading"><span className="study-room-kicker">Your focus session</span><span className="study-room-session-status">{session ? session.phase==="break"?"On a break":session.runningSince?"Studying":"Paused":occupied?"Another session is active":"Ready when you are"}</span></div>
    <div className="study-room-time-row">
      <p className="study-room-timer-digits" aria-live="off">{formatClock(time)}</p>
      <div className="study-room-timer-subject">
        <p className="text-sm font-bold">{session?.subject.name ?? selected.name}</p>
        <p className="text-xs text-secondary">{session?.subject.detail ?? selected.detail ?? "Personal focus"}</p>
      </div>
    </div>
    {session?.planting&&<GrowingPlant compact plant={session.planting} activeMs={elapsedMs(session,now)} paused={!session.runningSince} onBreak={session.phase==="break"}/>}
    <p className="study-room-goal"><span className="text-xs text-secondary">Room goal</span><strong>{task || "One thing at a time."}</strong></p>
    {reminder>0&&<div className="room-rest-prompt" role="status"><Coffee size={19}/><div><strong>Time for a small break?</strong><p>You can look away, stretch, or get some water. Your plants and rewards are safe.</p><div className="flex flex-wrap gap-1 mt-2"><button type="button" className="hub-soft" onClick={()=>acknowledgeBreak(true)}>Pause now</button><button type="button" className="hub-soft" onClick={()=>acknowledgeBreak()}>Keep going for now</button></div></div></div>}
    {!session&&!occupied&&<div className="study-room-switches" role="group" aria-label="Timer format">
      {modes.map(mode=><button type="button" key={mode.value} aria-pressed={timer.mode===mode.value} className="study-room-chip" onClick={()=>actions.setMode(mode.value)}>{mode.label}</button>)}
    </div>}
    {!session&&!occupied&&timer.mode!=="stopwatch"&&<div className="study-room-duration">
      <label className="study-room-field"><span>{timer.mode==="pomodoro"?"Focus minutes":"Minutes"}</span><select value={timer.mode==="pomodoro"?timer.focusMinutes:timer.countdownMinutes} onChange={e=>actions.setMinutes(timer.mode==="pomodoro"?{focusMinutes:Number(e.target.value)}:{countdownMinutes:Number(e.target.value)})}>
        {[...new Set([...(timer.mode==="pomodoro"?[15,20,25,30,45,50]:[10,15,20,25,30,45,60,90,120]),timer.mode==="pomodoro"?timer.focusMinutes:timer.countdownMinutes])].sort((a,b)=>a-b).map(m=><option key={m} value={m}>{m} min</option>)}
      </select></label>
      {timer.mode==="pomodoro"&&<label className="study-room-field"><span>Break</span><select value={timer.breakMinutes} onChange={e=>actions.setMinutes({breakMinutes:Number(e.target.value)})}>{[...new Set([3,5,10,15,timer.breakMinutes])].sort((a,b)=>a-b).map(m=><option key={m} value={m}>{m} min</option>)}</select></label>}
    </div>}
    {!session&&!occupied&&<PlantPicker compact species={seed} automatic={speciesFor(selected.name)} onChange={setSeed} goalMinutes={seedGoal} onGoalChange={setSeedGoal} stopwatch={timer.mode==="stopwatch"}/>}
    <div className="study-room-timer-actions">
      {session ? <>
        <button className="study-room-primary" type="button" onClick={session.runningSince?actions.pause:actions.resume}>{session.runningSince?<Pause size={18}/>:<Play size={18}/>} {session.runningSince?"Pause":session.phase==="break"?"Next focus block":"Resume"}</button>
        <button type="button" className="hub-soft" onClick={()=>{leave();actions.finish();}}><Square size={15}/>Finish</button>
      </>:occupied?<Link className="hub-soft" href="/hub?view=plan" onClick={leave}>Return to current session <ArrowUpRight size={16}/></Link>:
        <button type="button" className="study-room-primary" disabled={!timerOwner} onClick={startRoomTimer}><Play size={18}/>Start studying</button>}
      {!immersive&&<button type="button" className="hub-soft" onClick={openTimer}>Timer settings</button>}
    </div>
    {immersive&&error&&<p role="status" className="mt-2 text-xs text-secondary">{error}</p>}
    {occupied&&!session&&<p className="mt-2 text-xs text-secondary">Finish the existing session before starting another to avoid counting the same time twice.</p>}
    {plan?.sourceHref&&<Link className="hub-link mt-3" href={plan.sourceHref} onClick={leave}>Open planned resource <ArrowUpRight size={16}/></Link>}
  </section>;

  return <section className="study-room space-y-4" aria-labelledby="room-title">
    <header className="study-room-header">
      <div><div className="study-room-kicker"><Armchair size={17}/> My Desk / Your space</div><h2 id="room-title" className="text-2xl font-bold tracking-tight sm:text-3xl mt-1">My Study Room</h2><p className="mt-1 text-sm text-secondary">A quiet place to settle in, make your own, and get one thing done.</p></div>
      <button ref={focusButton} type="button" className="hub-soft" onClick={()=>{try{full.current?.showModal();}catch{setError("Full-screen focus is unavailable in this browser.");}}}><Maximize2 size={17}/>Full-screen focus</button>
    </header>
    <div className="study-room-main hub-card">
      <div className="study-room-scene-wrap"><StudyRoomScene room={sceneRoom} now={Math.floor(now/60_000)*60_000}/><span className="study-room-scene-label">{roomStyles[room.style].label} · {roomWindows[room.window]}</span></div>
      {timerControls()}
    </div>
    <div className="study-room-config">
      <section className="hub-card study-room-panel room-ritual">
        <div className="flex flex-wrap gap-2 justify-between"><div><div className="study-room-kicker"><CheckCircle2 size={16}/>Optional focus ritual</div><h3 className="font-bold">Ease into studying</h3><p className="text-xs text-secondary">A few small steps before you begin. Don’t wait for everything to be perfect.</p></div><span className="room-ritual-count">{prep.length}/3 ready</span></div>
        <div className="room-ritual-items">{([["goal","Pick one achievable goal"],["resources","Get the resources you need"],["distractions","Set distracting tabs aside"]] as const).map(([key,label])=><label key={key}><input type="checkbox" checked={prep.includes(key)} onChange={e=>setPrep(current=>e.target.checked?[...current,key]:current.filter(x=>x!==key))}/><span>{label}</span></label>)}</div>
        <div className="room-ritual-foot"><label className="study-room-field"><span>Gentle break reminder</span><select value={room.breakEvery} onChange={e=>{edit({breakEvery:Number(e.target.value) as RoomPreferences["breakEvery"]});setAcknowledged(null);}}><option value={0}>Off</option>{[20,30,45,60].map(value=><option key={value} value={value}>Every {value} focus minutes</option>)}</select></label><p className="text-xs text-secondary">Optional and on this page only. Pomodoro already has break prompts.</p><button type="button" className="hub-soft" onClick={()=>setPrep([])}>Reset ritual</button></div>
      </section>
      <section className="hub-card study-room-panel">
        <h3 className="font-bold">What are you working on?</h3>
        <p className="mt-1 text-xs text-secondary">Set a goal for this room or choose a task from your plan. Finishing the timer logs your time, not the task’s completion.</p>
        <label className="study-room-field mt-3"><span>Study task</span><select value={plan?.id??""} onChange={e=>edit({planId:e.target.value})}>
          <option value="">Write my own goal</option>
          {planChoices.map(entry=><option value={entry.id} key={entry.id}>{entry.date} · {entry.time} · {entry.title}</option>)}
        </select></label>
        {!plan&&<label className="study-room-field mt-2"><span>My goal for this session</span><input type="text" placeholder="e.g. Practice integration" value={room.task} onChange={e=>edit({task:e.target.value})} maxLength={140}/></label>}
        {!plan&&<div className="room-goal-suggestions">{["Learn one topic","Review mistakes","Finish practice questions","Make a summary"].map(goal=><button className="study-room-chip" key={goal} type="button" onClick={()=>edit({task:goal})}>{goal}</button>)}</div>}
        <label className="study-room-field mt-3"><span>Track time for</span><select value={session?.subject.key??selected.key} disabled={Boolean(session||planSubject)} onChange={e=>edit({subjectKey:e.target.value})}>
          {session && !subjectChoices.has(session.subject.key)&&<option value={session.subject.key}>{session.subject.name}</option>}
          {[...subjectChoices.values()].map(subject=><option key={subject.key} value={subject.key}>{subject.name}{subject.detail?" · "+subject.detail:""}</option>)}
        </select></label>
        {session&&<p className="mt-1 text-xs text-secondary">You can change the subject after finishing your current session.</p>}
        <Link className="hub-link mt-3" href="/hub?view=plan">Open study plan <ArrowUpRight size={16}/></Link>
      </section>
      <section className="hub-card study-room-panel">
        <h3 className="flex items-center gap-2 font-bold"><Headphones size={18} className="text-accent"/>Make it quiet</h3>
        <p className="mt-1 text-xs text-secondary">Gentle sounds made in your browser. Audio starts only when you press play and stops when you leave.</p>
        {soundControls()}
      </section>
      <StudyRoomStudio owner={userId} room={room} medals={medals} edit={edit} stopSound={stopSound}/>
    </div>
    {error&&<p role="status" className="rounded-lg border border-rose-500/30 p-3 text-sm">{error}</p>}
    <p className="text-xs text-secondary">Your rooms, layout settings and goals are saved for this profile on this device. Study time is tracked by your existing study timer. Take breaks whenever you need them.</p>
    <dialog ref={full} className="study-room-full" aria-label="Full-screen study room" onClose={()=>focusButton.current?.focus()}>
      <div className="study-room-full-wrap">
        <header className="study-room-full-head"><span className="study-room-kicker"><Armchair size={18}/>My Study Room</span><button type="button" autoFocus className="hub-soft" onClick={leave}><Minimize2 size={17}/>Exit full screen</button></header>
        <div className="study-room-full-art"><StudyRoomScene room={sceneRoom} now={Math.floor(now/60_000)*60_000}/></div>
        {timerControls(true)}
        {soundControls(true)}
        <p className="text-xs text-secondary text-center">A pause is always okay. Your timer keeps working if you leave the room.</p>
      </div>
    </dialog>
  </section>;
}
