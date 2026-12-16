import type { BankOutline, BankTopic } from "./questionBank";
import type { BankQuestionRef } from "./questionBankIndex";

export type TopicFrequencyRef = Pick<BankQuestionRef, "id" | "sitting" | "year" | "tier" | "codes">;
export type TopicFrequencyScope = {
  id: string;
  label: string;
  tiers: { id: string; label: string; sittings: string[]; topics: { id: string; title: string; hits: number[] }[] }[];
};

function topicCodes(topic: BankTopic): string[] {
  return [...(topic.displayNumber ? [topic.displayNumber] : []), ...(topic.children ?? []).flatMap(topicCodes)];
}
function isSitting(row: TopicFrequencyRef) {
  return /\b(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|summer|winter|autumn|spring)\b/i.test(row.sitting) &&
    !/\b(?:specimen|sample|practice|mock)\b/i.test(row.sitting);
}

export function buildTopicFrequency(outlines: readonly BankOutline[], questions: readonly TopicFrequencyRef[]): TopicFrequencyScope[] {
  const month = /jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|summer|winter|autumn|spring/i;
  const position: Record<string, number> = {jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12,sum:6,win:12,aut:11,spr:4};
  const index = (s: string) => position[s.match(month)?.[0].slice(0,3).toLowerCase() ?? ""] ?? 0;
  const genuine = questions.filter(isSitting);
  return outlines.map(outline => {
    const topics = outline.groups.flatMap(group => group.topics.map(topic => ({
      id: JSON.stringify([group.id, topic.id]), title: topic.title, codes: new Set(topicCodes(topic)),
    }))).filter(topic => topic.codes.size);
    const known = new Set(topics.flatMap(topic => [...topic.codes]));
    const rows = genuine.filter(q => q.codes.some(code => known.has(code)));
    const tiers = [...new Set(rows.map(row => row.tier?.toLowerCase()).filter((tier): tier is string => Boolean(tier)))].sort();
    return {id: outline.id, label: outline.label, tiers: ["all", ...tiers].map(id => {
      const sittings = new Map<string, {year:number; counts:Map<string,Set<string>>}>();
      for (const row of rows) {
        if (id !== "all" && row.tier?.toLowerCase() !== id) continue;
        const label = row.sitting.trim().replace(/\s+/g, " ");
        const key = label.toLowerCase();
        const value = sittings.get(key) ?? {year: row.year, counts: new Map<string,Set<string>>()};
        for (const code of new Set(row.codes)) {
          const refs = value.counts.get(code) ?? new Set<string>();
          refs.add(row.id); value.counts.set(code, refs);
        }
        sittings.set(key, value);
      }
      const entries = [...sittings].sort(([a,x],[b,y])=>y.year-x.year || index(b)-index(a) || a.localeCompare(b));
      return {id, label: id==="all" ? "All indexed tiers" : id[0].toUpperCase()+id.slice(1), sittings: entries.map(([s])=>s[0].toUpperCase()+s.slice(1)),
        topics:topics.map(t=>({id:t.id,title:t.title,hits:entries.map(([,value])=>{
          const matches=new Set<string>();
          for (const code of t.codes) for (const ref of value.counts.get(code) ?? []) matches.add(ref);
          return matches.size;
        })})),
      };
    })};
  }).filter(scope=>scope.tiers[0].sittings.length > 0);
}
