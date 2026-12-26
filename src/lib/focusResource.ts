/** Only internal study destinations, never a protocol-relative URL or redirect. */
const studyPage=/^\/(?:gcse|igcse|o-level|as-level|a-level|ib|ap|level-2|level-3|national-5|higher|advanced-higher)\/[a-z0-9-]+\/[a-z0-9-]+(?:\/[a-z0-9-]+)*$/;
export function focusResourceHref(value:unknown):string|undefined{
  if(typeof value!=="string"||value.length>1400||!value.startsWith("/")||value.startsWith("//")||/[\\\u0000-\u001f]/.test(value))return;
  try{
    const parsed=new URL(value,"https://elevateu.invalid");
    if(parsed.origin!=="https://elevateu.invalid"||parsed.pathname.startsWith("//"))return;
    if(!studyPage.test(parsed.pathname)&&!["/hub","/flashcards","/mistake-bank","/mistake-bank/review","/arcade"].includes(parsed.pathname))return;
    return parsed.pathname+parsed.search+parsed.hash;
  }catch{return;}
}
