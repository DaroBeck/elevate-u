import { collectionIdPattern, collectionStudyMode, privateCollectionHref } from "./practiceCollections";
export type PlanResource = {kind:"topic"|"paper"|"collection"; label:string; href:string};
export type PlanResourceOption = PlanResource & {detail?:string; duration?:number};
export const planCoursePattern=/^\/(?:gcse|igcse|o-level|as-level|a-level|ib|ap|level-2|level-3|national-5|higher|advanced-higher)\/[a-z0-9-]+\/[a-z0-9-]+$/;

/** Validate persisted picks without accepting arbitrary URLs or losing their exact selectors. */
export function parsePlanResource(value:unknown,coursePath:unknown):PlanResource|undefined {
  if(!value||typeof value!=="object"||typeof coursePath!=="string"||coursePath.length>210||!planCoursePattern.test(coursePath))return;
  const {kind,label,href}=value as Record<string,unknown>;
  if((kind!=="topic"&&kind!=="paper"&&kind!=="collection")||typeof label!=="string"||!label.trim()||label.length>230||typeof href!=="string"||
    href.length>7000||!href.startsWith(coursePath+"/")||/[\\\r\n]/.test(href))return;
  try{
    const url=new URL(href,"https://elevateu.invalid");
    if(kind==="collection"){
      const id=url.searchParams.get("collection");
      const mode=collectionStudyMode(url.searchParams);
      if(!id||!collectionIdPattern.test(id)||url.origin!=="https://elevateu.invalid"||url.pathname!==coursePath+"/question-bank"||url.hash||
        url.searchParams.getAll("collection").length!==1||url.searchParams.size!==(mode?2:1))return;
      const canonical=privateCollectionHref(coursePath,id,mode);
      return canonical?{kind,label:label.trim(),href:canonical}:undefined;
    }
    const [resource,key]=kind==="topic"?["learning-checklist","topic"]:["past-papers","focusPaper"];
    const selector=url.searchParams.get(key);
    if(url.origin!=="https://elevateu.invalid"||url.pathname!==coursePath+"/"+resource||url.hash||url.searchParams.size!==1||
      !selector||selector.length>1300||/[\u0000-\u001f\u007f]/.test(selector))return;
    if(kind==="topic"){
      const ancestry:unknown=JSON.parse(selector);
      if(!Array.isArray(ancestry)||ancestry.length<3||ancestry.length>16||
        ancestry.some(part=>typeof part!=="string"||!part||/[\u0000-\u001f\u007f]/.test(part)))return;
    }
    return {kind,label:label.trim(),href:url.pathname+"?"+new URLSearchParams({[key]:selector})};
  }catch{/* Not a valid local resource. */}
}
