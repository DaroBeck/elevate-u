import "server-only";
import { notFound } from "next/navigation";
import { can, isStaffRole } from "@/lib/roles";
import { isClerkConfigured } from "@/lib/clerk";
import { currentUser } from "@clerk/nextjs/server";
import { examBoardsFor, levelLabels, resolveSubjectForLevel, type Level } from "@/lib/subjects";
import { archivePaperHash } from "@/lib/paperLinkOverrides";
import { getOriginalDisplayPastPapers } from "@/lib/pastPapersStore";
import { coursePath, matchedReportPaper, paperDocuments, type ParsedReport } from "@/lib/resourceInbox";
import { pastPaperKey } from "@/lib/pastPapers";
import { prisma } from "@/lib/prisma";

export const inboxPath="/staff/resource-reports";
export const resourceReportName="Resource report";

export async function inboxStaff() {
  const user=isClerkConfigured?await currentUser():null;
  const role=user?.publicMetadata.role;
  if (!user || !isStaffRole(role)) notFound();
  return {userId:user.id, canEdit:can(role,"edit"), canPublish:can(role,"publish")};
}
export function isReportId(id:unknown):id is string {
  return typeof id==="string" && /^[a-zA-Z0-9_-]{1,70}$/.test(id);
}
export function validatedRoute(report:ParsedReport) {
  const route=report.route;
  if (!route||!Object.hasOwn(levelLabels,route.level))return;
  const subject=resolveSubjectForLevel(route.level as Level,route.subject);
  if(subject&&examBoardsFor(route.level as Level,subject).some(board=>board.code===route.board))return route;
}
export async function archivedPaperForReport(report:ParsedReport) {
  const route=validatedRoute(report);
  if (!route||route.section!=="past-papers") return;
  const archive=await getOriginalDisplayPastPapers(route.level,route.subject,route.board);
  const paper=matchedReportPaper(report,archive?.papers??[],archivePaperHash);
  if(!paper)return;
  return {
    key:{level:paper.qualificationLevel??route.level,subject:route.subject,board:route.board,paperHash:archivePaperHash(pastPaperKey(paper))},
    documents:paperDocuments(paper), paper, page:coursePath(route)+"/past-papers",
  };
}

export async function getResourceReport(id:string) {
  return prisma.suggestion.findFirst({
    where:{id,name:resourceReportName},
    select:{id:true,message:true,createdAt:true,resourceTriage:{select:{status:true,note:true,updatedAt:true}}},
  });
}
