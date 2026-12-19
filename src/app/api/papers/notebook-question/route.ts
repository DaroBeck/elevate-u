import { correctionPaperTarget } from "@/lib/notebookPaperCorrections";
import { getDisplayPastPapers } from "@/lib/pastPapersStore";
import { findSharedPaper } from "@/lib/sharedPaper";
import { officialPaperLink } from "@/lib/studyWorkspace";

export async function GET(request:Request){
  const target=correctionPaperTarget(new URL(request.url).searchParams.get("source"));
  if(!target)return Response.json({},{status:400});
  const [level,subject,board]=target.archive.split("/");
  const data=await getDisplayPastPapers(level,subject,board);
  const paper=data&&findSharedPaper(data.papers,target.key);
  const href=officialPaperLink(paper?.questionPaper);
  if(!href)return Response.json({},{status:404});
  return Response.json({href,inline:!paper?.questionPaperOutboundOnly&&/\.pdf(?:$|#)/i.test(href)});
}
