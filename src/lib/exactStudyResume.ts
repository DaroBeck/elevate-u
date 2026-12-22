export type ExactResume = { kind:"paper"|"checklist"|"question"|"practice"; href:string; label:string };
export function parseExactResume(raw:string|null):ExactResume|undefined {
  try {
    if(!raw || raw.length>5000)return;
    const v=JSON.parse(raw);
    if(typeof v?.href!=="string" || typeof v.label!=="string" || !v.label.trim() || v.label.length>160 || v.href.includes("\\"))return;
    const u=new URL(v.href,"https://resume.invalid");
    if(u.origin!=="https://resume.invalid" || !v.href.startsWith("/") || v.href.startsWith("//") || u.hash)return;
    const match=/^\/(?:gcse|igcse|o-level|as-level|a-level|ib|ap|level-2|level-3|national-5|higher|advanced-higher)\/[a-z0-9-]+\/[a-z0-9-]+\/(past-papers|question-bank|learning-checklist)$/.exec(u.pathname);
    if(!match)return;
    const expected={paper:["past-papers","attempt"],checklist:["learning-checklist","topic"],question:["question-bank","item"],practice:["question-bank","resumeSession"]}[v.kind as ExactResume["kind"]];
    const key=expected && u.searchParams.get(expected[1]);
    if(!key || (v.kind==="practice" && !/^try-[a-z0-9-]{1,80}$/i.test(key)) || key.length>1300 || expected[0]!==match[1] || u.searchParams.size!==1)return;
    return {kind:v.kind,href:u.pathname+u.search,label:v.label.trim()};
  }catch{return;}
}
export function livePaperResume(raw:string|null,now:number) {
  try {
    const x=JSON.parse(raw??"null");
    if (!x || x.finishedAt!==null && x.finishedAt!==undefined) return false;
    if(x.mode==="untimed"||x.mode==="open-book")return Number.isFinite(x.startedAt)&&x.startedAt>0;
    return Number.isFinite(x.endsAt)&&x.endsAt>0&&((Number.isFinite(x.pausedMs)&&x.pausedMs>0)||x.endsAt>now);
  }catch{return false;}
}


export function resumeForCourse(item: ExactResume | undefined, course: string, sessions: readonly ExactResume[] = []) {
  const session = sessions.find(candidate => candidate.kind==="practice" && candidate.href.split("?")[0]===course+"/question-bank");
  if (session) return session;
  if (!item) return;
  const pathname = item.href.split("?")[0];
  return pathname.slice(0,pathname.lastIndexOf("/")) === course ? item : undefined;
}
