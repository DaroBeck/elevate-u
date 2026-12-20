import { bankLeafIds, getBankPickerLabels, type BankOutline, type BankTopic } from "./questionBank";
import { bankTopicCodeIndex, type BankQuestionRef } from "./questionBankIndex";

export type TopicFrequencyRef = Pick<BankQuestionRef,"id"|"sitting"|"year"|"tier"|"codes"|"qualLevel"> &
  Partial<Pick<BankQuestionRef,"paperId"|"paperCode"|"paperLabel">>;
export type TopicFrequencyArchive = {session:string; year:number; variant?:string; kind?:string; legacy?:boolean; modified?:boolean; group?:string; code?:string; qualificationLevel?:BankQuestionRef["qualLevel"]};
type Qualification = "all"|"a-level"|"as-level";
type FrequencyTopic = {id:string; title:string; number?:string; depth:number; groupId:string; groupTitle:string; topicId:string; hits:number[]; paperHits:number[]; total:number};
type FrequencyPaper = {id:string; sitting:string; label:string; qualLevel?:BankQuestionRef["qualLevel"]; known:boolean};
type FrequencyTier = {
  id:string; label:string; sittings:string[]; missingSittings:string[]; archiveSittings:number;
  papers:FrequencyPaper[]; topics:FrequencyTopic[];
};
export type TopicFrequencyScope = { id:string; label:string; examLevel:Qualification; tiers:FrequencyTier[] };

const months = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const seasonOrder:Record<string,number>={spring:4,summer:6,autumn:11,fall:11,winter:12};
const explicitNonExam = /\b(?:specimen|sample|practice|mock)\b/i;
function sittingLabel(value:string, year:number) {
  const label=value.trim().replace(/\s+/g," ");
  if (!label || explicitNonExam.test(label)) return undefined;
  const prefix=label.match(/^(\w+)/)?.[1].toLowerCase() ?? "";
  const month=months.find(m=>m.toLowerCase().startsWith(prefix) && prefix.length>=3);
  if(month) return month+" "+year;
  if(Object.hasOwn(seasonOrder,prefix)) return (prefix==="fall"?"Autumn":prefix[0].toUpperCase()+prefix.slice(1))+" "+year;
  if (/^((?:\d{4}\s+)?ap (?:exam )?administration)$/i.test(label)) return year+" AP administration";
  return undefined;
}
function sittingOrder(label:string) {
  const month=months.findIndex(m=>label.startsWith(m+" "));
  return month>=0 ? month+1 : seasonOrder[label.split(" ")[0].toLowerCase()] ?? 0;
}
const bySitting=(a:string,b:string)=>
  Number(b.match(/\d{4}/)?.[0])-Number(a.match(/\d{4}/)?.[0]) || sittingOrder(b)-sittingOrder(a) || a.localeCompare(b);
const norm=(value:string|undefined)=>(value??"").trim().toLowerCase();
// The archive can label an Edexcel paper 9CH0/2 while the index uses 9CH0/02.
const codeKey=(value:string|undefined)=>norm(value).replace(/\/0+(?=\d)/g,"/").replace(/[^a-z0-9]/g,"");
function tierLabel(id:string) { return id==="all"?"All tiers":id[0].toUpperCase()+id.slice(1); }
function outlineTier(outline:BankOutline) {
  return outline.label.match(/\b(Foundation|Higher|Core|Extended)(?: tier)?$/i)?.[1].toLowerCase();
}
function paperKey(sitting:string,code:string|undefined,label:string|undefined,qualification:string|undefined,tier:string|undefined) {
  return [sitting,codeKey(code)||norm(label),qualification??"",norm(tier)].join("|");
}
function archiveTier(variant:string|undefined) {
  return norm(variant).match(/^(foundation|higher|core|extended)(?: tier)?$/)?.[1];
}

function createScope(outline:BankOutline, outlines:readonly BankOutline[], refs:readonly TopicFrequencyRef[], archive:readonly TopicFrequencyArchive[], examLevel:Qualification):TopicFrequencyScope {
  const index=bankTopicCodeIndex(outline);
  const otherCodes=new Set(outlines.filter(other=>other.id!==outline.id).flatMap(other=>[...bankTopicCodeIndex(other).keys()]));
  const tierHint=outlines.length>1 ? outlineTier(outline) : undefined;
  const requestedId=norm(outline.id);
  const otherIds=outlines.filter(other=>other.id!==outline.id).map(other=>norm(other.id));
  function specificity(paperCode:string|undefined, paperTier?:string) {
    if (tierHint) return norm(paperTier)===tierHint ? "exact" : "other";
    if (!otherIds.length) return "exact";
    const base=norm(paperCode).split("/")[0];
    if (base && (requestedId===base || requestedId.endsWith("-"+base))) return "exact";
    if (base && otherIds.some(id=>id===base || id.endsWith("-"+base))) return "other";
    return "ambiguous";
  }
  const knownByOutline=refs.flatMap(ref=>{
    const sitting=sittingLabel(ref.sitting,ref.year);
    if(!sitting || (examLevel!=="all" && ref.qualLevel!==examLevel))return [];
    const match=specificity(ref.paperCode,ref.tier);
    if(match==="other")return [];
    const codes=ref.codes.filter(code=>index.has(code) && (match==="exact" || !otherCodes.has(code)));
    return codes.length ? [{...ref,sitting,codes}] : [];
  });
  const archiveRows=archive.flatMap(p=>{
    const sitting=sittingLabel(p.session,p.year);
    if(!sitting || (p.kind && p.kind!=="past") || p.legacy || p.modified || (examLevel!=="all" && p.qualificationLevel!==examLevel))return [];
    if(specificity(p.code,archiveTier(p.variant))!=="exact") return [];
    return [{...p,sitting}];
  });
  const labels=getBankPickerLabels(outline.groups);
  const topicRows=outline.groups.flatMap(group=>{
    function visit(topic:BankTopic,depth:number):Omit<FrequencyTopic,"hits"|"paperHits"|"total">[] {
      const id=JSON.stringify([group.id,topic.id]);
      const label=labels.topics.get(topic.id);
      return [{id,depth,groupId:group.id,groupTitle:group.title,topicId:topic.id,title:label?.title??topic.title,number:label?.number},...(topic.children??[]).flatMap(child=>visit(child,depth+1))];
    }
    return group.topics.flatMap(topic=>visit(topic,0));
  });
  const rowIdsByLeaf=new Map<string,Set<string>>();
  function mapRows(topic:BankTopic,groupId:string) {
    const rowId=JSON.stringify([groupId,topic.id]);
    for(const leaf of bankLeafIds(topic)) {
      const ids=rowIdsByLeaf.get(leaf)??new Set<string>();
      ids.add(rowId); rowIdsByLeaf.set(leaf,ids);
    }
    topic.children?.forEach(child=>mapRows(child,groupId));
  }
  outline.groups.forEach(group=>group.topics.forEach(topic=>mapRows(topic,group.id)));
  const rowsByCode=new Map([...index].map(([code,{leaves}])=>[code,new Set([...leaves].flatMap(leaf=>[...(rowIdsByLeaf.get(leaf)??[])]))]));
  const addressable=new Set([...rowsByCode.values()].flatMap(ids=>[...ids]));
  const ids=[...new Set([...knownByOutline.map(q=>norm(q.tier)),...archiveRows.map(p=>archiveTier(p.variant)??"")].filter(Boolean))].sort();
  return {id:outline.id,label:outline.label,examLevel,tiers:["all",...ids].map(id=>{
    const all=id==="all";
    const papers=new Map<string,FrequencyPaper>();
    const archived=new Set<string>();
    for (const p of archiveRows) {
      const tier=archiveTier(p.variant);
      if (!all && tier!==id) continue;
      archived.add(p.sitting);
      // No code can't be matched reliably to an indexed paper when several
      // variants exist. Retain the sitting in the coverage list instead.
      if (!p.code) continue;
      const key=paperKey(p.sitting,p.code,p.group,p.qualificationLevel,tier);
      papers.set(key,{id:key,sitting:p.sitting,label:p.code,qualLevel:p.qualificationLevel,known:false});
    }
    const matchesByPaper=new Map<string,Map<string,Set<string>>>();
    const matchesBySitting=new Map<string,Map<string,Set<string>>>();
    const allMatches=new Map<string,Set<string>>();
    function add(target:Map<string,Set<string>>, rowId:string, qid:string) {
      const set=target.get(rowId)??new Set<string>();
      set.add(qid); target.set(rowId,set);
    }
    for(const q of knownByOutline) {
      if(!all && norm(q.tier)!==id)continue;
      const key=paperKey(q.sitting,q.paperCode,q.paperId??q.paperLabel,q.qualLevel,q.tier);
      const p=papers.get(key);
      papers.set(key,{id:key,sitting:q.sitting,label:q.paperCode??q.paperLabel??"Paper not specified",qualLevel:q.qualLevel,known:true,...(p?.known && {label:p.label})});
      const paperMap=matchesByPaper.get(key)??new Map();
      const sittingMap=matchesBySitting.get(q.sitting)??new Map();
      for(const code of q.codes) for(const rowId of rowsByCode.get(code)??[]) {
        add(paperMap,rowId,q.id); add(sittingMap,rowId,q.id); add(allMatches,rowId,q.id);
      }
      matchesByPaper.set(key,paperMap); matchesBySitting.set(q.sitting,sittingMap);
    }
    const sittings=[...matchesBySitting.keys()].sort(bySitting);
    const orderedPapers=[...papers.values()]
      .sort((a,b)=>bySitting(a.sitting,b.sitting) || a.label.localeCompare(b.label,"en",{numeric:true}) || a.id.localeCompare(b.id));
    return {id,label:tierLabel(id),sittings,papers:orderedPapers,
      archiveSittings:archived.size,missingSittings:[...archived].filter(sitting=>!matchesBySitting.has(sitting)).sort(bySitting),
      topics:topicRows.filter(row=>addressable.has(row.id)).map(row=>({...row,total:allMatches.get(row.id)?.size??0,
        hits:sittings.map(s=>matchesBySitting.get(s)?.get(row.id)?.size??0),
        paperHits:orderedPapers.map(p=>matchesByPaper.get(p.id)?.get(row.id)?.size??0)})),
    };
  })};
}

export function buildTopicFrequency(outlines:readonly BankOutline[], refs:readonly TopicFrequencyRef[], archive:readonly TopicFrequencyArchive[]=[], options:{asOutlines?:readonly BankOutline[]}={}):TopicFrequencyScope[] {
  const as=options.asOutlines??[];
  const withAs=as.length>0 && (refs.some(q=>q.qualLevel==="as-level") || archive.some(p=>p.qualificationLevel==="as-level"));
  const scopes=outlines.map(o=>createScope(o,outlines,refs,archive,"all"));
  if(withAs) {
    scopes.push(...outlines.map(o=>createScope(o,outlines,refs,archive,"a-level")));
    scopes.push(...as.map(o=>createScope(o,as,refs,archive,"as-level")));
  }
  return scopes.filter(scope=>scope.tiers[0].sittings.length>0 || scope.tiers[0].archiveSittings>0);
}
