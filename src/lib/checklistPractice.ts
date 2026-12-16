import type { BankGroup, BankOutline, BankTopic } from "./questionBank";

export function checklistTopicCodes(topic: BankTopic): string[] {
  return [...(topic.displayNumber ? [topic.displayNumber] : []), ...(topic.children??[]).flatMap(checklistTopicCodes)];
}

function findTopic(topics: readonly BankTopic[], matches: (topic: BankTopic)=>boolean): BankTopic|undefined {
  for(const topic of topics) {
    if(matches(topic)) return topic;
    const hit=findTopic(topic.children??[],matches);
    if(hit)return hit;
  }
}

export function findBankPracticeTopic(outlines: readonly BankOutline[], params: URLSearchParams):
  {outline:BankOutline; group:BankGroup; topic:BankTopic}|undefined {
  const id=params.get("topicId"), code=params.get("topic");
  if(!id && !code) return;
  if(id && (!params.get("spec") || !params.get("group"))) return;
  for(const outline of outlines) {
    if(id && outline.id!==params.get("spec"))continue;
    for(const group of outline.groups) {
      if(id && group.id!==params.get("group"))continue;
      const topic=findTopic(group.topics,t=>id ? t.id===id : t.displayNumber===code);
      if(topic) return {outline,group,topic};
    }
  }
}

export function checklistPracticeHref(coursePath: string, spec: string, group: string, id: string, codes: readonly string[], indexedCodes: ReadonlySet<string>) {
  if(!codes.some(code=>indexedCodes.has(code)))return;
  return coursePath+"/question-bank?"+new URLSearchParams({topicId:id,spec,group,tier:"all"});
}
