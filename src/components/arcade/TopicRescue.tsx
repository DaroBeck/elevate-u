"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, CheckCircle2, ChevronRight, HeartHandshake, Leaf, Lightbulb, RotateCcw, Sprout, Trees, X } from "lucide-react";
import { arcadePilotCourses, getArcadeQuestions, type ArcadeQuestion } from "@/lib/arcadeQuestions";
import { actOnRescueRound, beginRescueRound, rescueChoiceOrder, rescueCourse, rescueQuestions, rescueRanks, rescueRecommendations, rescueStats, rescueSummary, type RescueDifficulty, type RescueRound, type RescueStep } from "@/lib/topicRescue";
import type { StudySubject } from "@/lib/studyWorkspace";
import { useQuickRunway } from "@/components/hub/ExamRunway";
import { rescueActionTime, saveRescueProfile, useRescueProfile } from "./topicRescueStorage";
import styles from "./TopicRescue.module.css";

const difficulties=[{value:"mixed",label:"Mixed"},{value:1,label:"Warm-up"},{value:2,label:"Core"},{value:3,label:"Stretch"}] as const;
const repairNames=["Fresh spring water","Stone pathway","Wildflower meadow","Shelter tree","Bird sanctuary","Orchard blossoms","Golden garden lantern"];

/** An original illustrated restoration scene. Incorrect answers never remove an earned repair. */
function RescueScene({restored,total,complete=false}:{restored:number;total:number;complete?:boolean}){
  const stage=Math.min(7,Math.floor(restored/Math.max(1,total)*7));
  return <div className={styles.scene}>
    <svg viewBox="0 0 740 320" className={styles.landscape} role="img" aria-label={`Rescue garden: ${restored} of ${total} questions restored, ${stage} of seven visible garden features repaired`}>
      <defs><linearGradient id="rescueSky" x1="0" y1="0" x2="0" y2="1"><stop stopColor={stage>3?"#bde3e2":"#d9e1d5"}/><stop offset="1" stopColor={stage>3?"#f8e7bd":"#efddbd"}/></linearGradient><linearGradient id="rescueGrass" x1="0" y1="0" x2="0" y2="1"><stop stopColor={stage>2?"#aec89b":"#c5c9a4"}/><stop offset="1" stopColor={stage>2?"#7b9e72":"#9eac87"}/></linearGradient></defs>
      <rect width="740" height="320" fill="url(#rescueSky)"/>
      <circle cx="588" cy="64" r="31" fill={stage>4?"#f8d796":"#e2cfaa"}/>
      <path d="M38 76q12-16 24-2 16-12 30 1m332-15q11-12 21 0 12-11 25-2" stroke="#fffaf0" strokeOpacity=".85" strokeWidth="3" strokeLinecap="round" fill="none"/>
      <path d="M0 148q125-115 265 2 143-86 258-27 110-76 217 25v172H0Z" fill={stage>3?"#91ac83":"#adb799"}/>
      <path d="M0 196q110-82 303-20 176-64 437 20v124H0Z" fill={stage>2?"#a2be90":"#b6be99"}/>
      <path d="M0 222q172-62 350-15 194-36 390 20v93H0Z" fill="url(#rescueGrass)"/>
      <g opacity={stage>=1?1:.42} className={styles.repair}>
        <ellipse cx="490" cy="210" rx="111" ry="42" fill="#a6ac8e"/>
        <ellipse cx="490" cy="206" rx="102" ry="35" fill={stage>=1?"#83b8bc":"#a9ad9b"}/>
        {stage>=1&&<><path d="M433 198q16-8 30 0m30 15q22 5 45-4m5-15h23" stroke="#d8eee4" strokeWidth="3" strokeLinecap="round" fill="none"/><g fill="#7fa36c"><path d="M424 215a20 8 0 1 1 12 7l-5-6 13-3Z"/><path d="M545 217a16 7 0 1 1 10 6l-3-5 10-4Z"/></g></>}
      </g>
      <g opacity={stage>=2?1:.44} className={styles.repair}>
        <path d="M276 320q-3-39 19-60 39-45 43-85h31q7 42-14 89-9 20 0 56Z" fill="#d1bd99"/>
        {[0,1,2,3,4,5].map(i=><ellipse key={i} cx={345-i%2*10-i*3} cy={188+i*26} rx={14+i*2.6} ry={5+i*1.6} fill={stage>=2?"#efe4c7":"#aeb09a"} stroke="#a8a78f" strokeWidth=".8"/>)}
        {stage>=2&&<path d="M386 204q65-50 121 3" stroke="#a27c56" strokeWidth="12" fill="none" strokeLinecap="round"/>}
        {stage>=2&&<path d="M385 193q65-54 123 1" stroke="#e2c294" strokeWidth="4" fill="none" strokeLinecap="round"/>}
      </g>
      <g opacity={stage>=3?1:.42} className={styles.repair}>
        <path d="M19 277q97-38 210-4-27 40-105 39-66-4-105-35Z" fill="#a78f6e"/>
        {Array.from({length:15},(_,i)=>{const x=29+i%5*43+(i%3*5),y=265+Math.floor(i/5)*19;return <g key={i}><path d={`M${x} ${y+9}v-14m0 9q-6-6-9-4 2 8 9 4Z`} stroke="#52875d" strokeWidth="2" fill="#7ca470"/>{stage>=3&&[0,1,2,3,4].map(k=><circle key={k} cx={x+Math.cos(k*Math.PI*2/5)*4.4} cy={y-7+Math.sin(k*Math.PI*2/5)*4.4} r="3.5" fill={["#edb4c2","#f7df9b","#e6d8ed"][i%3]}/>)}{stage>=3&&<circle cx={x} cy={y-7} r="2.4" fill="#d5ae5d"/>}</g>;})}
      </g>
      <g opacity={stage>=4?1:.48} className={styles.repair}>
        <path d="M110 217q17-38 9-100l12-4q15 65 4 106Z" fill="#8d7555"/><path d="M123 148 85 107m42 28 41-35" stroke="#8d7555" strokeWidth="9" strokeLinecap="round"/>
        {stage>=4&&<><path d="M52 104q-14-31 27-46 6-35 49-32 36-15 60 19 36 6 32 37 17 34-27 52-23 15-45 6-45 16-80-5-12-6-16-31Z" fill="#78a376"/><path d="M63 96q-3-25 32-29 16-27 49-17 16-10 28 4-13 24-44 25-32 22-65 17Z" fill="#a8c595"/></>}
      </g>
      <g opacity={stage>=5?1:.42} className={styles.repair}>
        <path d="M225 199V124h8v75" fill="#927656"/><path d="m204 121 25-23 25 23Z" fill="#7f977c"/><path d="M210 121h38v30h-38Z" fill="#d9b789"/><circle cx="229" cy="130" r="6" fill="#6b5c49"/><path d="M219 142h20" stroke="#987d59" strokeWidth="3" strokeLinecap="round"/>
        {stage>=5&&[[266,78],[308,94],[184,69]].map(([x,y],i)=><g key={x} transform={`translate(${x} ${y})`}><path d="M0 0q-10-11-22-4 13 0 22 10 8-13 20-11-7-5-20 5Z" fill={i%2?"#a77975":"#7697a0"}/></g>)}
      </g>
      <g opacity={stage>=6?1:.46} className={styles.repair}>
        <path d="M625 228q10-41 5-82h9q-3 45 11 82Z" fill="#947655"/><path d="m633 176-27-32m28 17 25-28" stroke="#947655" strokeWidth="6" strokeLinecap="round"/>
        {stage>=6&&<><path d="M572 147q-9-27 20-39 8-25 37-24 32-9 48 12 28 0 31 25 9 30-16 39-15 21-45 10-34 15-65-4Z" fill="#d59fb6"/><path d="M584 132q4-16 23-19 10-15 32-12 21-5 29 8-23 17-46 13-20 15-38 10Z" fill="#ebc3cd"/>{[[602,139],[635,110],[659,145],[680,128]].map(([x,y])=><circle key={x} cx={x} cy={y} r="4" fill="#fff2de"/>)}</>}
      </g>
      <g opacity={stage>=7?1:.38} className={styles.repair}>
        <path d="M376 260V191q0-16 15-16h17" stroke="#6b7f69" strokeWidth="5" fill="none" strokeLinecap="round"/><path d="m400 188 9-11 12 10-3 24h-15Z" fill="#54715d"/><path d="M405 189h11l-2 18h-7Z" fill={stage>=7?"#ffe1a0":"#c6b99a"}/>
        {stage>=7&&<><circle cx="410" cy="198" r="28" fill="#ffe1a0" opacity=".14"/>{[[455,135],[175,218],[562,153]].map(([x,y],i)=><g key={x} transform={`translate(${x} ${y})`}><path d="M0 0q-17-13-15 1 2 9 15 1 12 9 15 1 3-14-15-3Z" fill={["#f2c0c6","#d7c2ec","#f7d89d"][i]}/><path d="M0-4v10" stroke="#8e7762" strokeWidth="1.5"/></g>)}</>}
      </g>
      <path d="M0 318q130-12 240 0 220-13 500 0" stroke="#6e956b" strokeOpacity=".35" strokeWidth="4" fill="none"/>
    </svg>
    <div className={styles.sceneCaption}><Sprout className="size-5 shrink-0" aria-hidden/><div><strong>{restored===total&&total>0?"A thriving sanctuary!":complete?"Your rescue garden":"Your recovery garden"}</strong><span>{restored}/{total} questions restored · wrong answers never remove a repair</span></div></div>
    <progress className="garden-growth mt-3 w-full" max={Math.max(total,1)} value={restored} aria-label="Garden restoration progress"/>
    <ul className={styles.repairList} aria-label="Garden features repaired">{repairNames.map((name,i)=><li key={name} data-repaired={stage>i}>{stage>i?<Check className="size-3.5" aria-hidden/>:<span className={styles.repairDot} aria-hidden/>}<span>{name}</span></li>)}</ul>
  </div>;
}
function QuestionCard({question,step,round,submit,retry,skip,next}:{question:ArcadeQuestion;step:RescueStep;round:RescueRound;submit:(index:number)=>void;retry:()=>void;skip:()=>void;next:()=>void}){
  const [choice,setChoice]=useState<number|null>(null);
  const legend=useRef<HTMLLegendElement>(null),feedback=useRef<HTMLDivElement>(null);
  useEffect(()=>{if(step.state==="ready")legend.current?.focus();else feedback.current?.focus();},[step.state]);
  const order=rescueChoiceOrder(question,round.id);
  const checked=step.state!=="ready";
  const last=round.index===round.steps.length-1;
  return <div className="min-w-0">
    <div className="flex flex-wrap items-center justify-between gap-2"><span className="rounded-full border border-[var(--surface-border)] px-3 py-1 text-xs font-bold">Question {round.index+1} of {round.steps.length}</span><span className="text-xs font-semibold text-secondary">{question.topic} · {difficulties.find(d=>d.value===question.difficulty)?.label}</span></div>
    <fieldset className="mt-4 min-w-0" disabled={checked}><legend tabIndex={-1} ref={legend} className="mb-3 text-lg font-bold sm:text-xl">{question.prompt}</legend><div className="grid gap-2">{order.map((original,index)=>{
      const answered=checked&&step.state!=="skipped",correct=answered&&original===question.correctIndex,wrong=answered&&original===step.selected&&original!==question.correctIndex;
      return <label key={original} data-answer={correct?"correct":wrong?"incorrect":undefined} className={styles.choice}><input type="radio" name={`topic-rescue-${round.id}-${round.index}`} checked={checked?step.selected===original:choice===original} onChange={()=>setChoice(original)} disabled={checked} className="size-4 shrink-0 accent-[var(--color-accent)]"/><span className={styles.choiceIndex} aria-hidden>{String.fromCharCode(65+index)}</span><span className="min-w-0 flex-1 break-words text-sm font-medium">{question.choices[original]}</span>{correct&&<CheckCircle2 className="size-5 shrink-0 text-emerald-700 dark:text-emerald-300" aria-label="Correct answer"/>}{wrong&&<X className="size-5 shrink-0 text-red-600 dark:text-red-300" aria-label="Incorrect answer"/>}</label>;
    })}</div></fieldset>
    {step.state==="ready"?<div className="mt-5 flex flex-wrap gap-2"><button type="button" className="hub-primary disabled:opacity-50" onClick={()=>choice!==null&&submit(choice)} disabled={choice===null}>Check answer<ArrowRight className="size-4" aria-hidden/></button><button type="button" className="hub-soft" onClick={skip}>Skip for now</button></div>:step.state==="skipped"?<div className="mt-4"><p role="status" className="text-sm text-secondary">Question set aside. You can return to it in another rescue.</p><button type="button" className="hub-primary mt-3" onClick={next}>{last?"Finish rescue":"Next question"}<ArrowRight className="size-4" aria-hidden/></button></div>:<div tabIndex={-1} ref={feedback} className={styles.feedback} data-correct={step.state==="correct"} role="status"><div className="flex items-center gap-2 font-bold">{step.state==="correct"?<><CheckCircle2 className="size-5 shrink-0" aria-hidden/>{step.attempts===1?"Beautiful work!":"You restored it!"}</>:<><Lightbulb className="size-5 shrink-0" aria-hidden/>Not quite yet</>}</div><p className="mt-2 text-sm leading-relaxed">{question.explanation}</p><p className="mt-2 text-xs">{step.state==="correct"?"Your garden grew!":`The correct answer is ${question.choices[question.correctIndex]}. Nothing you have restored is lost.`}</p><div className="mt-4 flex flex-wrap gap-2">{step.state==="correct"?<button type="button" onClick={next} className="hub-primary">{last?"Finish rescue":"Continue rescue"}<ArrowRight className="size-4" aria-hidden/></button>:<><button type="button" onClick={retry} className="hub-primary"><RotateCcw className="size-4" aria-hidden/> Try again</button><button type="button" onClick={skip} className="hub-soft">Skip for now</button></>}</div></div>}
  </div>;
}

export function TopicRescue({owner,subjects}:{owner:string;subjects:readonly StudySubject[]}){
  return <RescueInside key={owner} owner={owner} subjects={subjects}/>;
}
function RescueInside({owner,subjects}:{owner:string;subjects:readonly StudySubject[]}){
  const profile=useRescueProfile(owner);
  const {confidence}=useQuickRunway(owner,subjects);
  const savedPaths=new Set(subjects.map(s=>s.path));
  const courses=useMemo(()=>[...new Map([...arcadePilotCourses,...subjects.filter(s=>getArcadeQuestions(s.path).length>0)].map(s=>[s.path,s])).values()].filter(s=>getArcadeQuestions(s.path).length>0).sort((a,b)=>Number(subjects.some(s=>s.path===b.path))-Number(subjects.some(s=>s.path===a.path))||a.name.localeCompare(b.name)),[subjects]);
  const [selectedCourse,setCourse]=useState("");
  const [topic,setTopic]=useState("All topics");
  const [difficulty,setDifficulty]=useState<RescueDifficulty>("mixed");
  const [length,setLength]=useState(5);
  const [setupOpen,setSetupOpen]=useState(false);
  const [notice,setNotice]=useState("");
  const [ending,setEnding]=useState(false);
  const course=courses.find(c=>c.path===selectedCourse)??courses.find(c=>c.path===profile.lastCourse)??courses[0];
  const coursePath=course?.path??"";
  const questions=useMemo(()=>rescueQuestions(getArcadeQuestions(coursePath),"All topics","mixed"),[coursePath]);
  const current=rescueCourse(profile,coursePath),round=current.round;
  const stats=rescueStats(profile);
  const recommendations=rescueRecommendations(coursePath,questions,current,confidence);
  const topics=[...new Set(questions.map(q=>q.topic))].sort();
  const available=rescueQuestions(questions,topic,difficulty).length;
  const actualLength=Math.min(length,available);
  const active=round&&!round.finishedAt?round:undefined;
  const summary=round&&round.finishedAt&&!setupOpen?rescueSummary(round):undefined;
  const step=active?.steps[active.index],question=step?questions.find(q=>q.id===step.questionId):undefined;
  const progress=active?rescueSummary(active):undefined;
  function chooseCourse(path:string){setCourse(path);saveRescueProfile(owner,old=>old.lastCourse===path?old:{...old,lastCourse:path});setTopic("All topics");setDifficulty("mixed");setSetupOpen(false);setEnding(false);setNotice("");}
  function start(){const now=Date.now(),ok=saveRescueProfile(owner,old=>beginRescueRound(old,coursePath,questions,{topic,difficulty,length,roundId:globalThis.crypto?.randomUUID?.()??`${now}-${Math.random().toString(36).slice(2)}`,now}));if(ok){setSetupOpen(false);setEnding(false);setNotice("");}else setNotice("Could not start this rescue. Check your browser storage or resume the round already in progress.");}
  function action(event:Parameters<typeof actOnRescueRound>[3]){
    if(!active||!step)return;
    const expected={roundId:active.id,index:active.index,questionId:step.questionId,attempts:step.attempts,state:step.state};
    const ok=saveRescueProfile(owner,old=>actOnRescueRound(old,coursePath,expected,event));
    setNotice(ok?"":"Your change could not be saved, or this rescue changed in another tab. Nothing was counted twice.");
  }
  function submit(choice:number){if(question)action({kind:"answer",question,choice,now:rescueActionTime()});}
  function advance(){action({kind:"continue",now:rescueActionTime()});}
  function endEarly(){action({kind:"end",now:rescueActionTime()});setEnding(false);}
  return <section className="hub-card overflow-hidden p-4 sm:p-6" aria-labelledby="rescue-title">
    <header className={styles.hero}><div><p className="text-xs font-bold uppercase tracking-[.18em]">Revision Arcade · Topic Rescue</p><h2 id="rescue-title" className="academia-title mt-2 text-3xl sm:text-4xl">Small answers. Big blooms.</h2><p className="mt-2 max-w-xl text-sm leading-relaxed">Restore this little sanctuary by revising topics. Correct answers bring it back to life. Wrong answers explain what to learn and give you another chance, without taking anything away.</p></div><span className={styles.rankBadge}><span className="text-3xl" aria-hidden>{stats.rank.image}</span><strong>{stats.rank.name}</strong><small>{stats.solved} distinct questions restored</small></span></header>
    <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">{[{label:"Restored",value:stats.solved},{label:"Challenges finished",value:stats.rounds},{label:"Questions to revisit",value:stats.review},{label:"Rank",value:stats.rank.name}].map(item=><div key={item.label} className="rounded-xl border border-[var(--surface-border)] p-3"><p className="text-xs text-secondary">{item.label}</p><p className="mt-1 break-words text-lg font-bold">{item.value}</p></div>)}</div>
    <div className="mt-3"><div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold"><span>{stats.nextRank?`Next rank · ${stats.nextRank.name}`:"All rescue ranks unlocked"}</span><span>{stats.nextRank?`${stats.nextRank.threshold-stats.solved} more distinct questions`:stats.rank.description}</span></div>{stats.nextRank&&<progress className="garden-growth mt-1 w-full" value={stats.solved-stats.rank.threshold} max={stats.nextRank.threshold-stats.rank.threshold} aria-label="Progress toward next rescue rank"/>}<details className="mt-2"><summary className="cursor-pointer text-xs font-bold text-accent">Rank collection</summary><ul className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">{rescueRanks.map(rank=><li key={rank.name} className="rounded-lg border border-[var(--surface-border)] p-2 text-xs"><span className={`mr-1 ${stats.solved<rank.threshold?"opacity-40 grayscale":""}`}>{rank.image}</span><strong>{rank.name}</strong><span className="mt-1 block text-secondary">{stats.solved>=rank.threshold?"Unlocked":`${rank.threshold} restored`}</span></li>)}</ul></details></div>
    <div className="mt-5 flex flex-wrap items-center gap-2"><label htmlFor="rescue-course" className="text-sm font-bold">Choose a course</label><select id="rescue-course" className="min-h-11 max-w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] px-2 text-sm" value={coursePath} onChange={e=>chooseCourse(e.target.value)}>{courses.map(c=><option value={c.path} key={c.path}>{c.name} · {c.level} · {c.board}{savedPaths.has(c.path)?" (My Desk)":""}{profile.courses[c.path]?.round&&!profile.courses[c.path]?.round?.finishedAt?" · Resume":""}</option>)}</select><span className="text-xs text-secondary">Original practice packs</span></div>
    {!courses.some(c=>savedPaths.has(c.path))&&subjects.length>0&&<p className="mt-2 rounded-xl border border-[var(--surface-border)] p-3 text-xs text-secondary">Your saved courses don’t yet have a Topic Rescue pack. You can explore the available pilot courses in this list; no questions are invented for unavailable subjects.</p>}
    {active&&step&&progress?<div className="mt-4 grid min-w-0 gap-5 lg:grid-cols-[minmax(0,.9fr)_minmax(0,1.1fr)]"><RescueScene restored={progress.restored} total={progress.total}/><div className="min-w-0"><p className="mb-2 flex items-center gap-1 text-xs text-secondary"><Leaf className="size-3.5" aria-hidden/> {active.topic} · Your round saves as you go</p>{question?<QuestionCard key={`${active.id}:${step.questionId}:${step.attempts}:${step.state}`} question={question} step={step} round={active} submit={submit} retry={()=>action({kind:"retry"})} skip={()=>action({kind:"skip"})} next={advance}/>:<div className="rounded-xl border border-[var(--surface-border)] p-4"><p className="text-sm text-secondary">This question has been removed from the pack. Move past it without a penalty.</p>{step.state==="correct"||step.state==="skipped"?<button type="button" className="hub-primary mt-3" onClick={advance}>Continue</button>:<button type="button" className="hub-primary mt-3" onClick={()=>action({kind:"skip"})}>Skip unavailable question</button>}</div>}
      <p className="mt-4 text-xs text-secondary">No countdown. You can leave or choose another course and resume this exact question later.</p><button type="button" className="hub-link mt-2" onClick={()=>setEnding(!ending)}>{ending?"Keep working":"Finish this rescue early"}</button>{ending&&<div className="mt-2 rounded-xl border border-[var(--surface-border)] p-3"><p className="text-sm text-secondary">Finish this round with the unanswered questions set aside. All your completed questions will stay restored.</p><button type="button" className="hub-soft mt-3" onClick={endEarly}>Finish now</button></div>}</div></div>:summary?<div className="mt-4 grid min-w-0 gap-5 lg:grid-cols-[minmax(0,.9fr)_minmax(0,1.1fr)]"><RescueScene restored={summary.restored} total={summary.total} complete/><div className="min-w-0 self-center"><p className="text-xs font-bold uppercase tracking-[.15em] text-secondary">Rescue complete</p><h3 className="mt-2 text-2xl font-bold">{summary.restored===summary.total?"Look what you’ve grown!":"Every step makes a difference."}</h3><p className="mt-2 text-sm text-secondary">{summary.restored} of {summary.total} questions restored. This is your practice result, not a grade.</p><div className="mt-4 grid gap-2 sm:grid-cols-3">{[{label:"First try",value:summary.firstTry},{label:"After feedback",value:summary.corrected},{label:"Set aside",value:summary.skipped}].map(item=><div key={item.label} className="rounded-lg border border-[var(--surface-border)] p-3"><span className="text-xs text-secondary">{item.label}</span><strong className="mt-1 block text-xl">{item.value}</strong></div>)}</div><div className="mt-5 flex flex-wrap gap-2"><button type="button" className="hub-primary" onClick={()=>{setSetupOpen(true);setNotice("");}}>Start another rescue<ArrowRight className="size-4" aria-hidden/></button><Link href={coursePath} className="hub-soft">Course resources<ChevronRight className="size-4" aria-hidden/></Link></div><p className="mt-3 text-xs text-secondary">Restored questions stay in your record. Replaying a question is always encouraged, but it does not count twice toward your rank.</p></div></div>:<div className="mt-4 grid min-w-0 gap-5 lg:grid-cols-[minmax(0,.9fr)_minmax(0,1.1fr)]"><RescueScene restored={0} total={actualLength}/><div className="min-w-0 self-start"><h3 className="text-xl font-bold">Plan your rescue</h3><p className="mt-1 text-sm text-secondary">Choose a topic and a difficulty. Each correctly answered question brings part of your sanctuary back.</p>
      {recommendations.length>0?<div className="mt-4 rounded-xl border border-[var(--surface-border)] p-3"><p className="flex items-center gap-2 text-sm font-bold"><Lightbulb className="size-4 text-accent" aria-hidden/> Topics you could revisit</p><div className="mt-2 grid gap-2">{recommendations.slice(0,3).map(rec=><button type="button" key={rec.topic} className="garden-choice rounded-lg border border-[var(--surface-border)] p-2 text-left" aria-pressed={topic===rec.topic} onClick={()=>{setTopic(rec.topic);setDifficulty("mixed");}}><strong className="block text-sm">{rec.topic}</strong><span className="mt-1 block text-xs text-secondary">{rec.reason}</span></button>)}</div></div>:<p className="mt-3 rounded-lg border border-[var(--surface-border)] p-3 text-xs text-secondary">No matching weak-topic evidence yet. Pick a topic to practise. We won’t guess a weakness from unrelated marks.</p>}
      <label className="mt-4 block text-sm font-semibold" htmlFor="rescue-topic">Topic</label><select id="rescue-topic" className="mt-1 min-h-11 w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] px-2 text-sm" value={topic} onChange={e=>setTopic(e.target.value)}><option value="All topics">All available topics · {questions.length} questions</option>{topics.map(t=><option key={t} value={t}>{t} · {questions.filter(q=>q.topic===t).length}</option>)}</select>
      <p className="mt-4 text-sm font-semibold">Difficulty</p><div role="group" aria-label="Rescue difficulty" className="mt-2 flex flex-wrap gap-2">{difficulties.map(d=><button type="button" key={d.value} aria-pressed={difficulty===d.value} onClick={()=>setDifficulty(d.value)} className="garden-choice min-h-11 rounded-full border border-[var(--surface-border)] px-3 text-sm font-semibold">{d.label}</button>)}</div>
      <p className="mt-4 text-sm font-semibold">Rescue length</p><div role="group" aria-label="Rescue length" className="mt-2 grid grid-cols-3 gap-2">{[{n:3,name:"Mini"},{n:5,name:"Classic"},{n:7,name:"Explorer"}].map(option=><button key={option.n} type="button" aria-pressed={length===option.n} className="garden-choice min-h-14 rounded-xl border border-[var(--surface-border)] p-2 text-center" onClick={()=>setLength(option.n)}><strong className="block text-sm">{option.name}</strong><span className="text-xs text-secondary">{option.n} questions</span></button>)}</div>
      <div className="mt-4 flex flex-wrap items-center gap-3"><button type="button" className="hub-primary disabled:opacity-50" onClick={start} disabled={!actualLength}>Begin rescue<ArrowRight className="size-4" aria-hidden/></button><p className="text-xs text-secondary">{actualLength?`${actualLength} ${actualLength===1?"question":"questions"} in this rescue${available<length?" · shorter pack":""}`:"No questions match these filters. Try Mixed or All topics."}</p></div>
    </div></div>}
    <p role="status" className="mt-3 min-h-5 text-sm text-secondary">{notice}</p>
    <footer className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--surface-border)] pt-4"><p className="flex max-w-xl items-center gap-2 text-xs text-secondary"><HeartHandshake className="size-5 shrink-0 text-accent" aria-hidden/>Your rescue garden is just for this game. No points are deducted, no real Garden plants are lost, and practice here does not change official grades or spend rewards. Your progress stays on this device for this profile.</p><Link href="/hub?view=garden" scroll={false} className="hub-link"><Trees className="size-4" aria-hidden/> Visit your Garden<ArrowRight className="size-4" aria-hidden/></Link></footer>
  </section>;
}
