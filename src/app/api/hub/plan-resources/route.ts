import { getCourseOverview } from "@/lib/courseOverview";
import { getDisplayPastPapers } from "@/lib/pastPapersStore";
import { searchablePlanPapers, searchablePlanTopics } from "@/lib/planResourceCatalogue";
import { planCoursePattern } from "@/lib/planResourceLinks";
import { buildBankOutline } from "@/lib/questionBank";
import { getBankSpecificationDetails } from "@/lib/questionBankSpecDetails";
import { examBoardsFor, resolveSubjectForLevel, slugify, type Level } from "@/lib/subjects";
import type { NextRequest } from "next/server";

export async function GET(request:NextRequest){
  const search=request.nextUrl.searchParams;
  const path=search.get("course")??"", kind=search.get("kind"), query=(search.get("q")??"").slice(0,100);
  if(path.length>210||!planCoursePattern.test(path)||(kind!=="topic"&&kind!=="paper"))return Response.json({error:"Invalid course or resource."},{status:400});
  const [,level,slug,board]=path.split("/");
  const name=resolveSubjectForLevel(level as Level,slug);
  if(!name||slugify(name)!==slug||!examBoardsFor(level as Level,name).some(item=>item.code===board))
    return Response.json({error:"Course not found."},{status:404});
  const options=kind==="topic"
    ? searchablePlanTopics(path,buildBankOutline(getCourseOverview(level,slug,board),level,slug,board,await getBankSpecificationDetails(level,slug,board)),query)
    : searchablePlanPapers(path,(await getDisplayPastPapers(level,slug,board))?.papers??[],query);
  return Response.json(options,{headers:{"Cache-Control":"public, max-age=300, stale-while-revalidate=300"}});
}
