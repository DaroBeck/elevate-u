"use client";

import Link from "next/link";
import {useRouter,useSearchParams} from "next/navigation";
import {useCallback,useEffect,useMemo,useRef,useState,useSyncExternalStore} from "react";
import {ArrowRight,BookOpen,CalendarDays,CheckCircle,Clock3,Focus,Maximize2,NotebookPen,Pause,Play,Square,X} from "lucide-react";
import {emptyAssignmentSnapshot,readAssignments,subscribeAssignments} from "@/lib/studentAssignmentsStorage";
import {focusLaunchChoices,focusResourceHref} from "@/lib/focusLaunch";
import type {HubFirstStep} from "@/lib/hubFirstStep";
import {customSubject,elapsedMs,formatClock,remainingMs,type TimerMode} from "@/lib/studyTimer";
import {pausePlannedClock,plannedFocusReceipt,plannedPaperKey,plannedRemaining,plannedRunHref,plannerStorageKey,resumePlannedClock} from "@/lib/plannedStudy";
import {parsePlanner,type PlannerEntry} from "@/lib/studyPlanner";
import type {StudySubject} from "@/lib/studyWorkspace";
import {MindfulPause} from "@/components/studyTimer/MindfulPause";
import {PlantPicker,GrowingPlant} from "@/components/studyTimer/FocusPlant";
import {validSpecies} from "@/lib/focusPlant";
import {speciesFor} from "@/lib/forest";
import {FocusDashboard} from "./FocusDashboard";
import {getTimer,useSummary,useTimer} from "@/components/studyTimer/studyTimerStore";
import {useNow,useTimerActions} from "@/components/studyTimer/useStudyTimer";
import {quickFocus,useLegacyFocusRun} from "@/components/hub/FocusTimer";
import {changePlannedClock,finishPlannedStudy,preparePlannedStudy,readPlannedStudy,usePlannedStudy} from "@/components/hub/plannedStudyStorage";

export function FocusLaunch({owner,subjects,entries,paused,examDates,now,today,step,busy}:{owner:string;subjects:readonly StudySubject[];entries:readonly PlannerEntry[];paused:readonly string[];examDates:readonly string[];now:number;today:string;step?:HubFirstStep;busy?:boolean}){
  const router=useRouter(),timer=useTimer(),summary=useSummary(),actions=useTimerActions(),planned=usePlannedStudy(owner),legacy=useLegacyFocusRun(owner);
  const assignments=useSyncExternalStore(subscribeAssignments,useCallback(()=>readAssignments(owner),[owner]),emptyAssignmentSnapshot);
  const params=useSearchParams(),requested=params.get("assignmentId")??undefined,planId=params.get("planId")??undefined;
  const choices=useMemo(()=>focusLaunchChoices({subjects,entries,paused,now,today,step,busy,assignments,selectedAssignmentId:requested}),[subjects,entries,paused,now,today,step,busy,assignments,requested]);
  const requestKey=planId?"plan:"+planId:requested;
  const [picked,setPicked]=useState<{query:string|undefined;id:string}>({query:requestKey,id:""}),[goal,setGoal]=useState(""),[subject,setSubject]=useState(""),[minutes,setMinutes]=useState<number>(),[error,setError]=useState(""),[notice,setNotice]=useState(""),[mode,setMode]=useState<TimerMode>("countdown"),[shortBreak,setShortBreak]=useState(5),[longBreak,setLongBreak]=useState(15),[longEvery,setLongEvery]=useState(4),[externalSubject,setExternalSubject]=useState(""),[guard,setGuard]=useState(false);
  const seedQuery=params.get("seed");
  const requestedSeed=seedQuery!==null&&validSpecies(Number(seedQuery))?Number(seedQuery):undefined;
  const [seedState,setSeedState]=useState<{query:string|null;seed:number|undefined}>({query:seedQuery,seed:requestedSeed}),[seedGoal,setSeedGoal]=useState(10);
  const seed=seedState.query===seedQuery?seedState.seed:requestedSeed;
  const setSeed=(value:number|undefined)=>setSeedState({query:seedQuery,seed:value});
  const selection=picked.query===requestKey?picked.id:"";
  const setSelection=(id:string)=>setPicked({query:requestKey,id});
  const selected=choices.find(c=>c.id===selection)??(planId?choices.find(c=>c.id==="plan:"+planId)??choices.find(c=>c.id==="custom"):requested?choices.find(c=>c.id==="assignment:"+requested||c.block?.planKey==="assignment:"+requested):undefined)??choices[0];
  const selectedSubject=subjects.find(s=>s.path===subject&&!paused.includes(s.path));
  const recentCustom=timer.recent.find(s=>s.key===subject&&s.key.startsWith("custom:"));
  const chosenSubject=selected.id==="custom"?(subject==="external"?customSubject(externalSubject)||customSubject("Independent study")!:subject?selectedSubject?{key:selectedSubject.path,name:selectedSubject.name,detail:[selectedSubject.board,selectedSubject.level].join(" · ")}:recentCustom??customSubject("Independent study")!:selected.subject):selected.subject;
  const task=(selected.id==="custom"?goal.trim():selected.title)||"Independent study";
  const duration=selected.block?selected.minutes:minutes??selected.minutes;
  const dialog=useRef<HTMLDialogElement>(null),openButton=useRef<HTMLButtonElement>(null);
  const wallTime=useNow(Boolean(timer.session||planned));
  const running=Boolean(timer.session||planned&&!planned.receipt),oldSession=Boolean(legacy&&!running);
  const activeTitle=planned?.block.title??timer.session?.activity??timer.session?.subject.name;
  const plannedPaper=planned&&plannedPaperKey(planned.block);
  const activeResource=planned?plannedRunHref(planned):timer.session?.resourceHref;
  const onBreak=timer.session?.phase==="break";
  const activeClock=planned?plannedRemaining(planned,wallTime):timer.session?onBreak?Math.max(0,(timer.session.breakEndsAt??wallTime)-wallTime):remainingMs(timer.session,wallTime)??elapsedMs(timer.session,wallTime):0;
  const activePaused=planned?planned.deadline===null:!timer.session?.runningSince;
  const close=()=>{dialog.current?.close();openButton.current?.focus();};
  useEffect(()=>{if(summary||!running)dialog.current?.close();},[summary,running]);
  useEffect(()=>{if(!guard)return;const listener=()=>{if(document.hidden&&dialog.current?.open){const current=getTimer(owner);if(current.session?.runningSince){actions.pause();setNotice("Focus paused when you left this tab. Resume when you are ready.");}}};document.addEventListener("visibilitychange",listener);return()=>document.removeEventListener("visibilitychange",listener);},[guard,owner,actions]);
  function openFocus(){try{if(!dialog.current?.open)dialog.current?.showModal();}catch{setError("Full-screen focus is unavailable. Use the controls below.");}}
  function start(){
    setError("");setNotice("");
    try {
      if(getTimer(owner).session||readPlannedStudy(owner)||quickFocus(owner,25,false)==="busy"){setError("Finish or resume the existing timer before starting another session.");return;}
      if(selected.block){
        const current=parsePlanner(localStorage.getItem(plannerStorageKey(owner))??"[]").find(block=>block.id===selected.block?.id);
        if(!current||current.status==="done"||current.status==="skipped"||JSON.stringify(current)!==JSON.stringify(selected.block)){setError("This calendar block has changed. Select the current block again.");return;}
        const result=preparePlannedStudy(owner,current,selected.subject.name,examDates,Date.now(),seed);
        if(!result.ok){setError("Couldn’t start this planned session. Check your storage and existing timer.");return;}
        const href=plannedRunHref(result.run);
        if(plannedPaperKey(current)&&href){router.push(href);return;}
      }else{
        if(mode!=="stopwatch"&&(!Number.isInteger(duration)||duration<5||duration>120)){setError("Choose a duration between 5 and 120 minutes.");return;}
        if(selected.id==="custom"&&subject==="external"&&!customSubject(externalSubject)){setError("Enter a subject or activity name.");return;}
        actions.setMode(mode);actions.setMinutes({countdownMinutes:duration,focusMinutes:duration,breakMinutes:shortBreak,longBreakMinutes:longBreak,longBreakEvery:longEvery});actions.start(chosenSubject,task,focusResourceHref(selected.href),selected.taskId,{species:seed,goalMinutes:seedGoal});
        if(!getTimer(owner).session){setError("The timer could not be saved in this browser.");return;}
      }
      openFocus();
    }catch{setError("Couldn’t start the study session on this device.");}
  }
  function togglePause(){
    if(planned&&!planned.receipt&&!plannedPaper){
      if(!changePlannedClock(owner,planned.id,current=>current.deadline===null?resumePlannedClock(current,Date.now()):pausePlannedClock(current,Date.now())))setError("Couldn’t update the planned timer.");
    }else if(timer.session){if(activePaused)actions.resume();else actions.pause();}
  }
  function finish(){
    if(planned&&!planned.receipt&&!plannedPaper){
      const result=finishPlannedStudy(owner,planned.id,plannedFocusReceipt(planned,Date.now()));
      if(result==="storage"){setError("Your time could not be saved yet. Try finishing again.");return;}
      setNotice(result==="ready"?"Time logged in Progress. Mark your calendar block Done in the session receipt below when you’re ready.":"Session finished. Check Progress and your study journal.");
      close();
    }else if(timer.session){if(actions.finish())close();else setError("Could not save this session. Your timer is still available; try again.");}
  }
  const runningControls=<div className="space-y-3">
    <div className="text-sm text-secondary">{onBreak?"Break":activePaused?"Paused":"Focusing"} · {planned?"Planned block":timer.mode==="pomodoro"?"Pomodoro":timer.mode==="stopwatch"?"Stopwatch":"Countdown"}{timer.session?.rounds!==undefined?" · "+timer.session.rounds+" round(s) completed":""}</div>
    <h3 className="text-xl font-bold break-words">{activeTitle??"Your study task"}</h3>
    {planned?.planting&&!plannedPaper&&<GrowingPlant plant={planned.planting} activeMs={planned.block.duration*60000-activeClock} paused={activePaused}/>}
    {timer.session?.planting&&!planned&&<GrowingPlant plant={timer.session.planting} activeMs={elapsedMs(timer.session,wallTime)} paused={activePaused} onBreak={onBreak}/>}
    {!plannedPaper&&<p role="timer" aria-label="Focus time remaining" className="font-mono text-5xl sm:text-7xl tabular-nums tracking-tight font-bold">{formatClock(activeClock)}</p>}
    <div className="flex flex-wrap gap-2 justify-center">
      {plannedPaper&&activeResource?<Link className="hub-primary" href={activeResource} onClick={close}>Open paper timer <ArrowRight size={16}/></Link>:<>
        <button className="hub-primary" type="button" onClick={togglePause}>{activePaused?<Play size={17}/>:<Pause size={17}/>} {onBreak?"Start next round":activePaused?"Resume":"Pause"}</button>
        <button className="hub-soft" type="button" onClick={finish}><Square size={16}/>Finish & log</button>
        {activeResource&&<Link className="hub-soft" href={activeResource} onClick={close}><BookOpen size={17}/>Open study resource</Link>}
      </>}
    </div>
    <p className="text-xs text-secondary">Leaving focus view keeps your timer running. Only actual elapsed study time is logged.</p>
    {error&&<p role="status" className="text-sm text-secondary">{error}</p>}{notice&&<p role="status" className="text-xs text-secondary">{notice}</p>}
  </div>;
  return <section className="space-y-4" aria-label="Focus launchpad">
    <div className="hub-card p-5 sm:p-7 bg-gradient-to-br from-accent/10 via-transparent to-transparent"><p className="text-sm flex items-center gap-2 text-accent font-semibold"><Focus size={19}/>My Desk / Focus</p><h2 className="mt-2 text-3xl font-bold tracking-tight">One thing at a time</h2><p className="mt-2 text-secondary text-sm">Choose one real task, settle in, and let ElevateU track the time. Your study plan and Progress stay connected.</p></div>
    {running?<div className="hub-card p-5 text-center space-y-4"><button ref={openButton} type="button" className="hub-soft" onClick={openFocus}><Maximize2 size={17}/>Open full-screen focus</button>{runningControls}</div>:oldSession?<div className="hub-card p-5"><h3 className="font-bold">You already have a focus session running</h3><p className="text-secondary text-sm mt-1">Use the existing timer controls to avoid logging the same minutes twice.</p><Link className="hub-link mt-2" href="/hub?view=plan">Open your plan <ArrowRight size={16}/></Link></div>:<div className="hub-card p-5 space-y-4">
      <h3 className="text-lg font-bold">What shall we work on?</h3>{planId&&!choices.some(c=>c.id==="plan:"+planId)&&<p role="status" className="text-sm text-secondary">This booking is not available for today’s focus. Check My Plan for the date, or choose a different task.</p>}
      <div className="flex flex-wrap gap-2">{subjects.filter(s=>!paused.includes(s.path)).map(s=><button key={s.path} type="button" className="hub-soft" aria-pressed={selected.id==="custom"&&chosenSubject.key===s.path} onClick={()=>{setSelection("custom");setSubject(s.path);setMinutes(undefined);setGoal("");}}>{s.name} <span className="text-xs text-secondary">{s.board}</span></button>)}{timer.recent.filter(s=>s.key.startsWith("custom:")).map(s=><button key={s.key} type="button" className="hub-soft" aria-pressed={selected.id==="custom"&&chosenSubject.key===s.key} onClick={()=>{setSelection("custom");setSubject(s.key);setGoal("");}}>{s.name}</button>)}</div>
      <div role="radiogroup" aria-label="Choose a focus task" className="grid gap-2">
        {choices.map(choice=><label key={choice.id} className={"flex items-start gap-3 rounded-xl border p-3 cursor-pointer "+(choice.id===selected.id?"border-accent bg-accent/10":"border-[var(--surface-border)]")}><input className="mt-1" type="radio" name="focus-choice" checked={choice.id===selected.id} onChange={()=>{setSelection(choice.id);setMinutes(undefined);setError("");}}/><span className="min-w-0 flex-1"><strong className="block break-words">{choice.title}</strong><span className="block text-secondary text-xs">{choice.detail}</span></span><span className="shrink-0 flex gap-1 text-xs text-secondary"><Clock3 size={14}/>{choice.minutes} min</span></label>)}
      </div>
      {selected.id==="custom"&&<div className="grid gap-3 sm:grid-cols-2"><label className="text-sm font-semibold">Subject<select className="mt-1 min-h-11 w-full border border-[var(--surface-border)] bg-[var(--surface)] rounded-lg p-2" value={subject||chosenSubject.key} onChange={e=>setSubject(e.target.value)}>{subjects.filter(s=>!paused.includes(s.path)).map(s=><option key={s.path} value={s.path}>{s.name} · {s.level} · {s.board}</option>)}{timer.recent.filter(s=>s.key.startsWith("custom:")&&s.key!=="custom:independent-study").map(s=><option key={s.key} value={s.key}>{s.name}</option>)}<option value="custom:independent-study">Independent study</option><option value="external">Add custom study subject</option></select></label><label className="text-sm font-semibold">My task<input maxLength={72} className="mt-1 min-h-11 w-full border border-[var(--surface-border)] bg-[var(--surface)] rounded-lg p-2" placeholder="e.g. Draft an essay" value={goal} onChange={e=>setGoal(e.target.value)}/></label>{subject==="external"&&<label className="text-sm font-semibold">Custom subject<input maxLength={40} className="mt-1 min-h-11 w-full border border-[var(--surface-border)] bg-[var(--surface)] rounded-lg p-2" value={externalSubject} onChange={e=>setExternalSubject(e.target.value)} placeholder="UCAT, music practice, school club…"/></label>}</div>}
      {!selected.block&&<div className="space-y-2"><p className="text-sm font-semibold">Timer mode</p><div role="group" aria-label="Timer mode" className="flex flex-wrap gap-2">{(["stopwatch","countdown","pomodoro"] as const).map(m=><button type="button" key={m} aria-pressed={mode===m} className={"hub-soft "+(mode===m?"border-accent bg-accent/10":"")} onClick={()=>setMode(m)}>{m==="stopwatch"?"Stopwatch":m==="countdown"?"Countdown":"Pomodoro"}</button>)}</div>{mode==="stopwatch"&&<p className="text-xs text-secondary">Count up until you finish. Your pauses are excluded.</p>}{mode==="pomodoro"&&<div className="grid gap-2 sm:grid-cols-3">{([["Short break",shortBreak,setShortBreak,[3,5,10,15]],["Long break",longBreak,setLongBreak,[10,15,20,30]],["Long break every",longEvery,setLongEvery,[2,3,4,5,6]]] as const).map(([label,value,set,options])=><label key={label} className="text-sm font-semibold">{label}<select className="mt-1 min-h-10 w-full rounded-lg border border-[var(--surface-border)] bg-[var(--surface)] p-2" value={value} onChange={e=>set(Number(e.target.value))}>{options.map(n=><option key={n} value={n}>{n}{label==="Long break every"?" rounds":" min"}</option>)}</select></label>)}</div>}</div>}
      {!selected.block&&mode!=="stopwatch"&&<div className="space-y-2"><p className="text-sm font-semibold">{mode==="pomodoro"?"Focus interval":"Time for this session"}</p><div className="flex flex-wrap gap-2" role="group" aria-label="Focus duration">{[...new Set([5,10,15,25,45,60,selected.minutes])].sort((a,b)=>a-b).map(m=><button type="button" key={m} className={"hub-soft "+(duration===m?"border-accent bg-accent/10":"")} aria-pressed={duration===m} onClick={()=>setMinutes(m)}>{m} min</button>)}</div><label className="text-sm flex items-center gap-2">Custom minutes<input type="number" min={5} max={120} className="hub-soft w-24" value={duration} onChange={e=>setMinutes(Number(e.target.value))}/></label></div>}
      {(!selected.block||!plannedPaperKey(selected.block)&&selected.block.duration>=5)&&<PlantPicker species={seed} automatic={speciesFor(chosenSubject.name)} onChange={setSeed} goalMinutes={seedGoal} onGoalChange={setSeedGoal} stopwatch={!selected.block&&mode==="stopwatch"}/>}
      {!selected.block&&<label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={guard} onChange={e=>setGuard(e.target.checked)}/><span>Focus guard: pause if I leave this tab during full-screen focus.<small className="block text-xs text-secondary">Optional. Turn off when using other apps or PDFs. This website cannot block device apps.</small></span></label>}
      <div className="flex flex-wrap items-center gap-2"><button ref={openButton} className="hub-primary" type="button" onClick={start}><Play size={17}/>Start studying</button><Link href="/hub?view=plan" className="hub-soft"><CalendarDays size={17}/>Open plan</Link></div>
      {error&&<p role="status" className="text-sm text-secondary">{error}</p>}
    </div>}
    {!running&&!oldSession&&<MindfulPause/>}
    {notice&&<p className="hub-card p-4 flex items-center gap-2 text-sm" role="status"><CheckCircle size={18}/>{notice}</p>}
    <FocusDashboard owner={owner} subjects={subjects} assignments={assignments} now={now}/>
    <div className="hub-card p-4 flex flex-wrap justify-between items-center gap-2"><div><h3 className="font-bold">Take a moment to reflect</h3><p className="text-sm text-secondary">Your next step belongs in your study journal, not in another timer.</p></div><Link href="/hub?view=journal" className="hub-soft"><NotebookPen size={16}/>Study journal</Link></div>
    <dialog ref={dialog} onClose={()=>openButton.current?.focus()} className="fixed inset-0 m-0 h-dvh max-h-dvh w-screen max-w-none bg-[var(--surface)] text-foreground border-0 p-0">
      <div className="flex min-h-full flex-col bg-gradient-to-br from-accent/10 via-transparent to-transparent p-5"><header className="flex items-center justify-between gap-2"><span className="flex items-center gap-2 font-semibold text-accent"><Focus size={20}/>ElevateU Focus</span><button autoFocus type="button" className="hub-soft" onClick={close}><X size={17}/>Exit focus</button></header><div className="m-auto w-full max-w-xl rounded-3xl text-center p-6 sm:p-10">{runningControls}</div><p className="text-center text-xs text-secondary pb-3">Rest is part of studying. Finish whenever you need to.</p></div>
    </dialog>
  </section>;
}
