import type { BankOutline, BankTopic } from "./questionBank";
import type { BankQuestionRef } from "./questionBankIndex";

export type TopicFrequencyRef = Pick<BankQuestionRef, "id" | "sitting" | "year" | "tier" | "codes">;
export type TopicFrequencyArchive = { session: string; year: number; variant?: string; kind?: string; legacy?: boolean; modified?: boolean };
export type TopicFrequencyScope = {
  id: string;
  label: string;
  tiers: { id: string; label: string; sittings: string[]; missingSittings: string[]; archiveSittings: number; topics: { id: string; title: string; groupId: string; topicId: string; hits: number[] }[] }[];
};

function topicCodes(topic: BankTopic): string[] {
  return [...(topic.displayNumber ? [topic.displayNumber] : []), ...(topic.children ?? []).flatMap(topicCodes)];
}
function isSitting(label: string) {
  return /\b(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|summer|winter|autumn|spring)\b/i.test(label) &&
    !/\b(?:specimen|sample|practice|mock)\b/i.test(label);
}

export function buildTopicFrequency(outlines: readonly BankOutline[], questions: readonly TopicFrequencyRef[], archive: readonly TopicFrequencyArchive[] = []): TopicFrequencyScope[] {
  const month = /jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|summer|winter|autumn|spring/i;
  const position: Record<string, number> = {jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12,sum:6,win:12,aut:11,spr:4};
  const index = (s: string) => position[s.match(month)?.[0].slice(0,3).toLowerCase() ?? ""] ?? 0;
  const genuine = questions.filter(q=>isSitting(q.sitting));
  const archiveRows=archive.filter(p=>(!p.kind||p.kind==="past")&&!p.legacy&&!p.modified&&isSitting(p.session));
  const keyFor=(s:string)=>s.trim().replace(/\s+/g," ").toLowerCase();
  const labelFor=(s:string)=>s[0].toUpperCase()+s.slice(1);
  const bySitting=([a,x]:[string,{year:number}],[b,y]:[string,{year:number}])=>y.year-x.year || index(b)-index(a) || a.localeCompare(b);
  return outlines.map(outline => {
    const topics = outline.groups.flatMap(group => group.topics.map(topic => ({
      id: JSON.stringify([group.id, topic.id]), groupId:group.id, topicId:topic.id, title: topic.title, codes: new Set(topicCodes(topic)),
    }))).filter(topic => topic.codes.size);
    const known = new Set(topics.flatMap(topic => [...topic.codes]));
    const rows = genuine.filter(q => q.codes.some(code => known.has(code)));
    const tiers = [...new Set(rows.map(row => row.tier?.toLowerCase()).filter((tier): tier is string => Boolean(tier)))].sort();
    return {id: outline.id, label: outline.label, tiers: ["all", ...tiers].map(id => {
      const sittings = new Map<string, {year:number; counts:Map<string,Set<string>>}>();
      for (const row of rows) {
        if (id !== "all" && row.tier?.toLowerCase() !== id) continue;
        const key=keyFor(row.sitting);
        const value = sittings.get(key) ?? {year: row.year, counts: new Map<string,Set<string>>()};
        for (const code of new Set(row.codes)) {
          const refs = value.counts.get(code) ?? new Set<string>();
          refs.add(row.id); value.counts.set(code, refs);
        }
        sittings.set(key, value);
      }
      const entries = [...sittings].sort(bySitting);
      const archived=new Map(archiveRows.filter(row=>id==="all"||row.variant?.trim().toLowerCase()===id)
        .map(row=>[keyFor(row.session),{year:row.year}] as const));
      return {id, label: id==="all" ? "All indexed tiers" : id[0].toUpperCase()+id.slice(1), sittings: entries.map(([s])=>labelFor(s)), archiveSittings:archived.size,
        missingSittings:[...archived].filter(([key])=>!sittings.has(key)).sort(bySitting).map(([s])=>labelFor(s)),
        topics:topics.map(t=>({id:t.id,title:t.title,groupId:t.groupId,topicId:t.topicId,hits:entries.map(([,value])=>{
          const matches=new Set<string>();
          for (const code of t.codes) for (const ref of value.counts.get(code) ?? []) matches.add(ref);
          return matches.size;
        })})),
      };
    })};
  }).filter(scope=>scope.tiers[0].sittings.length > 0 || scope.tiers[0].archiveSittings > 0);
}
