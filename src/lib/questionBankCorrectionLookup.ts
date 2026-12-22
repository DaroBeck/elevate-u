import { buildBankOutline } from "./questionBank";
import { bankTopicCodeIndex } from "./questionBankIndex";
import { getIndexedQuestionRefs,indexedQuestionRoutes } from "./questionBankIndexed";
import { getBankSpecificationDetails } from "./questionBankSpecDetails";
import { getCourseOverview } from "./courseOverview";

export function resolveBankCorrectionTarget(route:string,id:string){
  if(!indexedQuestionRoutes().includes(route)) return;
  const [level,subject,board]=route.split("/");
  const matches=getIndexedQuestionRefs(level,subject,board).filter(q=>q.id===id);
  return matches.length===1 ? matches[0] : undefined;
}
export async function correctionTopicOptions(route:string){
  if(!indexedQuestionRoutes().includes(route))return [];
  const [level,subject,board]=route.split("/");
  const details=await getBankSpecificationDetails(level,subject,board);
  const outlines=buildBankOutline(getCourseOverview(level,subject,board),level,subject,board,details);
  const options=new Map<string,string>();
  for(const outline of outlines)for(const [code,topic] of bankTopicCodeIndex(outline)){
    const previous=options.get(code);
    options.set(code,previous&&previous!==topic.title?previous+" / "+topic.title:topic.title);
  }
  return [...options].map(([code,title])=>({code,title}));
}
