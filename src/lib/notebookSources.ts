import { notebookPaperPage } from "./notebookReaderPosition";
import { notebookSource } from "./notebookContext";
import { notebookRevisionItemId, notebookRevisionPage } from "./notebookRevisionReference";
import { planCoursePattern } from "./planResourceLinks";
import { cleanSubjectDefaults, studyFormats, studyTiers } from "./studySubjectDefaults";

const kinds = {
  "": "course",
  "course-overview": "overview",
  "past-papers": "paper",
  "question-bank": "question",
  "learning-checklist": "checklist",
  "blurt-mode": "blurt",
  "revision-notes": "notes",
  "topic-practice": "practice",
  flashcards: "flashcards",
  mindmaps: "mindmap",
  "mock-papers": "mock",
  "subject-mastery": "mastery",
  "full-course": "full-course",
  "grade-boundaries": "grade-boundaries",
  "topic-frequency": "heatmap",
  "solved-papers-model-answers": "worked-answer",
  "my-exam-route": "exam-route",
} as const;
type CategoryPath = keyof typeof kinds;
export type NotebookSourceKind = (typeof kinds)[CategoryPath];
export const notebookSourceKindLabels: Record<NotebookSourceKind,string> = {
  course:"Course page", overview:"Course Overview", paper:"Past Papers", question:"Question Bank", checklist:"Learning Checklist",
  blurt:"Blurt Mode", notes:"Revision Notes", practice:"Topic Practice", flashcards:"Flashcards", mindmap:"Mind Maps",
  mock:"Mock Papers", mastery:"Subject Mastery", "full-course":"Full Course", "grade-boundaries":"Grade Boundaries",
  heatmap:"Topic Frequency", "worked-answer":"Worked Answers", "exam-route":"My Exam Route",
};
export type NotebookSourceReference = { href: string; title: string; kind: NotebookSourceKind };
export const NOTEBOOK_SOURCE_LIMIT = 24;
const maxHref = 6_000;
const noControls = /^[^\u0000-\u001f\u007f-\u009f]*$/u;
const hasAssetLocator = /(?:https?:\/\/|(?:^|[\s/])(?:api|assets|files)\/|\.(?:pdf|png|jpe?g|gif|webp|svg|zip)(?:$|[?#|]))/i;

function tidyLabel(input: unknown) {
  return typeof input === "string" && noControls.test(input) ? input.trim().replace(/\s+/gu, " ").slice(0, 160) : "";
}
function readParam(params: URLSearchParams, name: string) {
  const parts=params.getAll(name);
  return parts.length && parts.every(value=>value===parts[0]) ? parts[0] : undefined;
}
function publicValue(input: string | undefined, limit: number) {
  if (!input || !input.trim() || input.length > limit || !noControls.test(input) || input.includes("\\") ||
    input.includes("\ufffd") || /%(?:0[\da-f]|1[\da-f]|7f|2f|5c)/i.test(input) || hasAssetLocator.test(input)) return undefined;
  return input;
}
function publicId(input: string | undefined) {
  const value=publicValue(input,250);
  if (!value || !/^[a-z\d_.()/\-]{1,250}$/i.test(value) || value.split("/").some(item=>!item||item==="."||item==="..")) return undefined;
  return value;
}
function topicSelector(input: string | undefined) {
  const value = publicValue(input,1300);
  if (!value || !value.startsWith("[")) return publicId(value);
  try {
    const path:unknown=JSON.parse(value);
    if (!Array.isArray(path) || path.length<3 || path.length>16 ||
      path.some(part=>typeof part!=="string" || !publicValue(part,160))) return undefined;
    return JSON.stringify(path);
  } catch { return undefined; }
}
function choice<T extends string>(input: string | undefined, values: readonly T[]) {
  return values.find(value=>value.toLowerCase()===input?.toLowerCase());
}
const publicFormats = [...studyFormats,"9-1","a-star-g","other"] as const;

/**
 * Keep public course route metadata only. Logical reader pairs and page numbers
 * locate the ordinary gated reader; they are not URLs or IDs for the underlying
 * files. Never carry document/download routes, private request metadata,
 * learner state, or copied resource text into the array.
 */
export function notebookSourceReference(input: unknown, label?: unknown): NotebookSourceReference | undefined {
  if (typeof input !== "string" || !input.startsWith("/") || input.startsWith("//") || input.length>maxHref ||
    /[\\\u0000-\u0020\u007f]/u.test(input) || /%(?:0[\da-f]|1[\da-f]|7f)/i.test(input)) return undefined;
  const rawPath=input.split(/[?#]/,1)[0];
  const comps=rawPath.split("/");
  if (comps.length!==4&&comps.length!==5) return undefined;
  const course=comps.slice(0,4).join("/");
  if(course.length>210||planCoursePattern.exec(course)?.[0]!==course) return undefined;
  const rawSlug=comps[4]??"";
  const slug=(rawSlug==="topical-questions"?"question-bank":rawSlug) as CategoryPath;
  if (!Object.hasOwn(kinds,slug)||(comps.length===5&&!slug)) return undefined;
  const kind=kinds[slug], path=course+(slug?"/"+slug:"");
  let source:URL;
  try { source=new URL(input,"https://notebook.invalid"); } catch { return undefined; }
  if (source.origin!=="https://notebook.invalid"||source.pathname!==rawPath) return undefined;
  const q=source.searchParams;
  const next=new URLSearchParams();
  const get=(key:string)=>readParam(q,key);
  function append(key:string, value:string|undefined){if(value!==undefined)next.set(key,value);}

  // Tier/format are public catalogue context, not rights to assets.
  const rawTier=get("tier");
  const historicalFamily=slug==="past-papers"&&/^9\s*[-–—]\s*1\b/i.test(rawTier??"")?"9-1"
    :slug==="past-papers"&&/^A\*\s*[-–—]\s*G\b/i.test(rawTier??"")?"a-star-g":undefined;
  append("tier",choice(historicalFamily?rawTier?.split(/\s+·\s+/).slice(1).join(" · "):rawTier,[...studyTiers,"all"]));
  append("format",choice(get("format"),slug==="past-papers"?publicFormats:studyFormats)??historicalFamily);
  const specCode=cleanSubjectDefaults({specCode:get("specCode")})?.specCode;
  append("specCode",specCode);
  if (slug==="past-papers") {
    append("spec",choice(get("spec"),["current","legacy"]));
    append("period",publicId(get("period")));
    append("qualification",choice(get("qualification"),["as-level","a-level"]));
    // Attempt/retry URLs become a paper reference, never a link that starts a timed attempt.
    const exactPaper=publicValue(get("focusPaper") ?? get("attempt") ?? get("retryPaper"),1300);
    append("focusPaper",exactPaper);
    const paperPage=exactPaper && notebookPaperPage(get("paperPage"));
    if(paperPage)append("paperPage",String(paperPage));
    append("paper",publicValue(get("paper"),180));
    append("session",publicValue(get("session") ?? get("year"),180));
    if(get("modified")==="1")append("modified","1");
  } else if (slug==="question-bank") {
    append("item",publicId(get("item")));
    append("topicId",publicId(get("topicId")));
    append("topic",publicId(get("topic")));
    append("spec",publicId(get("spec")));
    append("group",publicId(get("group")));
  } else if (slug==="learning-checklist") {
    append("topic",topicSelector(get("topic")));
  } else if (slug==="blurt-mode" || slug==="topic-practice" || slug==="topic-frequency") {
    append("topic",publicId(get("topic")));
  } else if (slug==="revision-notes") {
    const context=notebookSource(input,label);
    const readerParams=context?new URL(context.href,"https://notebook.invalid").searchParams:undefined;
    const item=notebookRevisionItemId(publicValue(get("item"),177));
    if(item&&readerParams?.get("item")===item){
      append("item",item);
      const page=notebookRevisionPage(get("notePage"));
      if(page)append("notePage",String(page));
    }
  } else if (slug==="course-overview" || slug==="grade-boundaries") {
    append("variant",publicId(get("variant")));
    if(slug==="grade-boundaries")append("session",publicValue(get("session")??get("year"),180));
  }
  const query=next.toString();
  const href=path + (query?"?"+query:"");
  if(href.length>maxHref)return undefined;
  return { href, title:tidyLabel(label)||notebookSourceKindLabels[kind], kind };
}

function refFromUnknown(item: unknown) {
  if (!item || typeof item!=="object" || Array.isArray(item)) return undefined;
  const value=item as Record<string,unknown>;
  // Rebuild classification and metadata; nothing else from an imported object survives.
  return notebookSourceReference(value.href,value.title);
}
export function sanitizeNotebookSources(input: unknown): NotebookSourceReference[] {
  if (!Array.isArray(input)) return [];
  const result: NotebookSourceReference[] = [];
  const seen=new Set<string>();
  for(const raw of input.slice(0,NOTEBOOK_SOURCE_LIMIT*3)){
    const source=refFromUnknown(raw);
    if(!source || seen.has(source.href))continue;
    seen.add(source.href);
    result.push(source);
    if(result.length>=NOTEBOOK_SOURCE_LIMIT)break;
  }
  return result;
}
export function withNotebookSource(sources: readonly NotebookSourceReference[] | undefined, href: string, title?: string): NotebookSourceReference[] {
  const prior=sanitizeNotebookSources(sources);
  const source=notebookSourceReference(href,title);
  return !source || prior.length>=NOTEBOOK_SOURCE_LIMIT || prior.some(item=>item.href===source.href) ? prior : [...prior,source];
}
export function withoutNotebookSource(sources: readonly NotebookSourceReference[] | undefined, href: string) {
  const canonical=notebookSourceReference(href)?.href;
  return sanitizeNotebookSources(sources).filter(item=>item.href!==canonical);
}

/** Derived view, not a migration: legacy single internal source joins the explicit references without being rewritten. */
export function notebookNoteSourceReferences(note: { resource?: { href: string; title: string }; sources?: readonly NotebookSourceReference[] }) {
  const saved=sanitizeNotebookSources(note.sources);
  const legacy=note.resource?notebookSourceReference(note.resource.href,note.resource.title):undefined;
  return legacy ? [legacy,...saved.filter(item=>item.href!==legacy.href)] : saved;
}
