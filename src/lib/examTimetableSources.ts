import type { BoardExam } from "./examRunway";
import data from "./examRunway2027.json";

type SourceVerification={verifiedOn:string;revision:string;sha256:string};
const meta:Record<string,SourceVerification>=data.sourceMeta;
const urls:Record<string,string>=data.sources;

/** Only confirmed PDF page references are attached. No inferred page numbers. */
export function officialTimetableLink(row:Pick<BoardExam,"source"|"sourcePage">){
  const url=urls[row.source];
  if(!url)return undefined;
  return Number.isInteger(row.sourcePage)&&Number(row.sourcePage)>0 ? `${url}#page=${row.sourcePage}` : url;
}
export function timetableVerification(source:string){return meta[source];}

/** Board times are published timetable slots, not a student's exam-centre arrangements. */
export function publishedSessionLabel(row:Pick<BoardExam,"session"|"sessionLabel"|"publishedStart"|"publishedEnd"|"publishedEndApprox">){
  if(row.sessionLabel)return `${row.sessionLabel} · confirm time with your coordinator`;
  const session=row.session==="AM"?"Morning":"Afternoon";
  return row.publishedStart&&row.publishedEnd
    ? `${session} · board timetable ${row.publishedStart}–${row.publishedEnd}${row.publishedEndApprox?" (approx. finish)":""}`
    :session;
}
