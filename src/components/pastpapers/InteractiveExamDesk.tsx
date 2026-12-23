"use client";

import { DocumentLink } from "@/components/shared/DocumentLink";
import { PaperMistakeDialog } from "@/components/study/PaperMistakeDialog";
import { SavePaperToNotebook } from "./SavePaperToNotebook";
import { notebookPaperSource } from "@/lib/notebookPaperCapture";
import { pastPaperKey, type PastPaper } from "@/lib/pastPapers";
import { FinishedPaperReview } from "@/components/study/FinishedPaperReview";
import type { MistakeSource } from "@/components/study/MistakeBank";
import { saveHubActivity } from "@/components/hub/hubActivityStorage";
import { examActiveSeconds } from "@/lib/hubActivity";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Download, NotebookPen, PenLine, Pause, Play, Square, Type } from "lucide-react";
import { advanceClock, choices, clockLeft, examDocumentHref, isExamExtraPercent, pilotArchive, readyClock, type ExamEdition } from "@/lib/examDesk";
import { emptyResponse, hasExamResponse, isExamQuestionAnswered, newExamWork, parseExamWork, type ExamResponse, type ExamWork } from "@/lib/examDeskWork";
import { storeDeskProgress, storeSyncedDeskCompletion } from "@/lib/paperChecklist";
import { ExamMarkup } from "./ExamMarkup";
import { ExamCalculator } from "./ExamCalculator";
import { ExtraTimePicker } from "./ExtraTimePicker";
import { PracticeClock } from "./PracticeClock";

const surface="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)]";
const button="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-[var(--surface-border)] px-3 text-sm font-semibold hover:border-accent disabled:opacity-45";
const accent=button+" border-accent/30 bg-accent text-primary";

export function InteractiveExamDesk({exam,accountKey, archivePaper}:{ archivePaper?: PastPaper;exam:ExamEdition;accountKey:string}){
  const storageKey=`elevateu:interactive:v1:${accountKey}:${exam.id}`;
  const [work,setWork]=useState<ExamWork|null>(null),[now,setNow]=useState(Date.now),[storageError,setStorageError]=useState(false);
  const [page,setPage]=useState(0),[showSheet,setShowSheet]=useState(false),[finishConfirm,setFinishConfirm]=useState(false);
  const [exportOpen,setExportOpen]=useState(false),[exporting,setExporting]=useState(false),[notice,setNotice]=useState("");
  const [extraInvalid,setExtraInvalid]=useState(false);
  const [mistakeSource,setMistakeSource]=useState<MistakeSource|null>(null);
  const [original,setOriginal]=useState<Uint8Array<ArrayBuffer>>();
  const live=useRef<ExamWork|null>(null),heading=useRef<HTMLHeadingElement>(null);
  const state=work??newExamWork(exam), clock=state.clock, remaining=clockLeft(clock,now);
  const workReady = work !== null;
  const finished=clock.status==="finished"||(clock.status==="running"&&remaining===0);
  const active=exam.questions.find(q=>q.number===state.active);
  const documentPage=page||active?.page||1;
  const documentHref=examDocumentHref(exam,documentPage,active);
  const response=active?(state.responses[active.number]??emptyResponse):emptyResponse;
  const totalAnswered=exam.questions.filter(q=>isExamQuestionAnswered(q,state.responses[q.number])).length;
  const hasWork=exam.questions.some(q=>hasExamResponse(state.responses[q.number]));
  const extra=clock.extraPercent??Math.round(100*(clock.total/(exam.minutes*60)-1));

  useEffect(()=>{
    let active = true;
    // Read browser storage after hydration, not during the server/client render.
    queueMicrotask(() => {
      if (!active) return;
      let found: ExamWork;
      try { found = parseExamWork(localStorage.getItem(storageKey), exam); }
      catch { found = newExamWork(exam); setStorageError(true); }
      live.current = found;
      setWork(found);
    });
    return () => { active = false; };
  },[exam,storageKey]);

  useEffect(()=>{
    if(clock.status!=="running"||finished)return;
    const update=()=>setNow(Date.now()), timer=window.setInterval(update,250);
    window.addEventListener("focus",update);
    document.addEventListener("visibilitychange",update);
    return ()=>{window.clearInterval(timer);window.removeEventListener("focus",update);document.removeEventListener("visibilitychange",update);};
  },[clock.status,finished]);

  useEffect(() => {
    if (!workReady) return;
    const status = clock.status;
    if (status === "running" && clock.deadline !== null) {
      const deadline = clock.deadline;
      storeDeskProgress(exam.id, finished ? { finishedAt: deadline } : { deadline });
      if (finished) storeSyncedDeskCompletion(exam.id, deadline);
      if (finished) saveHubActivity({ id: `desk:${exam.id}:${deadline}`, kind: "paper",
        endedAt: deadline, seconds: clock.total, questions: totalAnswered }, accountKey);
    } else {
      // A checked state can also be recovered when reopening a finished pre-checklist desk.
      storeDeskProgress(exam.id, status === "finished" ? { finishedAt: 1 } : {});
    }
  }, [workReady, clock, exam.id, finished, totalAnswered, accountKey]);

  function save(next:ExamWork){
    live.current=next;setWork(next);
    try{const data=JSON.stringify(next);if(data.length>4_000_000)throw new Error("Storage full");localStorage.setItem(storageKey,data);}
    catch{setStorageError(true);}
  }
  function timer(action:"start"|"pause"|"finish"){
    if(!live.current||(action==="start"&&extraInvalid))return;
    // eslint-disable-next-line react-hooks/purity -- called only by clock control events
    const time=Date.now();
    const previous = live.current.clock;
    const next = advanceClock(previous, action, time);
    if (previous.status !== "finished" && next.status === "finished") {
      const endedAt = previous.deadline !== null && previous.deadline <= time ? previous.deadline : time;
      storeDeskProgress(exam.id, { finishedAt: endedAt });
      storeSyncedDeskCompletion(exam.id, endedAt);
      saveHubActivity({ id: `desk:${exam.id}:${endedAt}`, kind: "paper", endedAt,
        seconds: examActiveSeconds(previous.total, clockLeft(previous, time)), questions: totalAnswered }, accountKey);
    }
    setNow(time);save({...live.current,clock:next});setFinishConfirm(false);
  }
  function go(question:number){
    if(!live.current)return;
    save({...live.current,active:question});setPage(0);setShowSheet(false);
    requestAnimationFrame(()=>{heading.current?.focus({preventScroll:true});heading.current?.scrollIntoView({block:"start"});});
  }
  function edit(next:ExamResponse){
    const previous=live.current;
    if(!active||!previous||previous.clock.status==="finished")return;
    // eslint-disable-next-line react-hooks/purity -- check the deadline when an answer or mark is changed
    if(previous.clock.status==="running"&&clockLeft(previous.clock,Date.now())===0)return;
    save({...previous,responses:{...previous.responses,[active.number]:next}});
  }
  async function loadOriginal(file:File){
    setNotice("");setOriginal(undefined);
    try{const {verifiedOriginal}=await import("@/lib/exportExamWork");setOriginal(await verifiedOriginal(file,exam));setNotice("Original PDF matched. It will be included with your answers.");}
    catch(error){setNotice(error instanceof Error?error.message:"Couldn’t read that PDF.");}
  }
  async function download(){
    if(!live.current||!hasWork||exporting)return;
    setExporting(true);setNotice("");
    try{
      const {makeExamWorkPdf}=await import("@/lib/exportExamWork");
      const out=await makeExamWorkPdf(exam,live.current,original);
      const blob=URL.createObjectURL(new Blob([new Uint8Array(out)],{type:"application/pdf"}));
      const link=document.createElement("a");link.href=blob;link.download=exam.id+(original?"-filled-work.pdf":"-answers.pdf");link.click();
      window.setTimeout(()=>URL.revokeObjectURL(blob),60_000);setNotice("Your work PDF is ready.");
    }catch{setNotice("The PDF couldn’t be generated. Your work is still in this browser; try downloading without the original.");}
    finally{setExporting(false);}
  }

  return (
    <div className="mx-auto max-w-[100rem] px-3 py-5 sm:px-6">
      <header className="mb-5 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--surface-border)] pb-4">
        <div>
          <Link href={pilotArchive} className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold text-accent hover:underline"><ArrowLeft className="size-4" aria-hidden="true"/>Save &amp; close</Link>
          <p className="text-xs font-semibold text-secondary">Cambridge IGCSE Biology · {exam.code} · June 2024</p>
          <h1 className="mt-1 text-xl font-bold tracking-tight sm:text-2xl">{exam.title}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <p role="status" className="text-xs text-secondary">{storageError?"Unable to save on this device. Download a copy before leaving.":work?"Saved on this device":"Loading your work…"}</p>
          <button type="button" className={button} aria-expanded={exportOpen} onClick={()=>setExportOpen(!exportOpen)}><Download className="size-4" aria-hidden="true"/>Download my work</button>
        </div>
      </header>
      {exportOpen&&<section className={surface+" mb-4 p-4"} aria-label="Download options">
        <h2 className="font-semibold">Download your work as a PDF</h2>
        <p className="mt-1 text-sm text-secondary">Download just your answers and working, or add the <DocumentLink className="font-semibold text-accent hover:underline" href={exam.source}>official question paper</DocumentLink> to put your answers after the matching pages. Nothing is uploaded.</p>
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <label className="grid gap-1 text-sm">Add the original PDF (optional)<input type="file" accept="application/pdf,.pdf" className="max-w-full text-sm" onChange={e=>{const file=e.target.files?.[0];if(file)void loadOriginal(file);}}/></label>
          {original&&<button type="button" className={button} onClick={()=>{setOriginal(undefined);setNotice("");}}>Remove original</button>}
          <button type="button" disabled={!hasWork||exporting} onClick={download} className={accent}>{exporting?"Preparing PDF…":original?"Download paper with answers":"Download answers PDF"}</button>
        </div>
        {!hasWork&&<p className="mt-2 text-xs text-secondary">Add an answer or working before downloading.</p>}
        <p role="status" className="mt-2 text-sm text-secondary">{notice}</p>
      </section>}
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_19rem] xl:grid-cols-[minmax(0,1fr)_21rem]">
        <section aria-label="Question paper and answers" className="min-w-0 space-y-3">
          <section className={surface+" overflow-hidden"} aria-label="Official question paper">
            <div className="flex flex-wrap items-center justify-between gap-2 p-3">
              <h2 ref={heading} tabIndex={-1} className="scroll-mt-24 rounded text-sm font-bold focus-visible:outline-accent">{active?`Question ${active.number} · ${active.marks} ${active.marks===1?"mark":"marks"}`:"Cover page"}</h2>
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-secondary">
                {active&&active.endPage>active.page&&<>
                  <button type="button" className={button} aria-label="Previous question page" disabled={documentPage<=active.page} onClick={()=>setPage(documentPage-1)}><ArrowLeft className="size-4" aria-hidden="true"/></button>
                  <span>Page {documentPage} of {active.endPage}</span>
                  <button type="button" className={button} aria-label="Next question page" disabled={documentPage>=active.endPage} onClick={()=>setPage(documentPage+1)}><ArrowRight className="size-4" aria-hidden="true"/></button>
                </>}
                <DocumentLink href={documentHref} className="inline-flex min-h-9 items-center gap-1 font-semibold text-accent hover:underline">Official PDF <ArrowUpRight className="size-4" aria-hidden="true"/></DocumentLink>
              </div>
            </div>
            <iframe key={documentHref} src={documentHref} title={`Official exam PDF, page ${documentPage}`} referrerPolicy="no-referrer" className="block h-[55dvh] min-h-72 w-full border-0 bg-[var(--surface-strong)] lg:h-[62dvh]" />
            <p className="px-3 py-2 text-xs text-secondary">Question buttons open the matching PDF position. If your browser jumps to the top of the page, scroll within the PDF to the question number.</p>
          </section>
          {active ? (<section key={active.number} className={surface+" space-y-4 p-4 sm:p-5"} aria-label={`Answer question ${active.number}`}>
            {active.kind==="choice"?(
              <fieldset disabled={!work||finished}>
                <legend className="mb-3 font-semibold">Your choice for question {active.number}</legend>
                <div className="flex flex-wrap gap-2">
                  {choices.map(choice=><label key={choice} className={button+(response.answer===choice?" border-accent/60 bg-accent/15 text-accent":"")}>
                    <input type="radio" name={"exam-choice-"+active.number} value={choice} checked={response.answer===choice} onChange={()=>edit({...response,answer:choice})} className="accent-accent"/>{choice}
                  </label>)}
                  {response.answer&&!finished&&<button type="button" className={button} onClick={()=>edit({...response,answer:""})}>Clear choice</button>}
                </div>
              </fieldset>
            ):(
              <label className="grid gap-2 font-semibold"><span className="inline-flex items-center gap-2"><Type className="size-4 text-accent" aria-hidden="true" />Type your answer</span>
                <textarea value={response.answer} onChange={e=>edit({...response,answer:e.target.value})} readOnly={!work||finished} maxLength={9000} rows={6} placeholder="Use the subpart labels from the paper, e.g. (a)(i)." className="w-full rounded-xl border border-[var(--surface-border)] bg-primary p-3 text-base font-normal focus:border-accent"/>
              </label>
            )}
            <div className="flex flex-wrap gap-2">
              <button type="button" className={button} aria-expanded={showSheet} onClick={()=>setShowSheet(!showSheet)}><PenLine className="size-4" aria-hidden="true"/>{showSheet?"Hide working sheet":response.marks.length?"Show saved working":"Open working sheet"}</button>
              {active.number<exam.questions.length&&<button type="button" className={button} onClick={()=>go(active.number+1)}>Next question <ArrowRight className="size-4" aria-hidden="true"/></button>}
            </div>
            {showSheet&&<ExamMarkup marks={response.marks} onChange={marks=>edit({...response,marks})} disabled={!work||finished}/>}
          </section>):<button type="button" className={button} disabled={!work} onClick={()=>go(1)}>Go to question 1 <ArrowRight className="size-4" aria-hidden="true"/></button>}
        </section>

        <aside className="order-first min-w-0 space-y-3 lg:order-last lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto" aria-label="Exam controls">
          <div className={surface+" overflow-hidden"}>
            <div className="p-3 pb-0"><PracticeClock remaining={remaining} total={clock.total} state={finished?"finished":clock.status}
              detail={extra?`+${extra}% extra time`:undefined}/></div>
            <div className="space-y-3 p-4">
              {work&&clock.status==="ready"&&<ExtraTimePicker initial={extra} value={extraInvalid?null:extra} onChange={value=>{
                setExtraInvalid(!isExamExtraPercent(value));
                if (isExamExtraPercent(value)&&live.current?.clock.status==="ready") save({...live.current,clock:readyClock(exam.minutes,value)});
              }}/>}
              {finished?<p role="status" className="text-sm font-semibold">{remaining?"Attempt finished.":"Time’s up. Your work is locked and ready to download."}</p>:(
                <div className="flex flex-wrap gap-2">
                  <button type="button" disabled={!work||extraInvalid} className={accent+" flex-1"} onClick={()=>timer(clock.status==="running"?"pause":"start")}>{clock.status==="running"?<Pause className="size-4" aria-hidden="true"/>:<Play className="size-4" aria-hidden="true"/>}{clock.status==="running"?"Pause":clock.status==="paused"?"Resume":"Start timer"}</button>
                  <button type="button" disabled={!work||clock.status==="ready"} className={button+" flex-1"} onClick={()=>setFinishConfirm(true)}><Square className="size-3.5" aria-hidden="true"/>Finish</button>
                </div>
              )}
              {clock.status==="running"&&!finished&&<p className="text-xs text-secondary">Pause before leaving if you want to save time for later.</p>}
              {finishConfirm&&!finished&&<div className="space-y-2 text-sm" role="alert"><p>Finish now? Your answers will be locked.</p><div className="flex gap-2"><button className={accent} onClick={()=>timer("finish")}>Finish attempt</button><button className={button} onClick={()=>setFinishConfirm(false)}>Keep working</button></div></div>}
            </div>
          </div>

          {finished ? <section className={surface+" space-y-2 p-3"} aria-label="After the paper">
            <h2 className="text-sm font-semibold">What next?</h2>
            {hasWork && <SavePaperToNotebook className={button} label="Save annotated work to My Notebook" scope={accountKey} capture={()=>{
              const title=[exam.title,exam.code].filter(Boolean).join(" · ");
              return {title,source:notebookPaperSource("igcse/biology/cambridge",archivePaper?pastPaperKey(archivePaper):undefined,title),
                responses:exam.questions.flatMap(q=>{
                  const response=live.current?.responses[q.number];
                  return response&&hasExamResponse(response)?[{label:`Question ${q.number}`,page:q.page,...response}]:[];
                })};
            }}/>}
            <FinishedPaperReview archive="igcse/biology/cambridge" paper={archivePaper} scheme={{url:exam.markScheme}} source={()=>({
              title: `June 2024 · ${exam.code} · ${exam.title}`,
              subject: "Cambridge IGCSE Biology",
              href: pilotArchive,
              question: active ? String(active.number) : undefined,
              paperUrl: exam.source,
            })}/>
          </section> : <button type="button" className={button+" w-full"} onClick={()=>setMistakeSource({
            title: `${exam.code} · ${exam.title}${active ? ` · Question ${active.number}` : ""}`,
            subject: "Cambridge IGCSE Biology",
            href: pilotArchive,
            paperUrl: active ? `${exam.source}#page=${active.page}` : exam.source,
          })}>
            <NotebookPen className="size-4" aria-hidden="true"/>Add to Mistake Bank
          </button>}

          <nav className={surface+" p-4"} aria-label="Questions">
            <div className="flex flex-wrap items-baseline justify-between gap-1"><h2 className="font-bold">Questions</h2><p role="status" className="text-xs font-semibold text-accent">{totalAnswered} of {exam.questions.length} answered</p></div>
            <progress aria-label="Questions answered" className="my-2 h-1.5 w-full accent-accent" value={totalAnswered} max={exam.questions.length}/>
            <div className="grid max-h-[35dvh] grid-cols-5 gap-1.5 overflow-y-auto p-0.5 lg:max-h-none">
              <button type="button" disabled={!work} onClick={()=>go(0)} aria-current={state.active===0?"step":undefined} className={button+" col-span-2 px-1 aria-[current=step]:border-accent aria-[current=step]:text-accent"}>Cover</button>
              {exam.questions.map(q=>{
                const answered=isExamQuestionAnswered(q,state.responses[q.number]);
                return <button type="button" key={q.number} disabled={!work} aria-current={state.active===q.number?"step":undefined} aria-label={`Question ${q.number}, ${answered?"answered":"not answered"}`} onClick={()=>go(q.number)} className={button+" px-1 aria-[current=step]:border-accent aria-[current=step]:text-accent"+(answered?" bg-accent/15":"")}>{q.number}</button>;
              })}
            </div>
          </nav>
          <details className={surface+" p-3"}><summary className="cursor-pointer px-1 py-1 text-sm font-semibold">Open calculator</summary><div className="mt-2"><ExamCalculator /></div></details>
        </aside>
      </div>
      {mistakeSource && <PaperMistakeDialog source={mistakeSource} close={()=>setMistakeSource(null)} />}
    </div>
  );
}
