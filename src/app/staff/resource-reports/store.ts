import "server-only";
import { notFound } from "next/navigation";
import { can, isStaffRole } from "@/lib/roles";
import { isClerkConfigured } from "@/lib/clerk";
import { previewInboxActor, staffInboxPreviewRequest } from "@/lib/staffInboxPreviewAuth";
import { currentUser } from "@clerk/nextjs/server";
import { examBoardsFor, levelLabels, resolveSubjectForLevel, type Level } from "@/lib/subjects";
import { archivePaperHash } from "@/lib/paperLinkOverrides";
import { getOriginalDisplayPastPapers } from "@/lib/pastPapersStore";
import { coursePath, matchedReportPaper, paperDocuments, type ParsedReport } from "@/lib/resourceInbox";
import { archiveFamily, archiveFamilyProfile, archivePaperGroup, archiveSittingKey, archiveTier } from "@/lib/paperPractice";
import { pastPaperKey } from "@/lib/pastPapers";
import { prisma } from "@/lib/prisma";

export const inboxPath="/staff/resource-reports";
export const resourceReportName="Resource report";

export async function inboxStaff() {
  if(await staffInboxPreviewRequest()){
    const actor=await previewInboxActor();
    if(!actor||!actor.role)notFound();
    return {userId:actor.id,canEdit:can(actor.role,"edit"),canPublish:can(actor.role,"publish")};
  }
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
  const archiveKey=coursePath(route).slice(1);
  const profile=archiveFamilyProfile(archiveKey,archive?.papers??[]);
  const filters=new URLSearchParams({
    spec:paper.legacy?"legacy":"current",session:archiveSittingKey(paper),
    paper:archivePaperGroup(paper,archiveKey),
  });
  const tier=archiveTier(paper,profile);if(tier)filters.set("tier",tier);
  if(paper.qualificationLevel)filters.set("qualification",paper.qualificationLevel);
  if(paper.modified)filters.set("modified","1");
  if(profile)filters.set("format",archiveFamily(paper,profile.kind));
  if(paper.code)filters.set("q",paper.code);
  return {
    key:{level:paper.qualificationLevel??route.level,subject:route.subject,board:route.board,paperHash:archivePaperHash(pastPaperKey(paper))},
    documents:paperDocuments(paper), paper, page:coursePath(route)+"/past-papers", filteredPage:coursePath(route)+"/past-papers?"+filters.toString(),
  };
}

export async function getResourceReport(id:string) {
  return prisma.suggestion.findFirst({
    where:{id,name:resourceReportName},
    select:{id:true,message:true,createdAt:true,resourceTriage:{select:{status:true,note:true,updatedAt:true}}},
  });
}
