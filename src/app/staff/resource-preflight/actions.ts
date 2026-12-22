"use server";
import { requireStaffResourceAdmin } from "@/lib/staffAdminMode.server";
import { catalogueLinkTargets, checkCatalogueLink } from "@/lib/resourcePreflight";
import { catalogueRoute, selectedCourseData } from "./data";
export async function checkPreflightLinks(route:string, offset:number) {
  await requireStaffResourceAdmin();
  if(typeof route!=="string"||route.length>200||!catalogueRoute(route)||!Number.isSafeInteger(offset)||offset<0||offset>20_000)throw new Error("Invalid course or batch");
  const data=selectedCourseData(route);
  const targets=catalogueLinkTargets(data.specs,data.papers,data.questions);
  const result=await Promise.all(targets.slice(offset,offset+10).map(({url,label})=>checkCatalogueLink(url,label)));
  return {result,total:targets.length,offset};
}
