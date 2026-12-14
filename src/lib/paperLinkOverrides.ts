import "server-only";
import { createHash } from "node:crypto";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { pastPaperKey, type SubjectPastPapers } from "@/lib/pastPapers";
import { replacePaperDocuments } from "@/lib/resourceInbox";

export function archivePaperHash(key:string){
  return createHash("sha256").update(key).digest("hex");
}

export async function applyPaperLinkOverrides(archive:SubjectPastPapers|null, level:string, subject:string, board:string) {
  if (!archive?.papers.length || !isDatabaseConfigured) return archive;
  try {
    const scope = level === "a-level" ? ["a-level","as-level"] : [level];
    const edited=await prisma.paperLinkOverride.findMany({
      where:{level:{in:scope},subject,board}, select:{level:true,paperHash:true,field:true,url:true,originalUrl:true}
    });
    if(!edited.length)return archive;
    const byPaper=new Map<string,typeof edited>();
    for(const row of edited){
      const key=row.level+"/"+row.paperHash;
      const existing=byPaper.get(key)??[];
      existing.push(row);
      byPaper.set(key,existing);
    }
    return {...archive,papers:archive.papers.map(p=>
      replacePaperDocuments(p,byPaper.get((p.qualificationLevel??level)+"/"+archivePaperHash(pastPaperKey(p)))??[]))};
  } catch { return archive; }
}
