import type { Course } from "./course";
import { getBankPickerLabels, type BankOutline, type BankTopic } from "./questionBank";

export type CourseSyllabusTopic = { title: string; children: CourseSyllabusTopic[] };
export type CourseSyllabus = Record<string, CourseSyllabusTopic[]>;

/** Turn the exact board and specification's headings into a course outline, never into placeholder lessons. */
export function courseTemplateFromSyllabus(outlines: readonly BankOutline[]) {
  const syllabus: CourseSyllabus = {};
  const populated = outlines.filter(variant => variant.groups.some(group => group.topics.length > 0));
  const title = (value: string) => value.trim();
  const course: Course = {
    topics: populated.flatMap(variant => {
      const labels = getBankPickerLabels(variant.groups);
      const topicLabel = (topic: BankTopic) => title(labels.topics.get(topic.id)?.title ?? topic.title);
      function syllabusNode(topic: BankTopic): CourseSyllabusTopic {
        return { title:topicLabel(topic), children:topic.children?.map(syllabusNode) ?? [] };
      }
      const sections = variant.groups.filter(group => group.topics.length > 0).map(group => {
        const sectionId = `spec-${encodeURIComponent(variant.id)}/${encodeURIComponent(group.id)}`;
        const sectionTitle = title(labels.sections.get(group.id)?.title ?? group.title);
        const subtopics = group.topics.map(topic => {
          const id = `${sectionId}/${encodeURIComponent(topic.id)}`;
          if (topic.children?.length) syllabus[id] = topic.children.map(syllabusNode);
          return { id, title:topicLabel(topic), lessons:[] };
        });
        return { id:sectionId, title:sectionTitle, subtopics };
      });
      const variantLabel = title(variant.label);
      return populated.length > 1 && variantLabel
        ? sections.map(section=>({...section, title:`${variantLabel} · ${section.title}`}))
        : sections;
    }),
  };
  return { course, syllabus };
}
