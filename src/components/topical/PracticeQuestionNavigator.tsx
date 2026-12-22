"use client";
import { useState } from "react";
import type { BankQuestionRef } from "@/lib/questionBankIndex";
import type { PracticeSession } from "@/lib/questionPracticeSessions";
import { hasPaperWorking, usePaperAnswers } from "./paperAnswers";

function NavigatorCell({session,id,index,row,locked,move}:{session:PracticeSession;id:string;index:number;row?:BankQuestionRef;locked:boolean;move:(index:number)=>void}) {
  const scoped= session.attemptId+":"+id;
  const answer=usePaperAnswers(scoped)[scoped];
  const marked=session.mode!=="exam" && !!session.marks[id];
  const answered=marked || Boolean(answer?.text?.trim() || Object.values(answer?.boxes??{}).some(Boolean)||answer?.choices?.length||(!row?.objective && hasPaperWorking(answer)));
  const flagged=session.flagged?.includes(id);
  const state=marked?"Marked":answered?"Answered":"Unanswered";
  return <button type="button" disabled={locked} aria-current={session.at===index?"step":undefined}
    aria-label={`Question ${index+1}${row ? ", source Q"+row.ref : ""}, ${state}${flagged?", flagged":""}`}
    onClick={()=>move(index)} className={`relative min-h-11 min-w-11 rounded-lg border px-2 py-1 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-60 ${marked?"border-emerald-500/60 bg-emerald-500/15":answered?"border-accent bg-accent/15":"border-[var(--surface-border)] bg-primary"} ${session.at===index?"ring-2 ring-accent":""}`}>
    {index+1}<span className="block text-[10px] font-normal">{state==="Unanswered"?"—":marked?"Marked":"Done"}</span>{flagged&&<span aria-hidden="true" className="absolute right-0.5 top-0 text-amber-500">⚑</span>}
  </button>;
}
export function PracticeQuestionNavigator({session,rows,locked,move,toggleFlag,focusMode=false}:{session:PracticeSession;rows:ReadonlyMap<string,BankQuestionRef>;locked:boolean;move:(index:number)=>void;toggleFlag:()=>void;focusMode?:boolean}) {
  const [filter,setFilter]=useState<"all"|"flagged">("all");
  const flagged=session.flagged??[];
  return <details key={focusMode?"focused":"normal"} open={!focusMode} className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-3">
    <summary className="flex min-h-11 cursor-pointer items-center font-semibold">Question navigator · {session.at+1}/{session.ids.length} <span className="ml-auto text-xs text-secondary">{flagged.length} flagged</span></summary>
    <div className="my-2 flex flex-wrap items-center gap-2">
      <button type="button" disabled={locked} aria-pressed={flagged.includes(session.ids[session.at])} onClick={toggleFlag} className="min-h-11 rounded-lg border border-[var(--surface-border)] px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-accent">{flagged.includes(session.ids[session.at])?"⚑ Remove flag":"⚐ Flag current question"}</button>
      <label className="text-sm text-secondary">Show <select aria-label="Show questions" value={filter} onChange={e=>setFilter(e.target.value==="flagged"?"flagged":"all")} className="min-h-11 rounded-lg border border-[var(--surface-border)] bg-primary px-2"><option value="all">All</option><option value="flagged">Flagged</option></select></label>
    </div>
    <nav aria-label="Navigate practice questions" className="grid grid-cols-[repeat(auto-fill,minmax(3.5rem,1fr))] gap-2">
      {session.ids.map((id,index)=>filter==="all"||flagged.includes(id)?<NavigatorCell key={id} session={session} id={id} index={index} row={rows.get(id)} locked={locked} move={move}/>:null)}
    </nav>
    {filter==="flagged"&&!flagged.length&&<p className="text-sm text-secondary">No flagged questions yet.</p>}
    <p className="mt-2 text-xs text-secondary">Done = work entered. Marked = score recorded. ⚑ = revisit. Exam marks remain hidden until submission.</p>
  </details>;
}
