"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, BookOpen, Check, CircleHelp, Gamepad2, Layers, RotateCcw, Sparkles } from "lucide-react";
import { arcadeAnswerMatches, arcadeAvailability, arcadeCards, arcadeLabelSources, arcadeModes, arcadeReplayKeys, buildArcadeRound, filterArcadeCards, scheduleArcadeMiss, type ArcadeCard, type ArcadeDifficulty, type ArcadeMode, type ArcadeQuestion, type ArcadeRound, type ArcadeRoundPriority } from "@/lib/recallArcade";
import { notebookShelfSubject, type NotebookShelfSubject } from "@/lib/notebookSubjectShelves";
import { useNotebookSession } from "@/components/notebook/useNotebookSession";
import { useArcadeStats } from "./ArcadeStatsStore";
import styles from "./RecallArcade.module.css";
import { ArcadeDiagramEditor, ArcadeDiagramQuestion, useArcadeDiagram } from "./ArcadeDiagram";
import { findArcadeMarker } from "@/lib/recallArcadeDiagram";

type Result="correct"|"missed"|"skipped";
type Schedule="saved"|"changed"|"failed";
type Session={id:string;round:ArcadeRound;index:number;first:Record<string,Result>;schedule:Record<string,Schedule>;resolved:string[];finished:boolean;replay?:boolean;statsSaved?:boolean;endedAt?:number};
type Feedback={correct:boolean;answer:string;key:string;choice?:string;message:string};
const statusText=(schedule:Schedule|undefined)=>schedule==="saved"?"Original card is back in your Notebook review queue.":schedule==="changed"?"The original card was changed or deleted; no duplicate review was created.":schedule==="failed"?"Review save failed. Try again to keep this card in your review queue.":"";
const counts=(session:Session)=>{const result=Object.values(session.first);return {answered:result.filter(value=>value!=="skipped").length,correct:result.filter(value=>value==="correct").length,skipped:result.filter(value=>value==="skipped").length};};
const difficultyOptions=[{id:"relaxed",title:"Easygoing",help:"Fewer possible answers"},{id:"standard",title:"Standard",help:"A few more choices"},{id:"stretch",title:"Stretch",help:"More choices; labels typed from memory"}] as const;

export function RecallArcade({owner,subjects}:{owner:string|null;subjects:readonly NotebookShelfSubject[]}){
  if(!owner)return <section className="hub-card p-5 text-sm text-secondary" role="status">Loading your private flashcard decks…</section>;
  return <ArcadePanel key={owner} owner={owner} subjects={subjects}/>;
}
function ArcadePanel({owner,subjects}:{owner:string;subjects:readonly NotebookShelfSubject[]}){
  const {state,status,commit,refresh}=useNotebookSession(owner);
  const {stats,save}=useArcadeStats(owner);
  const diagramStore=useArcadeDiagram();
  const [useDiagram,setUseDiagram]=useState(true);
  const [course,setCourse]=useState("all"),[noteId,setNoteId]=useState(""),[due,setDue]=useState(false);
  const [mode,setMode]=useState<ArcadeMode>("matching"),[difficulty,setDifficulty]=useState<ArcadeDifficulty>("standard"),[size,setSize]=useState(6);
  const [session,setSession]=useState<Session>();
  const [priority,setPriority]=useState<ArcadeRoundPriority>("due");
  const [revealed,setRevealed]=useState(false);
  const [selected,setSelected]=useState("");
  const [feedback,setFeedback]=useState<Feedback>();
  const [text,setText]=useState("");
  const [order,setOrder]=useState<string[]>([]);
  const [notice,setNotice]=useState("");
  const [clock,setClock]=useState(()=>Date.now());
  const heading=useRef<HTMLHeadingElement>(null);
  const responseLocked=useRef(false);
  useEffect(()=>{const id=window.setInterval(()=>setClock(Date.now()),15_000);return()=>window.clearInterval(id);},[]);
  const allCards=useMemo(()=>state?arcadeCards(state):[],[state]);
  const courseOptions=useMemo(()=>[...new Map([...subjects,...allCards.flatMap(item=>item.courses.flatMap(path=>{const subject=notebookShelfSubject(path);return subject?[subject]:[];}))].map(s=>[s.path,s])).values()],[subjects,allCards]);
  const deckOptions=useMemo(()=>[...new Map(filterArcadeCards(allCards,course,"",false,clock).map(item=>[item.noteId,item.noteTitle])).entries()],[allCards,course,clock]);
  const selectedNote=deckOptions.some(([id])=>id===noteId)?noteId:"";
  const filtered=useMemo(()=>filterArcadeCards(allCards,course,selectedNote,due,clock),[allCards,course,selectedNote,due,clock]);
  const labelSources=useMemo(()=>arcadeLabelSources(filtered),[filtered]);
  const markedLabels=diagramStore.diagram&&useDiagram?labelSources.filter(source=>findArcadeMarker(diagramStore.markers,source)):[];
  const roundCards=mode==="labels"&&markedLabels.length?markedLabels:filtered;
  const ready=!!state&&status.kind!=="loading";
  const active=session?.round.questions[session.index];
  const activeMemory=session?.round.questions.find(q=>q.key===selected);
  const activeRoundId=session?.finished?undefined:session?.id;
  const currentIndex=session?.index;
  useEffect(()=>{if(activeRoundId)heading.current?.focus();},[activeRoundId,currentIndex]);

  function startRound(round:ArcadeRound,replay=false){
    responseLocked.current=false;setSession({id:crypto.randomUUID(),round,index:0,first:{},schedule:{},resolved:[],finished:false,replay});setFeedback(undefined);setSelected("");setText("");setRevealed(false);setOrder(round.questions[0]?.options??[]);setNotice("");
  }
  function begin(){
    if(diagramStore.loading)return;
    const round=buildArcadeRound(roundCards,mode,difficulty,size,Math.random,{priority,now:Date.now()});
    if(!round.questions.length){setNotice("No eligible cards in this selection. Choose another deck or game.");return;}
    startRound(round);
  }
  function replayMisses(){
    if(!session?.finished||Object.values(session.schedule).includes("failed"))return;
    const keys=arcadeReplayKeys(session.round.questions,session.first,allCards);
    if(!keys.size){setNotice("The missed cards are no longer available in their original form. Check your Notebook then choose another round.");return;}
    const ids=new Set(session.round.questions.map(q=>q.source.noteId));
    // Use real cards from the same selected deck context as distractors. Only the missed targets count.
    const pool=allCards.filter(card=>ids.has(card.noteId));
    const settings={focusKeys:keys};
    let replayMode=session.round.mode==="memory"&&keys.size<2?"matching":session.round.mode;
    let round=buildArcadeRound(pool,replayMode,difficulty,keys.size,Math.random,settings);
    if(round.questions.length!==keys.size){replayMode="self";round=buildArcadeRound(pool,replayMode,difficulty,keys.size,Math.random,settings);}
    if(!round.questions.length){setNotice("No unchanged missed cards are available to replay.");return;}
    startRound(round,true);
  }
  function markOriginal(source:ArcadeCard):Schedule{
    let result:"scheduled"|"changed"="changed";
    const stored=commit(latest=>{const next=scheduleArcadeMiss(latest,source,Date.now());result=next.status;return next.state;});
    if(!stored)return "failed";
    return (result as string)==="scheduled"?"saved":"changed";
  }
  function firstResponse(current:Session,q:ArcadeQuestion,result:Result){
    if(current.first[q.key])return current;
    return {...current,first:{...current.first,[q.key]:result},schedule:result==="missed"&&!current.replay?{...current.schedule,[q.key]:markOriginal(q.source)}:current.schedule};
  }
  function retrySave(q:ArcadeQuestion){
    if(!session||session.schedule[q.key]!=="failed")return;
    // Refresh first; a cross-tab conflict must not overwrite a more recent rating.
    refresh();const result=markOriginal(q.source);
    setSession({...session,schedule:{...session.schedule,[q.key]:result}});
  }
  function finalize(current:Session){
    if(current.finished)return;
    const first={...current.first};for(const q of current.round.questions)if(!first[q.key])first[q.key]="skipped";
    const endedAt=Date.now(),finished={...current,first,finished:true,endedAt};
    const tally=counts(finished);
    const statsSaved=finished.replay||save({id:finished.id,mode:finished.round.mode,at:endedAt,...tally});
    setSession({...finished,statsSaved});setFeedback(undefined);setSelected("");setClock(endedAt);responseLocked.current=false;
  }
  function reset(){setSession(undefined);setFeedback(undefined);setSelected("");setText("");setRevealed(false);setOrder([]);setNotice("");setClock(Date.now());responseLocked.current=false;}
  function quizSubmit(choice:string,ordered?:string[]){
    if(!session||!active||active.kind==="self"||feedback||responseLocked.current)return;
    responseLocked.current=true;
    const correct=active.kind==="sequence"?Boolean(ordered&&active.ordered?.every((item,index)=>item===ordered[index])):active.options?choice===active.expected:arcadeAnswerMatches(choice,active.expected);
    const next=firstResponse(session,active,correct?"correct":"missed");setSession(next);
    setFeedback({correct,key:active.key,answer:active.expected,choice,message:correct?"Nice recall!":"Not quite. Here’s the original answer."});
  }
  function selfCheck(correct:boolean){
    if(!session||!active||active.kind!=="self"||!revealed||feedback||responseLocked.current)return;
    responseLocked.current=true;
    const next=firstResponse(session,active,correct?"correct":"missed");setSession(next);
    setFeedback({correct,key:active.key,answer:active.expected,choice:text,message:correct?"You remembered this card!":"This card is worth another look."});
  }
  function nextQuiz(skip=false){
    if(!session||!active)return;
    const next=skip?firstResponse(session,active,"skipped"):session;
    if(next.index+1>=next.round.questions.length){finalize(next);return;}
    const index=next.index+1;
    setSession({...next,index});setFeedback(undefined);setText("");setRevealed(false);setOrder(next.round.questions[index].options??[]);responseLocked.current=false;
  }
  function memoryAnswer(answerKey:string){
    if(!session||!activeMemory||session.resolved.includes(activeMemory.key)||session.resolved.includes(answerKey))return;
    const correct=activeMemory.key===answerKey;
    const next=firstResponse(session,activeMemory,correct?"correct":"missed");
    setFeedback({correct,key:activeMemory.key,answer:activeMemory.expected,message:correct?"Pair found!":"Not that pair. Match it to the original answer."});
    if(correct){const resolved=[...next.resolved,activeMemory.key];setSession({...next,resolved});setSelected("");}
    else setSession(next);
  }
  function memorySkip(){
    if(!session||!activeMemory||session.resolved.includes(activeMemory.key))return;
    const next=firstResponse(session,activeMemory,"skipped");setSession({...next,resolved:[...next.resolved,activeMemory.key]});setSelected("");setFeedback(undefined);
  }
  function moveOrder(index:number,direction:number){
    if(feedback)return;setOrder(previous=>{const next=[...previous],other=index+direction;if(other<0||other>=next.length)return previous;[next[index],next[other]]=[next[other],next[index]];return next;});
  }
  const currentStats=session?counts(session):undefined;
  const availability=arcadeAvailability(roundCards,mode);
  const activeMarker=active?.kind==="label"&&diagramStore.diagram&&useDiagram?findArcadeMarker(diagramStore.markers,active.source):undefined;
  const modeInfo=arcadeModes.find(item=>item.id===mode)!;
  const modeResult=session&&arcadeModes.find(item=>item.id===session.round.mode)!;
  const scheduleFeedback=feedback&&session?.schedule[feedback.key];
  const failed=session?Object.entries(session.schedule).filter(([,s])=>s==="failed"):[];
  const dueCount=allCards.filter(item=>item.card.dueAt<=clock).length;
  const needCount=allCards.filter(item=>item.card.lastRating==="again"||item.card.lastRating==="hard").length;
  const correctLabel=(q:ArcadeQuestion,result:Result)=>result==="missed"?q.expected:result==="correct"?session?.replay?"Correct on replay":session?.round.mode==="self"?"Remembered · self-rated":"Correct on first try":"Skipped";
  return <div className={styles.arcade}>
    <header className={styles.banner}><div className={styles.bannerText}><p className={styles.eyebrow}><Gamepad2 size={19} aria-hidden="true"/> Recall Arcade</p><h2>Play a little. Remember a lot.</h2><p>Choose from seven ways to revise your own cards. Revisit mistakes, then move to a harder challenge when you’re ready.</p></div><div aria-hidden="true" className={styles.art}><div className={styles.cardBack}>✦</div><div className={styles.cardFront}>?</div><span>★</span><span>✧</span></div></header>
    {!ready?<section className="hub-card p-5" role="status">{status.kind==="error"?status.message:"Loading your original study cards…"}</section>:!session?<>
      <section className={styles.summaryBar} aria-label="Your arcade progress"><div><span>Original cards</span><strong>{allCards.length}</strong></div><div><span>Due for review</span><strong>{dueCount}</strong></div><div><span>Needs recall</span><strong>{needCount}</strong></div><div><span>Rounds played</span><strong>{stats.rounds}</strong></div><div><span title="Includes self-rated Recall Journal rounds">Recall rate</span><strong>{stats.answered?Math.round(stats.correct/stats.answered*100)+"%":"—"}</strong></div></section>{stats.recent.length>0&&<details className={styles.journey}><summary>Your recent rounds <span>{stats.recent.length} saved</span></summary><div className={styles.journeyGrid}>{stats.recent.slice(0,12).map(result=><div key={result.id}><div><strong>{arcadeModes.find(item=>item.id===result.mode)?.title}</strong><span>{new Date(result.at).toLocaleDateString(undefined,{day:"numeric",month:"short"})}{result.mode==="self"?" · self-check":""}</span></div><progress max={result.answered} value={result.correct} aria-label={`${result.correct} of ${result.answered} remembered`}/><strong>{result.correct}/{result.answered}</strong>{result.skipped>0&&<span>{result.skipped} skipped</span>}</div>)}</div></details>}
      <section className="hub-card p-4 sm:p-6"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-lg font-bold">Choose a deck</h3><Link className="hub-link" href="/flashcards">Create a flashcard <ArrowRight size={16} aria-hidden="true"/></Link></div><p className="mt-1 text-sm text-secondary">Only cards you’ve marked as your own original writing are eligible. Course revision notes aren’t copied into games.</p><div className={styles.setupGrid}><label>Course<select value={course} onChange={e=>{setCourse(e.target.value);setNoteId("");}}><option value="all">All courses</option><option value="general">General</option>{courseOptions.map(s=><option key={s.path} value={s.path}>{s.name} · {s.board} · {s.level}</option>)}</select></label><label>Notebook deck<select value={selectedNote} onChange={e=>setNoteId(e.target.value)}><option value="">All decks in this course</option>{deckOptions.map(([id,title])=><option key={id} value={id}>{title}</option>)}</select></label></div><label className={styles.check}><input type="checkbox" checked={due} onChange={e=>setDue(e.target.checked)}/> Only cards due for review</label><p className="text-sm text-secondary" role="status">{filtered.length} eligible original {filtered.length===1?"card":"cards"} in this selection.</p>{!allCards.length&&<div className={styles.empty}><Layers size={27} aria-hidden="true"/><h4>Start with your own cards</h4><p>Write a few questions and answers in Personal Flashcards or import pairs into My Notebook. Tick “these are my own words” when saving or editing the card.</p><div className="flex flex-wrap gap-2"><Link className="hub-primary" href="/flashcards">Make a card</Link><Link className="hub-soft min-h-11" href="/hub?view=notebook">Open Notebook</Link></div></div>}</section>
      <section className="hub-card p-4 sm:p-6"><h3 className="text-lg font-bold">Choose a game</h3><div className={styles.games}>{arcadeModes.map((game,index)=>{const count=arcadeAvailability(filtered,game.id);return <button key={game.id} type="button" className={styles.gameCard} data-tone={index} aria-pressed={mode===game.id} onClick={()=>setMode(game.id)}><span className={styles.gameIcon} aria-hidden="true">{game.icon}</span><strong>{game.title}</strong><span>{game.description}</span><span className={styles.gameMeta}>{count?`${count} eligible ${count===1?"card":"cards"}`:"Cards needed"}{stats.best[game.id]!==undefined?` · ${game.id==="self"?"Self-check best":"Best"} ${stats.best[game.id]}%`:""}</span></button>;})}</div><details className={styles.help}><summary><CircleHelp size={16} aria-hidden="true"/> How do I make sorting and label cards?</summary><p>Use these explicit patterns in your own flashcards:</p><ul><li><strong>Sort:</strong> question “Sort: [your item]”; answer “Category: [your category]”. Make cards with at least two different categories.</li><li><strong>Order:</strong> question “Order: [your process]”; answer your own ordered list on new lines, numbered 1 to 3–8. No automatic guessing of a process order.</li><li><strong>Labels:</strong> question “Label: [your clue]”; answer with the name of the structure. Add your own image and place its markers by hand, or practice from text clues.</li></ul><Link className="hub-link" href="/flashcards">Make your own cards <ArrowRight size={16} aria-hidden="true"/></Link></details></section>
      {mode==="labels"&&<ArcadeDiagramEditor store={diagramStore} cards={labelSources} enabled={useDiagram} onEnabled={setUseDiagram}/>}
      <section className="hub-card p-4 sm:p-6"><h3 className="text-lg font-bold">Set up your round</h3><div className={styles.difficulty}>{difficultyOptions.map(item=><button key={item.id} type="button" className={styles.level} aria-pressed={difficulty===item.id} onClick={()=>setDifficulty(item.id)}><strong>{item.title}</strong><span>{item.help}</span></button>)}</div><div className={styles.setupGrid}><label>Card selection<select value={priority} onChange={e=>setPriority(e.target.value as ArcadeRoundPriority)}><option value="due">Review due cards first</option><option value="needs-recall">Weak and unfamiliar first</option><option value="shuffle">Surprise me · shuffle all cards</option></select></label><label>Round length<select className={styles.select} value={size} onChange={e=>setSize(Number(e.target.value))}><option value={4}>Quick · up to 4</option><option value={6}>Regular · up to 6</option><option value={8}>Longer · up to 8</option><option value={12}>Extended · up to 12 (8 pairs maximum)</option></select></label></div><p className="mt-3 text-sm text-secondary">{modeInfo.title} · {availability?`up to ${Math.min(size,availability,mode==="memory"?8:12)} cards`:`Needs ${modeInfo.minimum===1?"a suitable card":"at least two distinct cards"}`}. No rush: the game rewards accuracy, not speed.{mode==="labels"&&markedLabels.length>0&&` Using ${markedLabels.length} marked diagram ${markedLabels.length===1?"label":"labels"}.`}</p><button className="hub-primary mt-4" type="button" disabled={!availability||diagramStore.loading} onClick={begin}>Start round <ArrowRight size={17} aria-hidden="true"/></button><p role="status" className="mt-2 text-sm text-secondary">{notice}</p></section>
    </>:session.finished?<section className="hub-card p-4 sm:p-7" aria-label="Round results"><p className={styles.eyebrow}><Sparkles size={17} aria-hidden="true"/> {session.replay?"Practice replay complete":"Round complete"}</p><h3 className="mt-2 text-2xl font-bold">{currentStats?.answered?"Look what you remembered!":"A quiet round"}</h3><p className="mt-2 text-sm text-secondary">{modeResult?.title}. {session.replay?"This replay doesn’t change your original score, card ratings or review dates.":session.round.mode==="self"?"These results reflect your own comparison with the saved answer, not automated marking.":"Your correct answers don’t move a flashcard’s review date; a missed card comes back for recall practice."}</p><div className={styles.results}><div><strong>{currentStats?.answered?Math.round((currentStats.correct/currentStats.answered)*100)+"%":"—"}</strong><span>{session.round.mode==="self"?"Self-rated recall":session.replay?"Replay accuracy":"First-try accuracy"}</span></div><div><strong>{currentStats?.correct??0}</strong><span>{session.replay?"Correct on replay":"Correct first try"}</span></div><div><strong>{(currentStats?.answered??0)-(currentStats?.correct??0)}</strong><span>To revisit</span></div><div><strong>{currentStats?.skipped??0}</strong><span>Skipped</span></div></div>{!session.statsSaved&&<p className={styles.notice}>Round statistics couldn’t be saved, but successfully scheduled cards are still safe. <button type="button" className="hub-soft min-h-11" onClick={()=>{if(session.endedAt){const statsSaved=save({id:session.id,mode:session.round.mode,at:session.endedAt,...counts(session)});setSession({...session,statsSaved});}}}>Retry stats</button></p>}{(currentStats?.answered??0)>(currentStats?.correct??0)&&<div className={styles.replayCallout}><div><strong>Turn mistakes into a second chance</strong><p>Practise just those cards again. The original score stays unchanged.</p></div><button type="button" disabled={failed.length>0} className="hub-primary" onClick={replayMisses}>Replay missed cards <RotateCcw size={17} aria-hidden="true"/></button>{failed.length>0&&<p>Retry the failed review saves below first.</p>}</div>}<p className="text-sm text-secondary mt-2" role="status">{notice}</p><h4 className="mt-5 font-bold">Cards in this round</h4><ul className={styles.reviewList}>{session.round.questions.map(q=>{const result=session.first[q.key];const schedule=session.schedule[q.key];return <li key={q.key}><div><span className={styles.resultTag} data-result={result}>{result}</span><strong>{q.source.card.prompt}</strong><span>{correctLabel(q,result)}{schedule&&` · ${statusText(schedule)}`}</span></div>{schedule==="failed"&&<button className="hub-soft min-h-11" type="button" onClick={()=>retrySave(q)}>Retry save</button>}<Link href={`/hub?view=notebook&noteId=${encodeURIComponent(q.source.noteId)}`} className="hub-link">Original card <ArrowRight size={14} aria-hidden="true"/></Link></li>;})}</ul><div className="mt-5 flex flex-wrap gap-2"><button type="button" className="hub-primary" onClick={reset}><RotateCcw size={17} aria-hidden="true"/>Another round</button><Link href="/flashcards" className="hub-soft min-h-11 flex items-center gap-2"><BookOpen size={17} aria-hidden="true"/>Review cards</Link></div></section>:<section className="hub-card p-4 sm:p-6" aria-label="Active arcade round">
      <div className="flex flex-wrap items-center justify-between gap-2"><h3 tabIndex={-1} ref={heading} className="text-xl font-bold">{modeResult?.title}{session.replay&&<span className={styles.replayBadge}>Practice replay</span>}</h3><button type="button" className="hub-soft min-h-11" onClick={()=>finalize(session)}><ArrowLeft size={16} aria-hidden="true"/>Finish round</button></div><div className={styles.progressRow}><span>{session.round.mode==="memory"?`${session.resolved.length} / ${session.round.questions.length} pairs finished`:`Card ${session.index+1} / ${session.round.questions.length}`}</span><progress max={session.round.questions.length} value={session.round.mode==="memory"?session.resolved.length:session.index} aria-label="Round progress"/><span>{currentStats?.correct??0} {session.replay?"recalled on replay":"correct first try"}</span></div><div className={styles.cardPath} aria-label="Cards in this round">{session.round.questions.map((q,index)=><span key={q.key} data-result={session.first[q.key]??"waiting"} data-current={session.round.mode==="memory"?q.key===selected:index===session.index} title={session.first[q.key]??(index===session.index?"Current":"Not attempted")}>{session.first[q.key]==="correct"?"✓":session.first[q.key]==="missed"?"↻":session.first[q.key]==="skipped"?"–":index+1}</span>)}</div>
      {session.round.mode==="memory"?<>
        <p className="mt-3 text-sm text-secondary">Choose a question on the left, then its matching answer on the right. Matched pairs stay out of the way.</p><div className={styles.memory}><div><h4>Questions</h4>{session.round.pairs?.map(pair=><button type="button" className={styles.memoryCard} disabled={session.resolved.includes(pair.question.key)} aria-pressed={selected===pair.question.key} key={pair.question.key} onClick={()=>{setSelected(pair.question.key);setFeedback(undefined);}}>{session.resolved.includes(pair.question.key)?<span><Check size={16} aria-hidden="true"/> Finished</span>:pair.display}</button>)}</div><div><h4>Answers</h4>{session.round.answers?.map(answer=><button type="button" className={styles.memoryCard} disabled={!selected||session.resolved.includes(answer.key)} key={answer.key} onClick={()=>memoryAnswer(answer.key)}>{session.resolved.includes(answer.key)?<span><Check size={16} aria-hidden="true"/> Finished</span>:answer.display}</button>)}</div></div>{activeMemory&&<button type="button" className="hub-soft mt-3 min-h-11" onClick={memorySkip}>Skip selected question</button>}{session.resolved.length===session.round.questions.length&&<button type="button" className="hub-primary mt-4" onClick={()=>finalize(session)}>See results <ArrowRight size={17} aria-hidden="true"/></button>}
      </>:active&&<div className={styles.question} onKeyDown={e=>{if(feedback||!active.options||active.kind==="sequence"||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.repeat||(e.target instanceof HTMLElement&&e.target.closest("input,textarea,button,select")))return;const index=Number(e.key)-1;if(Number.isInteger(index)&&active.options[index]!==undefined){e.preventDefault();quizSubmit(active.options[index]);}}}>
        <p className={styles.source}>From: {active.source.noteTitle}</p><h4>{active.kind==="sequence"?"Put your steps in order":active.kind==="category"?"Choose the category":active.kind==="word"?"Fill in the missing word":active.kind==="label"?"Name the label from your clue":active.kind==="self"?"Recall it in your own words":session.round.mode==="reverse"?"Which question does this answer belong to?":"Choose the matching answer"}</h4>{activeMarker&&diagramStore.diagram&&<ArcadeDiagramQuestion diagram={diagramStore.diagram} marker={activeMarker}/>}<div className={styles.prompt}>{active.prompt}</div>
        {active.kind==="self"?<div className={styles.selfCheck}><label>Write your answer (or think it through)<textarea rows={4} value={text} maxLength={2800} readOnly={revealed||!!feedback} onChange={e=>setText(e.target.value)} placeholder="What do you remember?"/></label>{!revealed?<button type="button" className="hub-primary" onClick={()=>setRevealed(true)}>Reveal original card</button>:<><div className={styles.selfComparison}><div><span>Your recall</span><p>{text.trim()||"You chose to recall without writing."}</p></div><div><span>Original answer</span><p>{active.expected}</p></div></div>{!feedback&&<><p className="text-sm text-secondary">Compare the meaning, not just the exact wording. You decide whether you remembered it.</p><div className="flex flex-wrap gap-2"><button type="button" className="hub-primary" onClick={()=>selfCheck(true)}>I remembered it</button><button type="button" className="hub-soft min-h-11" onClick={()=>selfCheck(false)}>Needs another look</button></div></>}</>}</div>:active.kind==="sequence"?<><ol className={styles.sequence}>{order.map((item,index)=><li key={item}><span>{index+1}</span><strong>{item}</strong><div><button type="button" disabled={!!feedback||index===0} className="hub-soft" aria-label={`Move ${item} up`} onClick={()=>moveOrder(index,-1)}><ArrowUp size={16}/></button><button type="button" disabled={!!feedback||index===order.length-1} className="hub-soft" aria-label={`Move ${item} down`} onClick={()=>moveOrder(index,1)}><ArrowDown size={16}/></button></div></li>)}</ol><button type="button" className="hub-primary" disabled={!!feedback} onClick={()=>quizSubmit(order.join(" → "),order)}>Check order</button></>:active.options?<div className={styles.choices}>{active.options.map((item,index)=><button type="button" key={item} disabled={!!feedback} data-result={feedback?(item===active.expected?"correct":feedback.choice===item?"missed":undefined):undefined} className={styles.choice} onClick={()=>quizSubmit(item)}><span>{index+1}</span>{item}</button>)}</div>:<form className="mt-3 flex flex-wrap gap-2" onSubmit={e=>{e.preventDefault();if(text.trim())quizSubmit(text);}}><label className="min-w-0 flex-1 text-sm font-semibold" htmlFor="arcade-answer">Your answer<input id="arcade-answer" type="text" className={styles.select+" block mt-1 w-full"} maxLength={300} value={text} disabled={!!feedback} onChange={e=>setText(e.target.value)} placeholder="Type your answer" autoComplete="off"/></label><button className="hub-primary self-end" type="submit" disabled={!!feedback||!text.trim()}>Check answer</button></form>}
        {!feedback&&<div className="mt-3 flex flex-wrap gap-2">{active.kind!=="self"&&<button type="button" className="hub-soft min-h-11" onClick={()=>quizSubmit("",active.kind==="sequence"?[]:undefined)}>Not sure, reveal</button>}<button type="button" className="hub-soft min-h-11" onClick={()=>nextQuiz(true)}>Skip without rating</button></div>}
      </div>}
      {feedback&&<div className={styles.feedback} data-result={feedback.correct?"correct":"missed"} role="status"><div>{feedback.correct?<Check size={20} aria-hidden="true"/>:<CircleHelp size={20} aria-hidden="true"/>}<strong>{feedback.message}</strong></div><p className={styles.feedbackAnswer}>{feedback.answer}</p>{active?.kind==="word"&&<p>Original sentence: {active.originalAnswer}</p>}{session.replay&&!feedback.correct&&<p>Practice replay only; the original review queue is unchanged.</p>}{scheduleFeedback&&<p>{statusText(scheduleFeedback)}</p>}{scheduleFeedback==="failed"&&<button type="button" className="hub-soft min-h-11" onClick={()=>{const q=session.round.questions.find(item=>item.key===feedback.key);if(q)retrySave(q);}}>Retry review save</button>}{session.round.mode!=="memory"&&<button type="button" className="hub-primary" onClick={()=>nextQuiz()}>{session.index+1===session.round.questions.length?"See results":"Next card"}<ArrowRight size={16} aria-hidden="true"/></button>}</div>}
      {failed.length>0&&<p className="mt-3 text-sm text-secondary">{failed.length} review {failed.length===1?"save needs":"saves need"} attention. You can retry them from the round results.</p>}
    </section>}
    <p className={styles.footer}><BookOpen size={16} aria-hidden="true"/> Private to your current browser profile. No speed bonus, public leaderboard, or penalty for taking a break. <Link href="/hub?view=notebook">Open Notebook</Link></p>
  </div>;
}
