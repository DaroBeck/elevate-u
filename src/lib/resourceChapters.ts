import { bankTopicTitleKey, getBankPickerLabels, type BankOutline, type BankTopic } from "./questionBank";
import type { NoteChapter } from "./revisionNoteNavigation";
import { flattenSubtopics, type RevisionNotes } from "./revisionNotes";

export type ResourceChapter = {
  id: string;
  title: string;
  number?: string;
  children?: ResourceChapter[];
  notesIndex?: number;
  documentPage?: number;
};
export type ResourceChapterSection = { id: string; label: string; chapters: ResourceChapter[] };

type PickerTopics = ReturnType<typeof getBankPickerLabels>["topics"];
function fromTopic(topic: BankTopic, id: string, labels: PickerTopics): ResourceChapter {
  const label = labels.get(topic.id);
  return {
    id, title: label?.title ?? topic.title, number: label?.number,
    ...(topic.children?.length ? { children: topic.children.map((child, i) => fromTopic(child, id + "." + i, labels)) } : {}),
  };
}

export function resourceChapters(outlines: BankOutline[], notes?: RevisionNotes, included?: ReadonlySet<number>): ResourceChapterSection[] {
  const sections = outlines.filter(outline => outline.groups.length).map((outline, i) => {
    const labels = getBankPickerLabels(outline.groups);
    return {
      id: `spec-${i}`, label: outline.label,
      chapters: outline.groups.flatMap((group, g): ResourceChapter | ResourceChapter[] => {
        const id = `spec-${i}.${g}`;
        if (group.topicIndex || (outline.groups.length === 1 && bankTopicTitleKey(group.title) === "specification topics")) {
          return group.topics.map((topic,n) => fromTopic(topic, id + "." + n, labels.topics));
        }
        if (group.topics.length === 1 && group.topics[0].id === group.id &&
            bankTopicTitleKey(group.title) === bankTopicTitleKey(group.topics[0].title)) {
          return fromTopic(group.topics[0], id, labels.topics);
        }
        return {id, title: labels.sections.get(group.id)?.title ?? group.title, number: labels.sections.get(group.id)?.number, children: group.topics.map((topic, n) => fromTopic(topic, id + "." + n, labels.topics))};
      }),
    };
  });
  if (!notes?.topics.length) return sections;

  const nodes = (list: ResourceChapter[]): ResourceChapter[] => list.flatMap(node => [node, ...nodes(node.children ?? [])]);
  const extras = new Map<string, ResourceChapter>();
  for (const { topic, sub, globalIndex } of flattenSubtopics(notes)) {
    if (sub.bundle?.courseReader || (included && !included.has(globalIndex))) continue;
    const title = bankTopicTitleKey(sub.title);
    const matches = sections.flatMap(section => nodes(section.chapters)).filter(chapter => bankTopicTitleKey(chapter.title) === title);
    const exact = matches.length === 1 ? matches[0] : undefined;
    if (exact && exact.notesIndex === undefined) {
      exact.notesIndex = globalIndex;
    } else {
      const existing = extras.get(topic.id) ?? { id: "notes-" + topic.id, title: topic.title, children: [] };
      existing.children!.push({ id: "notes-" + globalIndex, title: sub.title, notesIndex: globalIndex });
      extras.set(topic.id, existing);
    }
  }
  if (extras.size) sections.push({ id: "authored", label: sections.length ? "Additional notes" : "Topics", chapters: [...extras.values()] });
  return sections;
}

export function activeResourceChapter(sections: ResourceChapterSection[], id: string | undefined, notesIndex: number | undefined) {
  function find(nodes: ResourceChapter[]): ResourceChapter | undefined {
    for (const node of nodes) {
      if (id !== undefined ? node.id === id : notesIndex !== undefined && node.notesIndex === notesIndex) return node;
      const found = find(node.children ?? []);
      if (found) return found;
    }
  }
  for (const section of sections) {
    const chapter = find(section.chapters);
    if (chapter) return chapter;
  }
}


export function documentResourceChapters(chapters: NoteChapter[], notesIndex: number): ResourceChapterSection[] {
  const roots: ResourceChapter[] = [];
  const path: ResourceChapter[] = [];
  for (const [i,chapter] of chapters.entries()) {
    const depth = Math.min(chapter.depth,path.length);
    const node: ResourceChapter = {id:"pdf-"+i,title:chapter.title,notesIndex,documentPage:chapter.page};
    if (!depth) roots.push(node);
    else (path[depth-1].children ??= []).push(node);
    path.splice(depth, path.length-depth,node);
  }
  return [{id:"pdf-outline",label:"Chapters and topics",chapters:roots}];
}
