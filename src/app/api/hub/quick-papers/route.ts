import { archiveFamily, archiveFamilyProfile } from "@/lib/paperPractice";
import { getPastPapers } from "@/lib/paperCatalog";
import { getDisplayPastPapers } from "@/lib/pastPapersStore";
import { eligibleQuickPaper, type QuickPaper } from "@/lib/quickRevision";
import { examBoardsFor, levelLabels, resolveSubjectForLevel, type Level } from "@/lib/subjects";
import type { NextRequest } from "next/server";

export async function GET(request:NextRequest) {
  const raw=request.nextUrl.searchParams.getAll("course");
  const paths=[...new Set(raw.slice(0,6))];
  const groups=await Promise.all(paths.map(async(path):Promise<QuickPaper[]>=>{
    if(path.length>210||!/^\/[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+$/.test(path))return [];
    const [,level,slug,board]=path.split("/");
    if(!Object.hasOwn(levelLabels,level))return [];
    const name=resolveSubjectForLevel(level as Level,slug);
    if(!name||!examBoardsFor(level as Level,name).some(x=>x.code===board)||!getPastPapers(level,slug,board))return [];
    const archive=await getDisplayPastPapers(level,slug,board);
    const profile=archiveFamilyProfile(path.slice(1),archive?.papers??[]);
    const preferred=(paper:NonNullable<typeof archive>["papers"][number])=>profile&&archiveFamily(paper,profile.kind)===profile.defaultFamily?1:0;
    return (archive?.papers??[]).filter(p=>eligibleQuickPaper(p,45)&&(p.qualificationLevel??level)===level)
      .sort((a,b)=>preferred(b)-preferred(a)||b.year-a.year).slice(0,12).map(p=>({path,paper:p}));
  }));
  return Response.json(groups.flat(),{headers:{"Cache-Control":"private, no-store"}});
}
