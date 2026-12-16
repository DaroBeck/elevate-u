"use client";

import { BookOpen, ChevronLeft, ChevronRight, Download, Lock } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ResourceChapterSidebar, resourceChapterLayout } from "@/components/resources/ResourceChapterSidebar";
import { useStudyItem } from "@/components/study/useStudyItem";
import { canDownloadNotes, canViewSubtopic, type MembershipTier } from "@/lib/membership";
import { normaliseRichLinkTargets } from "@/lib/navigationTarget";
import { noteAssetPath } from "@/lib/revisionNoteAssets";
import type { revisionReaderData } from "@/lib/revisionNotes";
import { activeResourceChapter, type ResourceChapter, type ResourceChapterSection } from "@/lib/resourceChapters";
import type { StudySubject } from "@/lib/studyWorkspace";

const prose =
  "text-sm leading-relaxed text-secondary [overflow-wrap:anywhere] [&_a]:text-accent [&_a]:underline [&_h3]:mt-5 [&_h3]:text-lg [&_h3]:font-bold [&_h3]:text-foreground [&_li]:my-1 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-2 [&_strong]:text-foreground [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5";

export function RevisionNotesView({ reader, itemIds, sections, tier, onTrial, studySubject }: {
  reader: ReturnType<typeof revisionReaderData>;
  itemIds: string[];
  sections: ResourceChapterSection[];
  tier: MembershipTier;
  onTrial: boolean;
  studySubject: StudySubject;
}) {
  const items = useMemo(() => reader.map((item, i) => ({
    id:itemIds[i], title:item.title, available:canViewSubtopic(i, tier),
  })), [itemIds, reader, tier]);
  const [index, selectIndex] = useStudyItem(items, studySubject);
  const [selectedHeading, setSelectedHeading] = useState<ResourceChapter>();
  const active = selectedHeading ?? activeResourceChapter(sections, undefined, index) ?? sections[0]?.chapters[0];
  const selected = selectedHeading ? undefined : reader[index];
  const unlocked = Boolean(selected && canViewSubtopic(index, tier));
  const downloadable = Boolean(selected?.hasDownload && unlocked && canDownloadNotes(tier, onTrial));
  const title = selected?.title || active?.title || "Revision notes";
  const typed = Boolean(selected?.html.replace(/<[^>]*>/g, "").trim() || /<img/i.test(selected?.html ?? ""));

  return <div className={resourceChapterLayout}>
    <section className="order-2 min-w-0 rounded-2xl border border-white/10 bg-white/[0.025] md:order-none" aria-labelledby="note-title">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-4 sm:px-6">
        <div><p className="mb-1 text-xs text-secondary">Revision notes reader</p>
          <h2 id="note-title" className="text-lg font-bold text-foreground">{title}</h2>
        </div>
        {downloadable && <a href={noteAssetPath(studySubject.path, index, "download")} download
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent px-3 text-sm font-semibold text-primary">
          <Download className="size-4" aria-hidden="true"/>Download PDF</a>}
        {!downloadable && unlocked && selected?.hasDownload && <span className="inline-flex items-center gap-2 text-xs text-secondary">
          <Lock className="size-3.5" aria-hidden="true" />PDF download is for Gold members after payment
        </span>}
      </header>
      {selected && !unlocked ? (
        <div className="px-6 py-10 text-center">
          <Lock className="mx-auto mb-3 size-5 text-accent" aria-hidden="true"/>
          <h3 className="font-semibold text-foreground">Read all revision notes with Silver</h3>
          <p className="mt-2 text-sm text-secondary">The first published subtopic is free to read.</p>
          <Link href="/memberships" className="mt-4 inline-block text-sm font-semibold text-accent underline">View memberships</Link>
        </div>
      ) : unlocked && selected && (selected.pages > 0 || typed) ? (
        <>
          {selected.pages > 0 && <PageReader key={index + ":" + selected.pages} coursePath={studySubject.path} item={index} title={title} pages={selected.pages}/>}
          {typed && (selected.pages > 0 ? <details className="px-4 py-4 sm:px-6">
            <summary className="cursor-pointer text-sm font-semibold text-foreground">Read text version</summary>
            <div className={`mt-3 ${prose}`} dangerouslySetInnerHTML={{__html:normaliseRichLinkTargets(selected.html)}}/>
          </details> : <div className={`min-h-64 px-4 py-5 sm:px-6 ${prose}`} dangerouslySetInnerHTML={{__html:normaliseRichLinkTargets(selected.html)}}/>)}
        </>
      ) : <div className="px-6 py-12 text-center">
        <BookOpen className="mx-auto mb-3 size-6 text-accent" aria-hidden="true"/>
        <h3 className="font-semibold text-foreground">No online notes here yet</h3>
        <p className="mt-2 text-sm text-secondary">{active?.children?.length ? "Choose a subtopic to see what’s available." : "This topic is listed so you can browse the course outline."}</p>
      </div>}
    </section>
    <ResourceChapterSidebar sections={sections} selected={active?.id} isLocked={i=>!canViewSubtopic(i,tier)} onSelect={chapter => {
      if (chapter.notesIndex === undefined) setSelectedHeading(chapter);
      else {setSelectedHeading(undefined); selectIndex(chapter.notesIndex);}
    }}/>
  </div>;
}

function PageReader({ coursePath, item, title, pages }: {coursePath:string; item:number; title:string; pages:number}) {
  const [page,setPage] = useState(1);
  const [size,setSize] = useState<"fit"|"large">("fit");
  const [failed, setFailed] = useState<number>();
  const action = "inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-lg border border-white/10 px-2 text-sm text-foreground disabled:opacity-40 hover:bg-white/5";
  return <div className="print:hidden">
    <div className="flex flex-wrap items-center gap-2 border-b border-white/10 px-3 py-2.5">
      <button type="button" className={action} aria-label="Previous page" disabled={page<=1} onClick={()=>setPage(p=>p-1)}><ChevronLeft className="size-4" aria-hidden="true"/></button>
      <span className="min-w-20 text-center text-sm text-secondary" aria-live="polite">Page {page} of {pages}</span>
      <button type="button" className={action} aria-label="Next page" disabled={page>=pages} onClick={()=>setPage(p=>p+1)}><ChevronRight className="size-4" aria-hidden="true"/></button>
      <button type="button" className={action + " ml-auto"} aria-pressed={size==="large"} onClick={()=>setSize(s=>s==="large"?"fit":"large")}>{size==="large"?"Fit width":"Zoom in"}</button>
    </div>
    <div tabIndex={size==="large"?0:undefined} aria-label={size==="large"?"Zoomed note page":undefined} className="min-w-0 overflow-auto bg-black/20 p-2.5 sm:p-4">
      {failed===page ? <p role="status" className="p-3 text-sm text-secondary">This preview didn’t load. Try refreshing or use the text version if it’s available.</p> :
        // Images are private, membership-checked, and must not be routed through a public image cache.
        // eslint-disable-next-line @next/next/no-img-element
        <img key={page} src={noteAssetPath(coursePath,item,"p"+page)} alt={`${title}, page ${page} of ${pages}`}
          onError={()=>setFailed(page)} draggable={false}
          className={`mx-auto bg-white shadow-lg ${size==="large"?"w-[155%] max-w-none":"h-auto w-full"}`}/>}
    </div>
  </div>;
}
