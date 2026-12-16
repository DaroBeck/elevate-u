import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { canopyReportReasons } from "@/lib/canopy";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import { isPreviewDeployment } from "@/lib/siteDiscovery";
import { requireStaffResourceAdmin } from "@/lib/staffAdminMode.server";

export const metadata: Metadata = {title:"Canopy reports | ElevateU Admin",robots:{index:false,follow:false}};
const format = new Intl.DateTimeFormat("en-GB",{dateStyle:"medium",timeStyle:"short",timeZone:"Europe/London"});
type Report = { roomId:string; name:string|null; reason:string; lastReport:Date; count:number };
export default async function CanopyReportsPage() {
  await requireStaffResourceAdmin(true);
  if (!isPreviewDeployment()) notFound();
  const reports = isDatabaseConfigured ? await prisma.$queryRaw<Report[]>`
    SELECT a."roomId", r."name", a."reason", MAX(a."createdAt") AS "lastReport", COUNT(*)::int AS "count"
    FROM "CanopyRoomReport" a LEFT JOIN "CanopyRoom" r ON r."id"=a."roomId"
    GROUP BY a."roomId",r."name",a."reason" ORDER BY MAX(a."createdAt") DESC LIMIT 100
  `.catch(()=>null) : null;
  return <section className="grid gap-4">
    <header><p className="text-xs font-semibold uppercase text-accent">Admin View · Preview</p>
      <h1 className="mt-1 text-2xl font-bold">Canopy reports</h1>
      <p className="mt-2 text-sm text-secondary">Review reports by group and reason. Study logs and reporter identities aren’t shown here. This preview inbox is not an emergency channel.</p></header>
    {reports === null ? <p role="status" className="text-sm text-secondary">Canopy report storage hasn’t been connected on this preview.</p> :
      reports.length === 0 ? <p className="text-sm text-secondary">No group reports yet.</p> :
      <ul className="grid gap-2">{reports.map(item=><li className="rounded-xl border border-[var(--surface-border)] p-3" key={item.roomId+item.reason}>
        <h2 className="break-words font-semibold">{item.name || "Closed or removed group"}</h2>
        <p className="text-sm text-secondary">{canopyReportReasons.find(([reason])=>reason===item.reason)?.[1] ?? "Other"} · {item.count} {item.count === 1 ? "report" : "reports"} · {format.format(item.lastReport)}</p>
        <p className="break-all text-xs text-secondary">Group reference: {item.roomId}</p>
      </li>)}</ul>}
    <Link href="/staff" className="inline-flex min-h-11 items-center rounded font-semibold text-accent hover:underline focus-visible:outline-2 focus-visible:outline-accent">Back to Admin View</Link>
  </section>;
}
