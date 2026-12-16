import type { BankOutline, BankTopic } from "./questionBank";
import { learningChecklistSkills } from "./learningChecklistEnrichment";

export type ChecklistExtras=Readonly<Record<string,{title:string;id:string}[]>>;
export function checklistExtras(route:string,outlines:readonly BankOutline[]):ChecklistExtras {
  const output:Record<string,{title:string;id:string}[]>={};
  const visit=(topic:BankTopic,parent:readonly string[])=>{
    const key=[...parent,topic.id];
    const skills=learningChecklistSkills(route,key);
    if(skills.length) output[JSON.stringify(key)]=skills.map(s=>({id:s.key,title:s.title}));
    topic.children?.forEach(child=>visit(child,key));
  };
  outlines.forEach(outline=>outline.groups.forEach(group=>group.topics.forEach(topic=>visit(topic,[outline.id,group.id]))));
  return output;
}
