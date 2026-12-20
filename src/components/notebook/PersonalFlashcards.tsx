"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useStudy } from "@/components/study/studyStorage";
import { cleanRetryHref } from "@/lib/cleanRetry";
import { notebookSource } from "@/lib/notebookContext";
import { createNotebookNote, updateNotebookNote } from "@/lib/notebook";
import { addNotebookRecall, notebookAnswerLimit, notebookPromptLimit, personalFlashcardTsv, rateNotebookRecall, type NotebookRecallRating } from "@/lib/notebookRecall";
import { notebookDueReviewRefs, resolveNotebookReviewCard } from "@/lib/notebookReviewQueue";
import { ensureNotebookSubjectShelf, notebookCourseFromResource, notebookNoteCourses, notebookShelfSubject, type NotebookShelfSubject } from "@/lib/notebookSubjectShelves";
import { mistakeReviewHref, paperQuestionTarget } from "@/lib/paperQuestionRetry";
import { NotebookReviewQueue } from "./NotebookReviewQueue";
import { useNotebookSession } from "./useNotebookSession";
import { NotebookRecall } from "./NotebookRecall";

export function PersonalFlashcards({scope, subjects, initialCourse, noteId, mistakeId}:{
  scope:string; subjects:readonly NotebookShelfSubject[]; initialCourse?:string; noteId?:string; mistakeId?:string;
}){
  const {subjects:local, mistakes}=useStudy();
  const {state,status,commit}=useNotebookSession(scope);
  const [course,setCourse]=useState<string>();
  const [review,setReview]=useState(false);
  const [activePage,setActivePage]=useState<string>();
  const [message,setMessage]=useState("");
  const [now,setNow]=useState(()=>Date.now());
  useEffect(()=>{
    const timer=window.setInterval(()=>setNow(Date.now()),10000);
    return ()=>window.clearInterval(timer);
  },[]);
  const sourceNote=state?.notes.find(n=>n.id===noteId&&n.archivedAt===null);
  const mistake=mistakeId?mistakes.find(item=>item.id===mistakeId):undefined;
  const paperTarget = mistake && paperQuestionTarget(mistake);
  const guidedRetry = mistake && paperTarget ? mistakeReviewHref(mistake.id) : undefined;
  const mistakeHref = mistake && (paperTarget?.source || cleanRetryHref(mistake.href, mistake.question) || mistake.href);
  const original=mistakeHref?notebookSource(mistakeHref,"Original question"):undefined;
  const noteCourse = sourceNote
    ? state?.sections.find(section => section.id === sourceNote.sectionId)?.coursePath ?? notebookNoteCourses(sourceNote)[0]
    : undefined;
  const inferred = notebookCourseFromResource(mistake?.href) ?? noteCourse;
  const exact=notebookShelfSubject(initialCourse??inferred??"");
  const allSubjects=[...new Map([...subjects,...local,...(exact?[exact]:[])].map(s=>[s.path,s])).values()];
  const selected=course??exact?.path??"";
  const chosen=allSubjects.find(s=>s.path===selected);
  const all=state?.notes.filter(note=>note.archivedAt===null)??[];
  const scoped=selected==="all"?all:all.filter(n=>{
    const section=state?.sections.find(s=>s.id===n.sectionId);
    const paths=[section?.coursePath,...notebookNoteCourses(n)].filter(Boolean);
    return selected?paths.includes(selected):!paths.length;
  });
  const cards=scoped.flatMap(n=>n.recall??[]);
  const due=notebookDueReviewRefs(scoped,now).length;
  const page=scoped.find(n=>n.id===activePage);
  const ready=status.kind!=="loading"&&!!state;

  function save(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    const form=event.currentTarget, data=new FormData(form);
    const prompt=String(data.get("prompt")??""), answer=String(data.get("answer")??"");
    let error="", savedId="";
    const saved=commit(latest=>{
      let work=latest;
      const dest=latest.notes.find(n=>n.id===sourceNote?.id&&n.archivedAt===null);
      let destId=dest?.id;
      if(!destId){
        const shelf=ensureNotebookSubjectShelf(latest,chosen);
        if(!shelf.sectionId){error="There’s no room for another deck.";return latest;}
        const name=mistake?("Flashcards · "+mistake.title).slice(0,100):"Personal flashcards";
        const prior=shelf.state.notes.find(n=>n.sectionId===shelf.sectionId&&n.archivedAt===null&&n.title===name&&n.resource?.href===original?.href);
        if(prior)destId=prior.id;
        else {
          const created=createNotebookNote(shelf.state,shelf.sectionId,name,original);
          if(!created.id){error="Your Notebook has reached its page limit.";return latest;}
          destId=created.id;
          work=created.state;
        }
      }
      const note=work.notes.find(n=>n.id===destId);
      if(!note){error="The source note is no longer available.";return latest;}
      const fresh=addNotebookRecall(note.recall??[],prompt,answer);
      if(!fresh.card){error=fresh.error??"The card couldn’t be saved.";return latest;}
      const recall=fresh.cards.map(c=>c.id===fresh.card?.id&&data.has("personal")?{...c,personal:true as const}:c);
      savedId=note.id;
      return updateNotebookNote(work,note.id,{recall});
    });
    if(!saved||error){setMessage(error||"The card didn’t save. Your draft is still here.");return;}
    if(!savedId)return;
    form.reset();
    if(sourceNote)setCourse(noteCourse ?? "");
    setActivePage(savedId); setNow(Date.now()); setMessage("Flashcard saved.");
  }

  function rate(noteId:string,cardId:string,rating:NotebookRecallRating,when:number){
    const ref=notebookDueReviewRefs(scoped,when).find(r=>r.noteId===noteId&&r.cardId===cardId);
    if(!ref)return false;
    let applied=false;
    const saved=commit(latest=>{
      const note=latest.notes.find(n=>n.id===ref.noteId);
      const existing=resolveNotebookReviewCard(note,ref,when);
      if(!note||!existing)return latest;
      applied=true;
      return updateNotebookNote(latest,note.id,{recall:note.recall?.map(c=>c.id===ref.cardId?rateNotebookRecall(c,rating,when):c)},when);
    });
    return saved&&applied;
  }

  function download(anki:boolean){
    const body=personalFlashcardTsv(cards,anki);
    if(!body)return;
    const url=URL.createObjectURL(new Blob([body],{type:"text/tab-separated-values;charset=utf-8"})), anchor=document.createElement("a");
    anchor.href=url; anchor.download=anki?"elevateu-anki.tsv":"elevateu-quizlet.tsv"; anchor.click();
    window.setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  const control="min-h-11 rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] px-3 py-2";
  const action=control+" font-semibold text-accent hover:underline disabled:opacity-50";
  return <main className="mx-auto max-w-5xl space-y-5 p-4 sm:p-8">
    <div className="flex flex-wrap gap-4 text-sm text-accent"><Link href="/hub">My Desk</Link><Link href="/hub?view=notebook">My Notebook</Link>{exact&&<Link href={exact.path+"/flashcards"}>Course flashcards</Link>}</div>
    <header className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-5">
      <h1 className="text-3xl font-bold">Personal flashcards</h1>
      <p className="mt-2 text-secondary">Make cards in your own words. Reviews use the same queue as My Notebook.</p>
    </header>
    {!ready&&<p role="status">{status.kind==="error"?status.message:"Loading your flashcards…"}</p>}
    {ready&&<>
      <section className="space-y-3 rounded-2xl border border-[var(--surface-border)] p-5" aria-label="Your decks">
        <label className="grid gap-2">Subject deck<select className={control} value={selected} onChange={e=>{setCourse(e.target.value);setActivePage(undefined);}}><option value="">General</option><option value="all">All subjects</option>{allSubjects.map(s=><option key={s.path} value={s.path}>{s.name} · {s.board} · {s.level}</option>)}</select></label>
        <p>{cards.length} {cards.length===1?"card":"cards"} · {due} due now</p>
        <div className="flex flex-wrap gap-2"><button type="button" className={action} onClick={()=>setReview(true)} disabled={!due}>Review due cards</button>
          <button type="button" className={action} onClick={()=>download(true)} disabled={!cards.some(c=>c.personal)}>Download for Anki</button>
          <button type="button" className={action} onClick={()=>download(false)} disabled={!cards.some(c=>c.personal)}>Download for Quizlet</button></div>
        <p className="text-sm text-secondary">Exports include only cards you’ve marked as your original writing. Import using tabs between question and answer and new lines between cards.</p>
      </section>
      <form onSubmit={save} className="grid gap-3 rounded-2xl border border-[var(--surface-border)] p-5">
        <h2 className="text-xl font-bold">New flashcard</h2>
        {sourceNote&&<p>From your note: {sourceNote.title}<span className="block text-sm text-secondary">This card stays with its source note.</span></p>}
        {mistake&&<p>From Mistake Bank: {mistake.title}{original&&<> · <Link className="text-accent underline" href={original.href}>Open original question</Link></>}{guidedRetry&&<> · <Link className="text-accent underline" href={guidedRetry}>Retry this question</Link></>}</p>}
        {(noteId&&!sourceNote||mistakeId&&!mistake)&&<p className="text-secondary">That source wasn’t found on this device. You can still create a card without it.</p>}
        <label className="grid gap-2">Question<input className={control} name="prompt" maxLength={notebookPromptLimit} required/></label>
        <label className="grid gap-2">Answer<textarea className={control} name="answer" maxLength={notebookAnswerLimit} rows={3} required/></label>
        <label className="flex min-h-11 items-center gap-2"><input type="checkbox" name="personal"/> These are my own words, not copied material. Allow export of this card.</label>
        <button type="submit" className={action+" justify-self-start"} disabled={selected==="all"&&!sourceNote}>Save card</button>
        {selected==="all"&&!sourceNote&&<p className="text-sm text-secondary">Choose General or a subject to make a new card.</p>}
        <p role="status" className="text-secondary">{message}</p>
      </form>
      <section className="space-y-3 rounded-2xl border border-[var(--surface-border)] p-5"><h2 className="text-xl font-bold">Cards by notebook page</h2>
        {!cards.length&&<p>No cards in this deck yet.</p>}
        {scoped.filter(n=>n.recall?.length).map(n=><div key={n.id} className="flex flex-wrap items-center gap-2"><button type="button" className={action} aria-expanded={page?.id===n.id} onClick={()=>setActivePage(page?.id===n.id?undefined:n.id)}>{n.title} · {n.recall?.length}</button>{n.resource&&<Link href={n.resource.href} className="text-accent underline">Open source</Link>}<Link href={"/hub?view=notebook&noteId="+encodeURIComponent(n.id)} className="text-accent underline">Open note</Link></div>)}
        {page&&<NotebookRecall key={page.id} cards={page.recall??[]} onChange={recall=>{if(!commit(latest=>updateNotebookNote(latest,page.id,{recall})))setMessage("The card change didn’t save. Try again.");}}/>}
      </section>
      {review&&<NotebookReviewQueue notes={scoped} onRate={rate} onClose={()=>{setReview(false);setNow(Date.now());}} onOpenNote={id=>{window.location.assign("/hub?view=notebook&noteId="+encodeURIComponent(id));}}/>}
    </>}
  </main>;
}
