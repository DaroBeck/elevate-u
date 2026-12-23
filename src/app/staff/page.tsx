import { Check, X } from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";
import { isDatabaseConfigured } from "@/lib/prisma";
import { isStorageConfigured } from "@/lib/storage";
import { isPreviewDeployment } from "@/lib/siteDiscovery";
import {
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
  can,
  type Capability,
} from "@/lib/roles";
import { getStaffActor, staffAdminModeActive } from "@/lib/staffAdminMode.server";

export const metadata: Metadata = { title: "Staff Overview | ElevateU" };

const CAP_LABELS: { cap: Capability; label: string }[] = [
  { cap: "create", label: "Add / submit papers and content" },
  { cap: "edit", label: "Edit existing papers and content" },
  { cap: "publish", label: "Publish content live" },
  { cap: "delete", label: "Delete papers and content" },
  { cap: "manageStaff", label: "Manage staff roles" },
];

export default async function StaffOverviewPage() {
  const role = (await getStaffActor())?.role ?? null;
  const adminView = await staffAdminModeActive();
  // The layout already blocks non-staff, so `role` is non-null here.

  return (
    <div>
      <h1 className="text-2xl font-bold text-foreground">Overview</h1>
      <p className="mt-1 text-sm text-secondary">
        You&apos;re signed in as{" "}
        <span className="font-semibold text-foreground">
          {role ? ROLE_LABELS[role] : "Staff"}
        </span>
        . {role ? ROLE_DESCRIPTIONS[role] : ""}
      </p>

      {adminView && (
        <section aria-labelledby="admin-resources" className="mt-6 space-y-3">
          <h2 id="admin-resources" className="font-bold text-foreground">Admin resource tools</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              ["/staff/resource-reports", "Resource Inbox", "Triage reports and repair links."],
              ["/staff/repair-queue", "Repair Queue", "Review broken crops, tier matches, missing inserts and source links."],
              ["/staff/question-bank-editor", "Question Bank editor", "Review exact question tags and crops against the original source."],
              ["/staff/resource-coverage", "Resource Coverage", "Fix first: missing files, broken links and verified release gaps."],
              ["/staff/resource-coverage/catalogue", "Course Coverage Catalogue", "What’s listed and what needs checking across all qualifications."],
              ["/staff/resource-changes", "Resource Changes", "Find recent fixes and reviewed reports."],
              ["/staff/rewards", "Rewards programme", "Plan and review draft monthly prizes without opening entries."],
              ...(isPreviewDeployment() ? [["/staff/canopy-reports", "Canopy Reports", "Review private safety reports by group and reason."]] : []),
            ].map(([href, label, detail]) => (
              <Link key={href} href={href} className="rounded-2xl border border-white/10 bg-white/5 p-4 hover:border-accent/60">
                <span className="block font-semibold text-accent">{label} →</span>
                <span className="mt-1 block text-sm text-secondary">{detail}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <section className="rounded-2xl border border-white/10 bg-white/5 p-5">
          <h2 className="font-bold text-foreground">What you can do</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {CAP_LABELS.map(({ cap, label }) => {
              const allowed = can(role, cap);
              return (
                <li key={cap} className="flex items-center gap-2">
                  {allowed ? (
                    <Check className="size-4 text-accent" aria-hidden="true" />
                  ) : (
                    <X className="size-4 text-secondary/50" aria-hidden="true" />
                  )}
                  <span className={allowed ? "text-foreground" : "text-secondary/60"}>
                    {label}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="rounded-2xl border border-white/10 bg-white/5 p-5">
          <h2 className="font-bold text-foreground">Quick links</h2>
          <div className="mt-3 flex flex-col gap-2">
            <Link
              href="/staff/past-papers"
              className="rounded-lg border border-white/10 px-4 py-3 text-sm font-medium text-foreground hover:border-accent/60 hover:bg-white/5 transition-colors"
            >
              Manage past papers →
            </Link>
            <Link
              href="/dashboard/staff/suggestions"
              className="rounded-lg border border-white/10 px-4 py-3 text-sm font-medium text-foreground hover:border-accent/60 hover:bg-white/5 transition-colors"
            >
              Suggestions log →
            </Link>
          </div>

          <h2 className="mt-5 font-bold text-foreground">Environment</h2>
          <ul className="mt-2 space-y-1.5 text-sm">
            <StatusRow label="Database" ok={isDatabaseConfigured} />
            <StatusRow label="File storage (R2)" ok={isStorageConfigured} />
          </ul>
        </section>
      </div>
    </div>
  );
}

function StatusRow({ label, ok }: { label: string; ok: boolean }) {
  return (
    <li className="flex items-center gap-2">
      <span
        className={`size-2 rounded-full ${ok ? "bg-accent" : "bg-gold"}`}
        aria-hidden="true"
      />
      <span className="text-secondary">
        {label}: {ok ? "connected" : "not configured"}
      </span>
    </li>
  );
}
