import { requireStaffResourceAdmin } from "@/lib/staffAdminMode.server";
import { catalogueSheets, coverageCsv, coverageTabs, courseCoverageStatus, coverageResourceFilter, filterCoverageCatalogue, getCoverageCatalogue } from "@/lib/courseCoverageCatalogue";

export async function GET(request:Request){
  await requireStaffResourceAdmin();
  const params=new URL(request.url).searchParams;
  const tab=coverageTabs.find(t=>t.id===params.get("tab"))??coverageTabs[0];
  const rows=getCoverageCatalogue();
  const resource=tab.id==="other-resources"?coverageResourceFilter(params.get("resource")??""):"";
  const filtered=filterCoverageCatalogue(rows,{tab:tab.id,level:params.get("level")??"",status:params.get("status")??"",query:params.get("q")??"",resource});
  const data=catalogueSheets(filtered)[tab.key].map((item,i)=>resource?{...item,Status:courseCoverageStatus(filtered[i],tab.id,resource)}:item);
  const sample=catalogueSheets(rows.slice(0,1))[tab.key][0];
  return new Response("\ufeff"+coverageCsv(data,Object.keys(sample??{})),{headers:{
    "Content-Type":"text/csv; charset=utf-8","Cache-Control":"private, no-store",
    "Content-Disposition":`attachment; filename="elevateu-coverage-${tab.id}.csv"`,
  }});
}
