import {
  createNotebook, createNotebookSection, defaultGeneralNotebookSectionId, defaultNotebookHomeId,
  notebookCoursePath, NOTEBOOK_LIMITS, type NotebookSection, type NotebookState,
} from "./notebook";

export { notebookCoursePath } from "./notebook";
export type NotebookShelfSubject = { name: string; path: string; board: string; level: string };
export type NotebookSubjectShelf = {
  key: string;
  kind: "general" | "subject";
  title: string;
  sectionTitle?: string;
  sectionId?: string;
  notebookId?: string;
  subject?: NotebookShelfSubject;
  noteCount: number;
  linkedElsewhereCount: number;
};
export type NotebookShelfResolution = {
  state: NotebookState; sectionId?: string; notebookId?: string;
  reason?: "invalid-course" | "notebook-limit" | "section-limit";
};

const levels: Record<string,string> = {
  gcse:"GCSE", igcse:"IGCSE", "o-level":"O Level", "as-level":"AS Level", "a-level":"A Level",
  ib:"IB", ap:"AP", "level-2":"Level 2", "level-3":"Level 3",
  "national-5":"National 5", higher:"Higher", "advanced-higher":"Advanced Higher",
};
const boards: Record<string,string> = {
  aqa:"AQA", ocr:"OCR", "ocr-a":"OCR A", "ocr-b":"OCR B", "ocr-mei":"OCR B (MEI)",
  pearson:"Pearson", edexcel:"Edexcel", "pearson-edexcel":"Edexcel", ccea:"CCEA", wjec:"WJEC",
  eduqas:"Eduqas", "oxford-aqa":"OxfordAQA", oxfordaqa:"OxfordAQA",
  cie:"Cambridge", cambridge:"Cambridge", "college-board":"College Board", collegeboard:"College Board",
  hl:"HL", sl:"SL", core:"Core", sqa:"SQA",
};
const tidy = (text: unknown, limit: number) => typeof text === "string" ? text.trim().replace(/\s+/gu, " ").slice(0, limit).trim() : "";
const normalizeTitle = (value: string) => value.normalize("NFKC").replace(/\s+/gu, " ").trim().toLowerCase();
const titleCase = (value: string) => value.replace(/-/g, " ").replace(/\b\w/g, letter => letter.toUpperCase());

/** Extract only ElevateU's exact course prefix from its local subject or resource URL. */
export function notebookCourseFromResource(value: unknown): string | undefined {
  if (typeof value !== "string" || value.length > 4100 || value.startsWith("//") || /[\\\u0000-\u0020\u007f]/u.test(value) ||
    /%(?:0[0-9a-f]|1[0-9a-f]|7f)/i.test(value)) return;
  const pathname = value.split(/[?#]/, 1)[0];
  const components = pathname.split("/");
  if (components.length !== 4 && (components.length !== 5 || !/^[a-z0-9-]+$/.test(components[4]))) return;
  return notebookCoursePath(components.slice(0,4).join("/"));
}
export function notebookShelfSubject(input: NotebookShelfSubject | string): NotebookShelfSubject | undefined {
  const path = notebookCoursePath(typeof input === "string" ? input : input?.path);
  if (!path) return;
  const [, level, slug, board] = path.split("/");
  return {
    path,
    name: (typeof input === "object" ? tidy(input.name ?? "", 110) : "") || titleCase(slug),
    level: (typeof input === "object" ? tidy(input.level ?? "", 40) : "") || levels[level],
    board: (typeof input === "object" ? tidy(input.board ?? "", 70) : "") || (boards[board] ?? titleCase(board)),
  };
}
export function notebookSubjectShelfTitle(subject: NotebookShelfSubject): string {
  return tidy([subject.name,subject.board,subject.level].filter(Boolean).join(" · "),NOTEBOOK_LIMITS.title);
}

function markedGeneral(state: NotebookState) {
  return state.sections.find(section => section.purpose === "general")
    ?? state.sections.find(section => section.id === defaultGeneralNotebookSectionId && !section.coursePath);
}
function homeNotebook(state: NotebookState) {
  const homeId = markedGeneral(state)?.notebookId;
  return state.notebooks.find(book => book.id === defaultNotebookHomeId)
    ?? state.notebooks.find(book => book.id === homeId)
    ?? state.notebooks[0];
}
function generalSection(state: NotebookState) {
  const known = markedGeneral(state);
  if (known) return known;
  const home = homeNotebook(state);
  return state.sections.find(section => section.notebookId === home?.id && !section.coursePath && !section.restoredCoursePath && normalizeTitle(section.title) === "general");
}
function noteIndex(state: NotebookState) {
  const grouped = new Map<string, NotebookState["notes"]>();
  for (const note of state.notes) {
    const notes = grouped.get(note.sectionId) ?? [];
    notes.push(note); grouped.set(note.sectionId, notes);
  }
  return grouped;
}

type NoteIndex = ReturnType<typeof noteIndex>;
function courseSection(state: NotebookState, subject: NotebookShelfSubject, index: NoteIndex): NotebookSection | undefined {
  const exact = state.sections.find(section => section.coursePath === subject.path);
  if (exact) return exact;
  const generalId = generalSection(state)?.id;
  const fallback = notebookShelfSubject(subject.path)!;
  const fullLabels = new Set([normalizeTitle(notebookSubjectShelfTitle(subject)), normalizeTitle(notebookSubjectShelfTitle(fallback))]);
  const candidates: Array<{section:NotebookSection;matches:number;fullLabel:boolean}> = [];
  for (const section of state.sections) {
    if (section.coursePath || section.restoredCoursePath || section.purpose || section.id === generalId || normalizeTitle(section.title) === "general") continue;
    const notes = index.get(section.id) ?? [];
    const refs = notes.map(note => note.resource ? notebookCourseFromResource(note.resource.href) : undefined);
    // An unrelated resource (or a different board/level) makes this a mixed filing section.
    if (notes.some((note,i) => Boolean(note.resource) && refs[i] !== subject.path)) continue;
    const matches = refs.filter(ref => ref === subject.path).length;
    const fullLabel = fullLabels.has(normalizeTitle(section.title));
    // Older automatically named shelves used the complete board-and-level label.
    // A renamed shelf is safe to adopt only when every existing page is already linked to this exact course.
    const exactEvidence = matches > 0 && notes.length === matches;
    if (matches > 0 && (fullLabel || exactEvidence)) candidates.push({ section, matches, fullLabel });
  }
  return candidates.sort((a,b) => b.matches - a.matches || Number(b.fullLabel) - Number(a.fullLabel) ||
    a.section.createdAt - b.section.createdAt || a.section.id.localeCompare(b.section.id))[0]?.section;
}

export function notebookNoteCourses(note:NotebookState["notes"][number]):string[] {
  const unique=new Set<string>();
  for(const reference of [...(note.resource?[note.resource]:[]),...note.sources??[]]){
    const course=notebookCourseFromResource(reference.href);
    if(course)unique.add(course);
  }
  return [...unique];
}
/** Course membership uses the exact shelf association and any explicit resource links. */
export function notebookPageCourses(note:NotebookState["notes"][number], section?:NotebookSection):string[] {
  const path = section?.coursePath ?? section?.restoredCoursePath;
  return [...new Set([...(path?[path]:[]),...notebookNoteCourses(note)])];
}

export function notebookLinkedPagesElsewhere(state:NotebookState, coursePath:string, sectionId?:string){
  const exact=notebookCoursePath(coursePath);
  if(!exact)return [];
  return state.notes.filter(note=>note.archivedAt===null&&note.sectionId!==sectionId&&notebookPageCourses(note,state.sections.find(section=>section.id===note.sectionId)).includes(exact))
    .sort((a,b)=>b.updatedAt-a.updatedAt||a.title.localeCompare(b.title));
}

export function notebookSubjectShelves(state: NotebookState, subjects: readonly NotebookShelfSubject[]): NotebookSubjectShelf[] {
  const home = homeNotebook(state);
  const index = noteIndex(state);
  const general = generalSection(state);
  const activeCount = (id: string | undefined) => id ? (index.get(id)?.filter(note=>note.archivedAt===null).length ?? 0) : 0;
  const refsByCourse = new Map<string, Map<string, number>>();
  for (const note of state.notes) {
    if(note.archivedAt!==null)continue;
    for(const path of notebookPageCourses(note,state.sections.find(section=>section.id===note.sectionId))){
      const perSection=refsByCourse.get(path)??new Map<string,number>();
      perSection.set(note.sectionId,(perSection.get(note.sectionId)??0)+1);
      refsByCourse.set(path,perSection);
    }
  }
  const seen = new Set<string>();
  const result: NotebookSubjectShelf[] = [{
    key:"general",kind:"general",title:"General",sectionTitle:general?.title,
    sectionId:general?.id,notebookId:general?.notebookId??home?.id,noteCount:activeCount(general?.id),linkedElsewhereCount:0,
  }];
  for (const row of subjects) {
    const subject = notebookShelfSubject(row);
    if (!subject || seen.has(subject.path)) continue;
    seen.add(subject.path);
    const shelf = courseSection(state, subject, index);
    const elsewhere = [...refsByCourse.get(subject.path) ?? []].reduce((sum,[id,count]) => id === shelf?.id ? sum : sum + count, 0);
    result.push({
      key:subject.path,kind:"subject",title:notebookSubjectShelfTitle(subject),sectionTitle:shelf?.title,subject,
      sectionId:shelf?.id,notebookId:shelf?.notebookId??home?.id,noteCount:activeCount(shelf?.id),linkedElsewhereCount:elsewhere,
    });
  }
  return result;
}

function bindSection(state: NotebookState, section: NotebookSection, subject?: NotebookShelfSubject): NotebookShelfResolution {
  const binding = subject ? { coursePath:subject.path } : { purpose:"general" as const };
  const alreadyBound = subject ? section.coursePath === subject.path : section.purpose === "general";
  return {
    state:alreadyBound ? state : { ...state, sections:state.sections.map(item=>item.id===section.id?{ ...item,...binding }:item) },
    sectionId:section.id,notebookId:section.notebookId,
  };
}

/** Lazy: call only on explicit shelf selection or saving the first note with a verified subject source. */
export function ensureNotebookSubjectShelf(
  state: NotebookState, input?: NotebookShelfSubject | string, now = Date.now(),
): NotebookShelfResolution {
  const subject = input === undefined ? undefined : notebookShelfSubject(input);
  if (input !== undefined && !subject) return { state, reason:"invalid-course" };
  const existing = subject ? courseSection(state, subject, noteIndex(state)) : generalSection(state);
  if (existing) return bindSection(state, existing, subject);
  const home = homeNotebook(state);
  const book = home ? { state, id:home.id } : createNotebook(state, "Study notebook", now);
  if (!book.id) return { state,reason:"notebook-limit" };
  let working = book.state;
  if (!home && subject) {
    const general = createNotebookSection(working, book.id, "General", now);
    if (general.id) working = bindSection(general.state, general.state.sections.find(section=>section.id===general.id)!).state;
  }
  const created = createNotebookSection(working, book.id, subject ? notebookSubjectShelfTitle(subject) : "General", now);
  if (!created.id) return { state,reason:"section-limit" };
  return bindSection(created.state, created.state.sections.find(section=>section.id===created.id)!, subject);
}
