import type { BankOutline, BankTopic } from "./questionBank";
import { archiveSittingKey, compareArchiveSittings } from "./paperPractice";
import { pastPaperKey, type PastPaper } from "./pastPapers";
import { parsePlanResource, type PlanResourceOption } from "./planResourceLinks";

type SearchRow = {option:PlanResourceOption; title:string; terms:string};
const normal=(text:string)=>text.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
const compact=(text:string)=>normal(text).replace(/ /g,"");
const details=(parts:string[])=>[...new Set(parts.filter(Boolean))].join(" · ").slice(0,250);
const tidy=(text:string)=>text.trim().slice(0,230);
function narrow(rows:SearchRow[],query:string,limit:number){
  const clean=normal(query), tokens=clean.split(/ +/).filter(Boolean);
  if(!tokens.length)return rows.slice(0,limit).map(x=>x.option);
  const score=(row:SearchRow)=>{
    const title=normal(row.title), terms=normal(row.terms), joined=compact(terms);
    const matches=tokens.every(token=>terms.includes(token)||(token.length>=3&&joined.includes(token)));
    return !matches ? -1 : title===clean ? 4 : title.startsWith(clean) ? 3 : title.includes(clean) ? 2 : 1;
  };
  return rows.map(row=>({row,rank:score(row)})).filter(x=>x.rank>=0).sort((a,b)=>b.rank-a.rank).slice(0,limit).map(x=>x.row.option);
}

/** Use the same hierarchical identifier as Learning Checklist, including variant and parent paths. */
export function searchablePlanTopics(path:string,outlines:readonly BankOutline[],query:string,limit=40):PlanResourceOption[]{
  const found:SearchRow[]=[], seen=new Set<string>();
  for(const outline of outlines)for(const group of outline.groups){
    function visit(topic:BankTopic,ancestry:string[],parents:string[]){
      const ids=[...ancestry,topic.id];
      const href=path+"/learning-checklist?"+new URLSearchParams({topic:JSON.stringify(ids)});
      const label=tidy([topic.displayNumber,topic.title].filter(Boolean).join(" "));
      const detail=details([...(outlines.length>1?[outline.label]:[]),group.title,...parents].filter(text=>text!==topic.title));
      const option=parsePlanResource({kind:"topic",label,href},path);
      if(option&&!seen.has(href)){
        found.push({option:{...option,detail},title:topic.title,terms:[label,detail].join(" ")});
        seen.add(href);
      }
      for(const child of topic.children??[])visit(child,ids,[...parents,topic.title]);
    }
    for(const topic of group.topics)visit(topic,[outline.id,group.id],[]);
  }
  return narrow(found,query,limit);
}

/** Link to the same individual paper that the existing Share button opens. */
export function searchablePlanPapers(path:string,papers:readonly PastPaper[],query:string,limit=40):PlanResourceOption[]{
  const exactLevel=path.split("/")[1];
  const matches=papers.filter(paper=>(paper.qualificationLevel??exactLevel)===exactLevel);
  // Uniqueness is checked against the full destination archive because a focused
  // link is ignored by the archive page when two entries have the same key.
  const counts=new Map<string,number>();
  for(const paper of papers) { const key=pastPaperKey(paper); counts.set(key,(counts.get(key)??0)+1); }
  const publicPapers=matches.filter(paper=>paper.questionPaper&&paper.assessmentType!=="coursework"&&counts.get(pastPaperKey(paper))===1);
  const sorted=publicPapers.sort((a,b)=>compareArchiveSittings(archiveSittingKey(a),archiveSittingKey(b),"newest")||a.group.localeCompare(b.group,"en",{numeric:true}));
  return narrow(sorted.flatMap(paper=>{
    const href=path+"/past-papers?"+new URLSearchParams({focusPaper:pastPaperKey(paper)});
    const label=tidy(details([paper.session,paper.title]));
    const detail=details([paper.code??"",paper.variant??"",paper.legacy?"Legacy specification":"",paper.modificationLabel??(paper.modified?"Modified version":""),paper.assessmentType==="free-response"?"Released free-response questions":"",paper.kind==="specimen"?"Specimen":paper.kind==="sample"?"Sample":paper.kind==="practice"?"Practice paper":""]);
    const option=parsePlanResource({kind:"paper",label,href},path);
    if(!option)return [];
    return [{option:{...option,detail,...(paper.durationMinutes&&{duration:paper.durationMinutes})},title:paper.title,
      terms:[label,detail,paper.group,String(paper.year)].join(" ")}];
  }),query,limit);
}
