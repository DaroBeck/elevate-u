import { exactCoverageCourses } from "@/lib/courseCoverageCatalogue";
import { getExactPastPapers } from "@/lib/paperCatalog";
import { getSpecificationDocs } from "@/lib/specifications";
import { getIndexedQuestionRefs } from "@/lib/questionBankIndexed";
import { bankTopicCodeIndex } from "@/lib/questionBankIndex";
import { buildBankOutline } from "@/lib/questionBank";
import { getCourseOverview } from "@/lib/courseOverview";
import { getBankSpecificationDetails } from "@/lib/questionBankSpecDetails";

export function catalogueRoute(route:string) {
  return exactCoverageCourses().find(row=>row.path.replace(/^\//,"")===route);
}
export async function bankTopics(route:string) {
  const [level,subject,board]=route.split("/");
  const details=await getBankSpecificationDetails(level,subject,board);
  return [...new Set(buildBankOutline(getCourseOverview(level,subject,board),level,subject,board,details).flatMap(outline=>[...bankTopicCodeIndex(outline).keys()]))];
}
export function selectedCourseData(route:string){
  const [level,subject,board]=route.split("/");
  return {specs:getSpecificationDocs(level,subject,board),papers:getExactPastPapers(level,subject,board)?.papers??[],questions:getIndexedQuestionRefs(level,subject,board)};
}
