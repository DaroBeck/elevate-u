"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useStudy } from "@/components/study/studyStorage";
import { cleanRetryHref } from "@/lib/cleanRetry";
import { notebookSource } from "@/lib/notebookContext";
import { createNotebookNote, updateNotebookNote, type NotebookNote } from "@/lib/notebook";
import { cleanCardTags, notebookAnswerLimit, notebookPromptLimit, personalFlashcardTsv, rateNotebookRecall, type NotebookRecallCard, type NotebookRecallRating } from "@/lib/notebookRecall";
import { notebookDueReviewRefs, resolveNotebookReviewCard } from "@/lib/notebookReviewQueue";
import { ensureNotebookSubjectShelf, notebookCourseFromResource, notebookPageCourses, notebookShelfSubject, type NotebookShelfSubject } from "@/lib/notebookSubjectShelves";
import { mistakeReviewHref, paperQuestionTarget } from "@/lib/paperQuestionRetry";
import { flashcardProfiles, upgradeFlashcardSchedule, type FlashcardProfile } from "@/lib/flashcardScheduler";
import { appendFlashcardDrafts, buildCardDrafts, parseFlashcardDrafts, type FlashcardKind } from "@/lib/flashcardComposer";
import { flashcardDeckStats, matchesFlashcard, type FlashcardFilter } from "@/lib/flashcardDeck";
import { NotebookReviewQueue } from "./NotebookReviewQueue";
import { useNotebookSession } from "./useNotebookSession";
import { NotebookRecall } from "./NotebookRecall";
import { BookOpenCheck, CalendarDays, ChevronDown, Download, Layers, Plus, Search, Star } from "lucide-react";

const control="min-h-11 min-w-0 rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] px-3 py-2";
const action=control+" font-semibold text-accent inline-flex items-center justify-center gap-1.5 hover:underline disabled:opacity-50";
const panel="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-4 sm:p-5";
const dateFormat=new Intl.DateTimeFormat("en-GB",{weekday:"short",day:"numeric",month:"short",hour:"numeric",minute:"2-digit"});
const blank="__new";
const profiles=Object.entries(flashcardProfiles) as [FlashcardProfile, typeof flashcardProfiles[FlashcardProfile]][];
const filters:[FlashcardFilter,string][]=[["all","All cards"],["due","Due now"],["new","New"],["learning","Learning"],["review","Review"],["difficult","Needs attention"],["marked","Starred"],["suspended","Suspended"]];

export function PersonalFlashcards({scope, subjects, initialCourse, noteId, mistakeId}:{
  scope:string; subjects:readonly NotebookShelfSubject[]; initialCourse?:string; noteId?:string; mistakeId?:string;
}){
  const {subjects:local, mistakes}=useStudy();
  const {state,status,commit}=useNotebookSession(scope);
  const [course,setCourse]=useState<string>();
  const [review,setReview]=useState<"due"|"cram">();
  const [reviewFiltered,setReviewFiltered]=useState(false);
  const [activePage,setActivePage]=useState<string>();
  const [deck,setDeck]=useState("");
  const [newDeck,setNewDeck]=useState("");
  const [message,setMessage]=useState("");
  const [kind,setKind]=useState<FlashcardKind|"bulk">("basic");
  const [front,setFront]=useState("");
  const [back,setBack]=useState("");
  const [tags,setTags]=useState("");
  const [personal,setPersonal]=useState(false);
  const [profile,setProfile]=useState<FlashcardProfile>("steady");
  const [applyProfile,setApplyProfile]=useState<FlashcardProfile>("steady");
  const [query,setQuery]=useState("");
  const [filter,setFilter]=useState<FlashcardFilter>("all");
  const [tag,setTag]=useState("");
  const [limit,setLimit]=useState(30);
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
    ? notebookPageCourses(sourceNote,state?.sections.find(section => section.id === sourceNote.sectionId))[0]
    : undefined;
  const inferred = notebookCourseFromResource(mistake?.href) ?? noteCourse;
  const exact=notebookShelfSubject(initialCourse??inferred??"");
  const associated=state?.sections.flatMap(section=>{const subject=notebookShelfSubject(section.coursePath??section.restoredCoursePath??"");return subject?[subject]:[];})??[];
  const allSubjects=[...new Map([...associated,...subjects,...local,...(exact?[exact]:[])].map(s=>[s.path,s])).values()];
  const selected=course??exact?.path??"";
  const chosen=allSubjects.find(s=>s.path===selected);
  const all=state?.notes.filter(note=>note.archivedAt===null)??[];
  const scoped=selected==="all"?all:all.filter(n=>{
    const section=state?.sections.find(s=>s.id===n.sectionId);
    const paths=notebookPageCourses(n,section);
    return selected?paths.includes(selected):!paths.length;
  });
  const activeDeck=scoped.find(n=>n.id===deck);
  const deckNotes=activeDeck?[activeDeck]:scoped;
  const cards=deckNotes.flatMap(n=>n.recall??[]);
  const stats=flashcardDeckStats(cards,now);
  const due=notebookDueReviewRefs(deckNotes,now).length;
  const page=scoped.find(n=>n.id===activePage);
  const ready=status.kind!=="loading"&&!!state;
  const allTags=[...new Set(cards.flatMap(card=>card.tags??[]))].sort();
  const matched=deckNotes.flatMap(note=>(note.recall??[]).filter(card=>matchesFlashcard(card,filter,query,tag,now)).map(card=>({note,card})));
  const matchingKeys=new Set(matched.map(({note,card})=>note.id+":"+card.id));
  const reviewNotes=reviewFiltered?deckNotes.map(note=>({...note,recall:note.recall?.filter(card=>matchingKeys.has(note.id+":"+card.id))})):deckNotes;
  const draft=kind==="bulk"?parseFlashcardDrafts(front):{drafts:buildCardDrafts(kind,front,back),skipped:0};

  function save(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(!draft.drafts.length){setMessage("No valid cards yet. Check the preview and syntax above.");return;}
    if(selected==="all"&&!sourceNote){setMessage("Choose a subject or General first.");return;}
    if(deck===blank&&!newDeck.trim()){setMessage("Enter a title for this deck.");return;}
    let error="", savedId="", added=0, skipped=0, savedAt=now;
    const saved=commit(latest=>{
      let work=latest;
      const dest=latest.notes.find(n=>n.id===(sourceNote?.id??activeDeck?.id)&&n.archivedAt===null);
      let destId=dest?.id;
      if((sourceNote||activeDeck)&&!dest){error="That note or deck was removed. Choose another.";return latest;}
      if(!destId){
        const shelf=ensureNotebookSubjectShelf(latest,chosen);
        if(!shelf.sectionId){error="There’s no room for another deck.";return latest;}
        work=shelf.state;
        const name=deck===blank?newDeck.trim().slice(0,100):mistake?("Flashcards · "+mistake.title).slice(0,100):"Personal flashcards";
        const prior=shelf.state.notes.find(n=>n.sectionId===shelf.sectionId&&n.archivedAt===null&&n.title.toLocaleLowerCase()===name.toLocaleLowerCase()&&n.resource?.href===original?.href);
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
      const fresh=appendFlashcardDrafts(note.recall??[],draft.drafts,{profile,tags:cleanCardTags(tags),personal});
      if(!fresh.added){error="No cards saved: duplicate cards or this deck has reached its 150-card limit.";return latest;}
      added=fresh.added;skipped=fresh.skipped+draft.skipped;savedAt=fresh.cards.at(-1)?.createdAt??now;
      savedId=note.id;
      return updateNotebookNote(work,note.id,{recall:fresh.cards});
    });
    if(!saved||error){setMessage(error||"The cards didn’t save. Your draft is still here.");return;}
    if(!savedId)return;
    // Keep incomplete bulk text when some rows failed; never silently discard it.
    if(!skipped){setFront("");setBack("");setTags("");setPersonal(false);}
    if(sourceNote)setCourse(noteCourse ?? "");
    setDeck(savedId);setActivePage(undefined); setNow(savedAt); setMessage(`Saved ${added} ${added===1?"card":"cards"}.${skipped?` ${skipped} duplicate, incomplete or over-limit entries skipped; your input is still here.`:""}`);
  }

  function rate(noteId:string,cardId:string,rating:NotebookRecallRating,when:number){
    const ref=notebookDueReviewRefs(deckNotes,when).find(r=>r.noteId===noteId&&r.cardId===cardId);
    if(!ref)return false;
    let applied=false;
    const prior=deckNotes.find(n=>n.id===noteId)?.recall?.find(c=>c.id===cardId);
    const saved=commit(latest=>{
      const note=latest.notes.find(n=>n.id===ref.noteId);
      const existing=resolveNotebookReviewCard(note,ref,when);
      if(!note||!existing||!prior||existing.attempts!==prior.attempts||existing.lastReviewedAt!==prior.lastReviewedAt||existing.prompt!==prior.prompt||existing.answer!==prior.answer)return latest;
      applied=true;
      return updateNotebookNote(latest,note.id,{recall:note.recall?.map(c=>c.id===ref.cardId?rateNotebookRecall(c,rating,when):c)},when);
    });
    return saved&&applied;
  }

  function changeCard(note:NotebookNote,card:NotebookRecallCard,patch:Partial<NotebookRecallCard>){
    let changed=false;
    const saved=commit(latest=>{
      const actual=latest.notes.find(n=>n.id===note.id&&n.archivedAt===null);
      const target=actual?.recall?.find(c=>c.id===card.id);
      if(!actual||!target||target.prompt!==card.prompt||target.answer!==card.answer||target.dueAt!==card.dueAt||target.attempts!==card.attempts)return latest;
      changed=true;
      return updateNotebookNote(latest,note.id,{recall:actual.recall?.map(c=>c.id===target.id?{...target,...patch}:c)});
    });
    setMessage(saved&&changed?"Card updated.":"The card changed or didn’t save. Refresh and try again.");
  }

  function applySettings(){
    const ids=new Set(deckNotes.map(n=>n.id));
    let changed=0;
    const saved=commit(latest=>{
      let next=latest;
      for(const note of latest.notes){
        if(note.archivedAt!==null||!ids.has(note.id)||!note.recall?.length)continue;
        changed+=note.recall.length;
        next=updateNotebookNote(next,note.id,{recall:note.recall.map(c=>({...c,schedule:upgradeFlashcardSchedule(c,applyProfile)}))});
      }
      return next;
    });
    setMessage(saved?`Updated ${changed} cards' scheduling profile. Existing due dates were not changed.`:"Couldn’t apply settings. Try again.");
  }

  function download(anki:boolean){
    const body=personalFlashcardTsv(cards,anki);
    if(!body)return;
    const url=URL.createObjectURL(new Blob([body],{type:"text/tab-separated-values;charset=utf-8"})), anchor=document.createElement("a");
    anchor.href=url; anchor.download=anki?"elevateu-anki.tsv":"elevateu-quizlet.tsv"; anchor.click();
    window.setTimeout(()=>URL.revokeObjectURL(url),1000);
  }

  return <main className="mx-auto max-w-6xl space-y-4 p-4 sm:p-8">
    <div className="flex flex-wrap gap-4 text-sm text-accent"><Link href="/hub">My Desk</Link><Link href="/hub?view=notebook">My Notebook</Link>{exact&&<Link href={exact.path+"/flashcards"}>Course flashcards</Link>}</div>
    <header className={panel+" flex flex-wrap justify-between items-start gap-3"}>
      <div><div className="flex items-center gap-2 text-accent text-sm"><Layers size={20}/> Study Cards</div><h1 className="mt-2 text-3xl font-bold">Personal flashcards</h1><p className="mt-2 text-secondary">Turn your own notes into recall cards, organise decks and practise a little each day.</p></div>
      <Link href="/hub?view=arcade&game=recall" className={action}>Recall Arcade</Link>
    </header>
    {!ready&&<p role="status">{status.kind==="error"?status.message:"Loading your flashcards…"}</p>}
    {ready&&<>
      <section className={panel+" space-y-3"} aria-label="Your decks">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-2">Subject deck<select className={control} value={selected} onChange={e=>{setCourse(e.target.value);setActivePage(undefined);setDeck("");setTag("");setLimit(30);}}><option value="">General</option><option value="all">All subjects</option>{allSubjects.map(s=><option key={s.path} value={s.path}>{s.name} · {s.board} · {s.level}</option>)}</select></label>
          <label className="grid gap-2">Deck or Notebook page<select className={control} value={deck} onChange={e=>{setDeck(e.target.value);setTag("");setLimit(30);setActivePage(undefined);}}><option value="">All decks in this subject</option>{scoped.filter(n=>n.recall?.length||n.id===deck).map(n=><option key={n.id} value={n.id}>{n.title} ({n.recall?.length??0})</option>)}{selected!=="all"&&!sourceNote&&<option value={blank}>+ Create named deck</option>}</select></label>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{[["Due now",due],["New",stats.newCards],["Learning",stats.learning],["Review",stats.review]].map(([label,count])=><div key={label} className="min-w-0 rounded-xl border border-[var(--surface-border)] bg-primary-light/40 p-3"><p className="text-sm text-secondary">{label}</p><strong className="text-2xl">{count}</strong></div>)}</div>
        <p className="text-sm text-secondary">{stats.total} cards total · {stats.suspended} suspended · {stats.reviewedToday} recorded adaptive ratings today</p>
        <div className="flex flex-wrap gap-2"><button type="button" className={action} onClick={()=>{setReviewFiltered(false);setReview("due");}} disabled={!due}><BookOpenCheck size={17}/> Review due cards</button><button type="button" className={action} onClick={()=>{setReviewFiltered(false);setReview("cram");}} disabled={!stats.active}>Practice all</button>
          <button type="button" className={action} onClick={()=>download(true)} disabled={!cards.some(c=>c.personal)}><Download size={16}/> Anki TSV</button>
          <button type="button" className={action} onClick={()=>download(false)} disabled={!cards.some(c=>c.personal)}><Download size={16}/> Quizlet TSV</button></div>
        <p className="text-xs text-secondary">Only cards explicitly marked as your own original writing can be exported. Practice all leaves due dates unchanged.</p>
        <details className="rounded-xl border border-[var(--surface-border)] p-3">
          <summary className="cursor-pointer font-semibold">Scheduling options <ChevronDown size={15} className="inline"/></summary>
          <div className="mt-3 grid gap-2"><p className="text-sm">New cards learn with short review steps, then intervals grow when you remember them. ElevateU’s adaptive method is not FSRS. Older cards retain their existing schedule until you choose an adaptive profile.</p><label className="grid gap-2">Profile for current deck<select className={control} value={applyProfile} onChange={e=>setApplyProfile(e.target.value as FlashcardProfile)}>{profiles.map(([key,p])=><option key={key} value={key}>{p.label} · steps {p.steps.join(", ")} min</option>)}</select></label><button className={action+" justify-self-start"} disabled={!cards.length} type="button" onClick={applySettings}>Apply to {activeDeck?"this deck":selected==="all"?"all subject decks":"all decks in this subject"}</button><p className="text-xs text-secondary">Existing due dates and recorded review history are not changed. Future ratings use the new profile.</p></div>
        </details>
      </section>

      <section className={panel+" space-y-3"} aria-label="Upcoming reviews">
        <div className="flex items-center gap-2"><CalendarDays className="text-accent" size={20}/><h2 className="text-lg font-bold">Upcoming reviews</h2></div>
        <p className="text-sm text-secondary">Scheduled cards over the next seven days. Today includes overdue cards. This is a snapshot, not a forecast of new cards you’ll add.</p>
        <div className="grid grid-cols-7 gap-1.5 min-w-0">{stats.workload.map(({date,count},i)=><div key={date} className="grid gap-1 text-center justify-items-center min-w-0" title={`${new Date(date).toLocaleDateString("en-GB")} · ${count} cards`}><strong className="text-xs tabular-nums">{count}</strong><div className="w-full max-w-12 h-16 rounded-md bg-primary-light/40 flex items-end overflow-hidden"><div className="w-full rounded-md bg-accent/60" style={{height:`${Math.max(count?6:0,count/Math.max(1,...stats.workload.map(x=>x.count))*100)}%`}}/></div><span className="text-[10px] sm:text-xs text-secondary">{i===0?"Today":new Date(date).toLocaleDateString("en-GB",{weekday:"short"})}</span></div>)}</div>
      </section>

      <form onSubmit={save} className={panel+" grid gap-3"}>
        <h2 className="flex items-center gap-2 text-xl font-bold"><Plus size={20}/> Create cards</h2>
        {sourceNote&&<p>From your note: {sourceNote.title}<span className="block text-sm text-secondary">Cards stay with their source note.</span></p>}
        {mistake&&<p>From Mistake Bank: {mistake.title}{original&&<> · <Link className="text-accent underline" href={original.href}>Open original question</Link></>}{guidedRetry&&<> · <Link className="text-accent underline" href={guidedRetry}>Retry this question</Link></>}</p>}
        {(noteId&&!sourceNote||mistakeId&&!mistake)&&<p className="text-secondary">That source wasn’t found on this device. You can still create a card without it.</p>}
        {deck===blank&&<label className="grid gap-2">New deck name<input className={control} value={newDeck} onChange={e=>setNewDeck(e.target.value)} maxLength={100} required/></label>}
        <label className="grid gap-2">Card type<select className={control} value={kind} onChange={e=>{setKind(e.target.value as typeof kind);setPersonal(false);}}><option value="basic">Question &amp; answer</option><option value="bidirectional">Both directions</option><option value="cloze">Fill in the blank</option><option value="bulk">Paste notes or tab-separated cards</option></select></label>
        {kind==="bulk"?<label className="grid gap-2">One pair per line<textarea className={control} rows={6} value={front} onChange={e=>setFront(e.target.value)} maxLength={80000} placeholder={"What is osmosis? >> Net movement of water…\nMitochondria <> Site of aerobic respiration"}/><small className="text-secondary">Use question &gt;&gt; answer, question :: answer, term &lt;&gt; definition for both directions, answer &lt;&lt; question, or tab-separated pairs. Cloze syntax works too.</small></label>:kind==="cloze"?<label className="grid gap-2">Sentence with masks<textarea className={control} rows={4} value={front} onChange={e=>setFront(e.target.value)} maxLength={4000} placeholder="The {{c1::nucleus::organelle}} contains {{c2::DNA}}."/><small className="text-secondary">Use {"{{c1::answer}}"} or {"{{c1::answer::hint}}"}; each number generates a card. Reuse a number for blanks you want to test together.</small></label>:<>
          <label className="grid gap-2">Question<input className={control} value={front} onChange={e=>setFront(e.target.value)} maxLength={notebookPromptLimit} required/></label>
          <label className="grid gap-2">Answer<textarea className={control} value={back} onChange={e=>setBack(e.target.value)} maxLength={kind==="bidirectional"?notebookPromptLimit:notebookAnswerLimit} rows={3} required/></label>
        </>}
        <div className="grid sm:grid-cols-2 gap-3"><label className="grid gap-2">Tags (comma separated)<input className={control} value={tags} onChange={e=>setTags(e.target.value)} maxLength={500} placeholder="cells, definitions"/></label>
        <label className="grid gap-2">Review profile<select className={control} value={profile} onChange={e=>setProfile(e.target.value as FlashcardProfile)}>{profiles.map(([key,p])=><option key={key} value={key}>{p.label}</option>)}</select></label></div>
        <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={personal} onChange={e=>setPersonal(e.target.checked)}/> I wrote every card in my own words, not copied material. Allow export.</label>
        {front&&<div className="rounded-xl border border-[var(--surface-border)] p-3"><p className="font-semibold">{draft.drafts.length} preview {draft.drafts.length===1?"card":"cards"}{draft.skipped>0?` · ${draft.skipped} incomplete rows`:""}</p>{draft.drafts.slice(0,4).map((d,i)=><div className="mt-2 rounded-lg bg-primary-light/40 p-2 break-words" key={i}><strong className="block whitespace-pre-wrap">{d.prompt}</strong><span className="text-sm text-secondary whitespace-pre-wrap">{d.answer}</span></div>)}{draft.drafts.length>4&&<p className="text-xs text-secondary mt-2">And {draft.drafts.length-4} more…</p>}{!draft.drafts.length&&<p className="text-sm text-secondary">Complete the card or correct the syntax.</p>}</div>}
        <button type="submit" className={action+" justify-self-start"} disabled={selected==="all"&&!sourceNote||!draft.drafts.length}>Save {draft.drafts.length||""} {draft.drafts.length===1?"card":"cards"}</button>
        {selected==="all"&&!sourceNote&&<p className="text-sm text-secondary">Choose General or a subject to make a new card.</p>}
      </form>
      <p role="status" className="text-sm font-semibold text-secondary">{message}</p>

      <section className={panel+" space-y-3"} aria-label="Manage cards">
        <h2 className="flex items-center gap-2 text-xl font-bold"><Search size={19}/> Browse cards</h2>
        <div className="grid gap-2 sm:grid-cols-3"><label className="grid gap-1 text-sm">Search<input className={control} type="search" placeholder="Question, answer or tag…" value={query} onChange={e=>{setQuery(e.target.value);setLimit(30);}}/></label><label className="grid gap-1 text-sm">Card status<select className={control} value={filter} onChange={e=>{setFilter(e.target.value as FlashcardFilter);setLimit(30);}}>{filters.map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label><label className="grid gap-1 text-sm">Tag<select className={control} value={tag} onChange={e=>{setTag(e.target.value);setLimit(30);}}><option value="">Every tag</option>{allTags.map(t=><option key={t} value={t}>{t}</option>)}</select></label></div>
        <p className="text-xs text-secondary">{matched.length} matching cards · Suspension keeps the card, but removes it from review queues.</p><div className="flex flex-wrap gap-2"><button type="button" className={action} disabled={!matched.some(({card})=>!card.suspended&&card.dueAt<=now)} onClick={()=>{setReviewFiltered(true);setReview("due");}}>Review matching due cards</button><button type="button" className={action} disabled={!matched.some(({card})=>!card.suspended)} onClick={()=>{setReviewFiltered(true);setReview("cram");}}>Practise matching cards</button></div>
        {!matched.length&&<p className="text-sm text-secondary">No matching cards. Try changing the filters or make a new card.</p>}
        {matched.slice(0,limit).map(({note,card})=><article key={note.id+":"+card.id} className="rounded-xl border border-[var(--surface-border)] p-3 grid gap-2 min-w-0">
          <div className="flex min-w-0 justify-between gap-2 items-start"><div className="min-w-0"><p className="whitespace-pre-wrap break-words font-semibold">{card.prompt}</p><p className="text-xs text-secondary mt-1">{note.title} · {card.suspended?"Suspended":card.attempts===0?"New":card.schedule?.phase==="learning"?"Learning":card.schedule?.phase==="relearning"?"Relearning":"Review"} · {card.dueAt<=now?"Due now":dateFormat.format(card.dueAt)}{card.schedule?.lapses?` · ${card.schedule.lapses} lapses`:""}</p></div><button type="button" aria-label={card.marked?"Unstar card":"Star card"} aria-pressed={!!card.marked} className={action+" shrink-0"} onClick={()=>changeCard(note,card,{marked:card.marked?undefined:true})}><Star size={17} fill={card.marked?"currentColor":"none"}/></button></div>
          {!!card.tags?.length&&<div className="flex flex-wrap gap-1">{card.tags.map(t=><button className="text-xs rounded-full border border-[var(--surface-border)] px-2 py-1" key={t} type="button" onClick={()=>setTag(t)}>{t}</button>)}</div>}
          <div className="flex flex-wrap gap-2"><button type="button" className={action} onClick={()=>changeCard(note,card,{suspended:card.suspended?undefined:true})}>{card.suspended?"Resume card":"Suspend card"}</button><Link className={action} href={"/hub?view=notebook&noteId="+encodeURIComponent(note.id)}>Open source note</Link><button type="button" className={action} onClick={()=>{setActivePage(note.id);requestAnimationFrame(()=>document.getElementById("flashcards-page-editor")?.scrollIntoView({block:"start"}));}}>Edit deck</button></div>
          <details className="text-sm"><summary className="cursor-pointer text-accent">Answer &amp; review history</summary><p className="mt-2 whitespace-pre-wrap break-words">{card.answer}</p><p className="text-xs text-secondary mt-2">{card.attempts} lifetime ratings{card.lastReviewedAt?` · Last reviewed ${dateFormat.format(card.lastReviewedAt)}`:""} · {card.schedule?flashcardProfiles[card.schedule.profile].label:"Classic schedule"}</p>{!!card.schedule?.history.length&&<ol className="mt-2 text-xs text-secondary space-y-1">{card.schedule.history.slice(-8).reverse().map((row,i)=><li key={i}>{dateFormat.format(row.at)} · {row.rating==="remembered"?"Good":row.rating} · Next {dateFormat.format(row.dueAt)}</li>)}</ol>}</details>
        </article>)}
        {matched.length>limit&&<button type="button" className={action} onClick={()=>setLimit(n=>n+30)}>Show 30 more</button>}
      </section>
      {page&&<section id="flashcards-page-editor" className={panel+" space-y-3"}><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-bold">{page.title}</h2><button type="button" className={action} onClick={()=>setActivePage(undefined)}>Close editor</button></div>
        <NotebookRecall key={page.id} cards={page.recall??[]} onChange={recall=>{if(!commit(latest=>updateNotebookNote(latest,page.id,{recall})))setMessage("The card change didn’t save. Try again.");}}/>
      </section>}
      {review&&<NotebookReviewQueue notes={reviewNotes} initialMode={review} onRate={rate} onClose={()=>{setReview(undefined);setNow(Date.now());}} onOpenNote={id=>{window.location.assign("/hub?view=notebook&noteId="+encodeURIComponent(id));}}/>}
    </>}
  </main>;
}
