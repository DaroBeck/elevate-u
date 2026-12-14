"use server";

import { revalidatePath } from "next/cache";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { coursePath, parseReport, publicReplacement, reportStates, validPaperDocument } from "@/lib/resourceInbox";
import { archivedPaperForReport, getResourceReport, inboxPath, inboxStaff, isReportId } from "./store";

export type StaffInboxResult={ok:boolean;message:string}|null;
const failed=(message:string):StaffInboxResult=>({ok:false,message});
const success=(message:string):StaffInboxResult=>({ok:true,message});

export async function updateReport(id:string,_previous:StaffInboxResult,data:FormData):Promise<StaffInboxResult> {
  const staff=await inboxStaff();
  if (!staff.canEdit) return failed("Only editors and admins can update reports.");
  const status=reportStates.find(([value])=>value===data.get("status"))?.[0];
  const note=data.get("note");
  if(!isReportId(id)||!status||typeof note!=="string"||note.length>1000)return failed("Choose a status and keep your note under 1,000 characters.");
  if(!isDatabaseConfigured)return failed("The staff database is not configured.");
  try {
    if(!(await getResourceReport(id)))return failed("This report no longer exists.");
    const values={status,note:note.trim(),updatedBy:staff.userId};
    await prisma.resourceReportTriage.upsert({where:{reportId:id},create:{reportId:id,...values},update:values});
  } catch {return failed("Couldn’t update the report. Check that the inbox database tables are installed.");}
  revalidatePath(inboxPath);
  revalidatePath(inboxPath+"/"+id);
  return success("Report updated.");
}

export async function publishReplacement(id:string,_previous:StaffInboxResult,data:FormData):Promise<StaffInboxResult>{
  const staff=await inboxStaff();
  if(!staff.canPublish)return failed("Only editors and admins can publish fixes.");
  if(!isReportId(id)||!isDatabaseConfigured)return failed("The report or database is unavailable.");
  const field=data.get("field");
  const expected=data.get("current");
  const operation=data.get("operation");
  const restore=operation==="restore";
  const url=publicReplacement(data.get("url"));
  if(typeof field!=="string"||typeof expected!=="string"||expected.length>2800||
     (operation!=="publish"&&!restore)||(!restore&&(!url||data.get("reviewed")!=="yes"))) {
    return failed("Enter a public HTTPS link, preview the file and confirm it’s the correct document.");
  }
  try {
    const report=await getResourceReport(id);
    const parsed=report&&parseReport(report.message);
    if(parsed?.document&&validPaperDocument(parsed.document)&&parsed.document!==field) {
      return failed("This report identifies a different file. Open the report for the file you want to replace.");
    }
    const match=parsed&&await archivedPaperForReport(parsed);
    const original=match?.documents.find(x=>x.field===field);
    if(!match||!original)return failed("This report no longer matches one specific paper and file. No changes were made.");
    const target={...match.key,field};
    const result=await prisma.$transaction(async tx=>{
      const override=await tx.paperLinkOverride.findUnique({where:{level_subject_board_paperHash_field:target}});
      if(((override?.originalUrl===(original.url??null)?override.url:original.url)??"")!==expected)return "stale";
      if(restore){
        if(!override)return "stale";
        await tx.paperLinkOverride.delete({where:{level_subject_board_paperHash_field:target}});
      } else {
        if(url===expected)return "unchanged";
        const change={url:url!,originalUrl:original.url??null,reportId:id,updatedBy:staff.userId};
        await tx.paperLinkOverride.upsert({where:{level_subject_board_paperHash_field:target},update:change,create:{...target,...change}});
      }
      const status=restore?"open":"resolved";
      await tx.resourceReportTriage.upsert({where:{reportId:id},
        create:{reportId:id,status,updatedBy:staff.userId},
        update:{status,updatedBy:staff.userId}});
      return "saved";
    },{isolationLevel:"Serializable"});
    if(result==="stale")return failed("The current link changed. Reload this report before trying again.");
    if(result==="unchanged")return failed("This is already the current link. Nothing changed.");
    revalidatePath(inboxPath);
    revalidatePath(inboxPath+"/"+id);
    revalidatePath(match.page);
    const base=coursePath(match.key);
    revalidatePath(base);
    revalidatePath(base+"/past-papers");
    if(match.key.level==="as-level"){
      const related=coursePath({...match.key,level:"a-level"});
      revalidatePath(related);revalidatePath(related+"/past-papers");
    }
    return success(restore?"Catalogue link restored and report reopened.":"Replacement published and report resolved.");
  } catch {return failed("Couldn’t publish the change. Reload the report and try again; no partial fix was saved.");}
}
