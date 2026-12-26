import type {BankQuestionRef} from "./questionBankIndex";

function documentKey(value:string) {
  try {
    const url=new URL(value, "https://elevate-u-one.vercel.app");
    if(url.protocol!=="https:"||url.username||url.password)return;
    url.hash="";
    return url.href;
  } catch {return;}
}
export function paperQuestionBankLinks(rows:readonly BankQuestionRef[], paperUrl:string, course:string) {
  const exact=documentKey(paperUrl);
  if(!exact||!/^\/[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+$/.test(course))return [];
  const refs=new Map<string,{id:string;ref:string;href:string}>();
  const ambiguous=new Set<string>();
  for(const row of rows) {
    if(documentKey(row.questionPdf)!==exact)continue;
    const key=row.ref.trim();
    if(ambiguous.has(key))continue;
    if(refs.has(key)&&refs.get(key)?.id!==row.id){refs.delete(key);ambiguous.add(key);continue;}
    refs.set(key,{id:row.id,ref:key,href:course+"/question-bank?"+new URLSearchParams({item:row.id,retry:"1"})});
  }
  return [...refs.values()];
}
