import { learningChecklistSkills } from "./learningChecklistEnrichment";
import { getCourseOverview } from "./courseOverview";
import { buildBankOutline, type BankTopic } from "./questionBank";
import { getBankSpecificationDetails } from "./questionBankSpecDetails";

export type ChecklistRow = { key: string; title: string; number?: string; depth: number };
export async function learningChecklists(level: string, subject: string, board: string) {
  const route = [level, subject, board].join("/");
  const variants = getCourseOverview(level, subject, board);
  const details = await getBankSpecificationDetails(level, subject, board);
  return buildBankOutline(variants, level, subject, board, details).map(outline => {
    const walk = (topics: BankTopic[], parent: string[], depth: number): ChecklistRow[] =>
      topics.flatMap((t, index) => {
        const keys = [...parent, t.id || String(index)];
        return [{ key: JSON.stringify(keys), title: t.title, number: t.displayNumber, depth },
          ...walk(t.children ?? [], keys, depth + 1),
          ...learningChecklistSkills(route, keys).map(skill => ({ ...skill, depth: depth + 1 }))];
      });
    return { id: outline.id, label: outline.label, code: variants?.find(v=>v.id===outline.id)?.code,
      source: outline.source?.startsWith("https://") ? outline.source : undefined,
      groups: outline.groups.map(group => ({
        id: group.id, title: group.title, rows: walk(group.topics,[outline.id,group.id],0),
      })),
    };
  });
}
export type LearningChecklist = Awaited<ReturnType<typeof learningChecklists>>[number];
