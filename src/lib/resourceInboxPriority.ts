import { coursePath, docFields, parseReport, validPaperDocument, type ParsedReport } from "./resourceInbox";
import { coreResourceCourses } from "./staffCoverage";

const core = new Set(coreResourceCourses.map(route=>"/"+route.join("/")));

export function reportedFileLabel(document?:string) {
  return docFields.find(([id])=>id===document)?.[1] ?? (document?.startsWith("extra-") ? "Supporting document" : "");
}

/** Only count reports together when they describe the same course, sitting and file. */
export function exactReportTarget(report:ParsedReport) {
  if(!report.route||report.route.section!=="past-papers"||!report.paperHash||!report.document||!validPaperDocument(report.document))return null;
  return coursePath(report.route)+"|"+report.paperHash+"|"+report.document;
}

type QueueRow={id:string;message:string;createdAt:Date};
export function rankInbox<T extends QueueRow>(rows:readonly T[], order:"priority"|"newest") {
  const data=rows.map(row=>{
    const report=parseReport(row.message);
    const target=exactReportTarget(report);
    const isCore=!!report.route&&core.has(coursePath(report.route));
    return {row,report,target,isCore,reports:0, exact:Boolean(target)};
  });
  const counts=new Map<string,number>();
  for (const item of data)if(item.target)counts.set(item.target,(counts.get(item.target)??0)+1);
  for (const item of data)if(item.target)item.reports=counts.get(item.target)??0;
  const score=(item:typeof data[number])=>
    // Real report volume first; editorial lanes and file criticality only break ties.
    Math.max(0,item.reports-1)*10+(item.isCore?4:0)+(item.exact?1:0)+
    (item.report.document==="questionPaper"||item.report.document==="markScheme"?2:0);
  return data.sort((a,b)=>(order==="priority"?score(b)-score(a):0)||
    +b.row.createdAt-+a.row.createdAt||b.row.id.localeCompare(a.row.id));
}
