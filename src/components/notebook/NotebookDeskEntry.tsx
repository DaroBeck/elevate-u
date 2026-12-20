"use client";

import { useMemo, type ReactNode } from "react";
import { useStudy } from "@/components/study/studyStorage";
import type { StudySubject } from "@/lib/studyWorkspace";
import { PenLine } from "lucide-react";
import { MyNotebook } from "./MyNotebook";
import { NotebookStudio } from "./studio/NotebookStudio";
import { setStudioPrefs, useStudioPrefs } from "./studio/studioPrefs";

export function NotebookDeskEntry({scope, accountSubjects, initialNoteId, source, attachmentLink, revisionReader, revisionCourse, captureMode}:{
  scope:string;
  accountSubjects:readonly StudySubject[];
  initialNoteId?:string;
  source?:{href:string;title:string};
  attachmentLink?:boolean;
  revisionReader?:ReactNode;
  revisionCourse?:string;
  captureMode?:string;
}){
  const local=useStudy().subjects;
  const subjects=useMemo(()=>[...new Map([...accountSubjects,...local].map(subject=>[subject.path,subject])).values()],[accountSubjects,local]);
  const prefs=useStudioPrefs();
  // Captures from papers, PDFs and revision notes use the full toolset; plain visits open the studio.
  const special=Boolean(source||attachmentLink||revisionReader||captureMode);
  if(!special&&!prefs.classic) return <NotebookStudio key={scope} scope={scope} initialNoteId={initialNoteId} onClassic={()=>setStudioPrefs({classic:true,full:false})}/>;
  return <div>
    <button type="button" onClick={()=>setStudioPrefs({classic:false})} className="mb-3 inline-flex min-h-10 items-center gap-2 rounded-full border border-[var(--surface-border-strong)] px-4 text-sm font-semibold hover:bg-[var(--surface-strong)]">
      <PenLine className="size-4 text-accent" aria-hidden="true"/>Open the notebook studio (type and handwrite)
    </button>
    <MyNotebook key={scope} scope={scope} subjects={subjects} initialNoteId={initialNoteId} source={source}
      attachmentLink={attachmentLink} revisionReader={revisionReader} revisionCourse={revisionCourse} captureMode={captureMode}/>
  </div>;
}
