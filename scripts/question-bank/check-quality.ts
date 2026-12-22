/** Pre-publish quality audit of the exact Question Bank index. No network or writes. */
import { getIndexedQuestionRefs, indexedQuestionRoutes } from "../../src/lib/questionBankIndexed";
import { inspectBankQuality } from "../../src/lib/questionBankQuality";
import { indexedRepairs } from "../../src/lib/staffRepairQueue";
import { getCourseOverview } from "../../src/lib/courseOverview";
import { buildBankOutline } from "../../src/lib/questionBank";
import { bankTopicCodeIndex } from "../../src/lib/questionBankIndex";
import { getBankSpecificationDetails } from "../../src/lib/questionBankSpecDetails";

async function main(){
  const args=process.argv.slice(2);
  const routeAt=args.indexOf("--route");
  const selected=routeAt>=0 ? args[routeAt+1] : undefined;
  const routes=indexedQuestionRoutes().filter(route=>!selected||route===selected);
  if(!routes.length || (routeAt>=0&&!selected)) throw new Error("Select an indexed --route level/subject/board");
  let blockers=0;
  const report=[];
  for(const route of routes){
    const [level,subject,board]=route.split("/");
    const page="/"+route+"/question-bank";
    const rows=getIndexedQuestionRefs(level,subject,board);
    const details=await getBankSpecificationDetails(level,subject,board);
    const outlines=buildBankOutline(getCourseOverview(level,subject,board),level,subject,board,details);
    const known=new Set(outlines.flatMap(outline=>[...bankTopicCodeIndex(outline).keys()]));
    const findings=[...indexedRepairs(page,rows),...inspectBankQuality(page,rows,known)];
    blockers+=findings.filter(row=>row.status==="confirmed").length;
    if(args.includes("--json")) report.push({route,parts:rows.length,sourcePages:rows.filter(row=>row.questionPage>0).length,schemePages:rows.filter(row=>row.schemePage>0).length,findings});
    else console.log(route,rows.length,"parts;",findings.length,"findings;",rows.filter(row=>row.questionPage>0).length,"verified source pages");
  }
  if(args.includes("--json")) console.log(JSON.stringify(report,null,2));
  else console.log(blockers,"confirmed index errors; other findings need source review.");
  if(args.includes("--strict")&&blockers)process.exitCode=1;
}
main().catch(error=>{console.error(error);process.exitCode=1;});
