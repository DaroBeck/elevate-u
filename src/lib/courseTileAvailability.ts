import { type SubjectPastPapers } from "./pastPapers";
import { archiveSittingKey, isExamSitting } from "./paperPractice";
import type { Course } from "./course";
import type { Mastery } from "./mastery";
import type { RevisionNotes } from "./revisionNotes";
import { hasContentBlock, hasRichContent } from "./resourceAvailability";
import { resourceLink } from "./staffCoverage";

const count = (n:number, singular:string, plural = singular+"s") =>
  `${n.toLocaleString("en-GB")} ${n===1?singular:plural}`;

export function describePaperTile(archive:SubjectPastPapers | null) {
  const rows = archive?.papers ?? [];
  // Same file at several catalogue positions is one linked question document.
  const distinct = (items:typeof rows) => new Set(items.map(p=>p.questionPaper?.trim().split("#")[0])).size;
  const linked = rows.filter(p => resourceLink(p.questionPaper) && !p.modified);
  const exams = linked.filter(p => !p.assessmentType && isExamSitting(archiveSittingKey(p)));
  const current = exams.filter(p=>!p.legacy), legacy = exams.filter(p=>p.legacy);
  const years = new Set(current.map(p=>p.year).filter(y=>Number.isInteger(y)&&y>=1900&&y<=2100)).size;
  const publishedCurrent=distinct(current), publishedLegacy=distinct(legacy);
  const asIncluded=linked.some(p=>p.qualificationLevel==="as-level") && linked.some(p=>p.qualificationLevel==="a-level");
  if (publishedCurrent || publishedLegacy) {
    return [publishedCurrent ? count(publishedCurrent,"current paper")+" · "+count(years,"exam year") : "", publishedLegacy ? count(publishedLegacy,"legacy paper") : ""].filter(Boolean).join(" · ")+" linked"+(asIncluded?" · includes AS":"");
  }
  if (linked.length) return count(distinct(linked),"question document")+" linked (samples or assessment sections)";
  const modified=rows.filter(p=>p.modified && resourceLink(p.questionPaper));
  if (modified.length) return count(distinct(modified),"modified question document")+" linked";
  if (rows.some(p=>[p.markScheme,p.examinerReport,...(p.extras??[]).map(e=>e.url)].some(resourceLink))) return "Companion documents only";
  if (archive?.collections?.some(c=>resourceLink(c.url)) || resourceLink(archive?.source?.url)) return "Official resource links";
  return "Coming soon";
}

/** Published totals are course-wide (not a promise that every tier or option has content). */
export function describeResourceTiles({pastPapers, mastery, revisionNotes, course, indexedParts, includesAs, practicePacks}:{
  pastPapers:SubjectPastPapers|null; mastery:Mastery; revisionNotes:RevisionNotes; course:Course;
  indexedParts:number; includesAs:boolean; practicePacks:number;
}):Record<string,string>{
  const notes=revisionNotes.topics.flatMap(t=>t.subtopics).filter(s=>Boolean(s.bundle?.pages)||resourceLink(s.pdfUrl)||hasRichContent(s.html)).length;
  const masteryPages=mastery.topics.flatMap(t=>t.subtopics).flatMap(s=>s.pages)
    .filter(p=>p.items.some(i=>i.kind==="question"?Boolean(i.question.prompt.trim()):i.block.type!=="heading"&&hasContentBlock(i.block))).length;
  const lessons=course.topics.flatMap(t=>t.subtopics).flatMap(s=>s.lessons);
  const taught=lessons.filter(l=>resourceLink(l.videoUrl)||l.resources.some(r=>resourceLink(r.url))).length;
  const bank=indexedParts?count(indexedParts,"indexed question part")+(includesAs?" · includes AS":""):"No indexed questions yet";
  return {
    "learning-checklist":"Personal study tool",
    "topic-frequency":indexedParts ? bank : "Coming soon",
    "blurt-mode":"Personal study tool"+(notes?" · reference notes available":" · reference notes coming soon"),
    "past-papers":describePaperTile(pastPapers),
    "question-bank":bank,
    "subject-mastery":masteryPages?count(masteryPages,"learning page"):"Coming soon",
    "revision-notes":notes?count(notes,"subtopic with notes","subtopics with notes"):"Coming soon",
    "topic-practice":practicePacks?count(practicePacks,"practice pack"):"Topic list · packs coming soon",
    "flashcards":"Make your own · published decks coming soon",
    "mindmaps":"Coming soon",
    "mock-papers":"Coming soon",
    "full-course":taught?count(taught,"lesson with materials","lessons with materials"):lessons.length?count(lessons.length,"lesson outline")+" · materials coming soon":"Course outline · lessons coming soon",
  };
}
