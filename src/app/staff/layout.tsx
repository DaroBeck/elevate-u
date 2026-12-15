import { currentUser } from "@clerk/nextjs/server";
import { ShieldAlert } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthNotConfigured } from "@/components/auth/AuthNotConfigured";
import { isClerkConfigured } from "@/lib/clerk";
import { canAccessStaffResources, ROLE_LABELS } from "@/lib/roles";
import { getStaffRole } from "@/lib/roles.server";
import { previewInboxActor, staffInboxPreviewRequest } from "@/lib/staffInboxPreviewAuth";
import { PreviewInboxHeartbeat, PreviewInboxSignIn } from "./PreviewInboxSignIn";
import { StaffContinueBar } from "./StaffContinueBar";

const staffNavGroups: { heading: string | null; items: { href: string; label: string; adminOnly?: boolean }[] }[] = [
  {
    heading: null,
    items: [{ href: "/staff", label: "Overview" }, { href: "/staff/resource-reports", label: "Resource inbox", adminOnly: true }, { href: "/staff/resource-coverage", label: "Resource coverage", adminOnly: true }],
  },
  {
    heading: "Subject content",
    items: [
      { href: "/staff/scheme", label: "Scheme of Work" },
      { href: "/staff/past-papers", label: "Past Papers" },
      { href: "/staff/revision-notes", label: "Revision Notes" },
      { href: "/staff/topical-questions", label: "Topical Questions" },
      { href: "/staff/subject-mastery", label: "Subject Mastery" },
      { href: "/staff/course", label: "Course" },
      { href: "/staff/grade-boundaries", label: "Grade Boundaries" },
      { href: "/staff/content-overview", label: "Content Overview" },
    ],
  },
  {
    heading: "Users & interactions",
    items: [
      { href: "/staff/users", label: "Users" },
      { href: "/staff/leaderboard", label: "XP & Leaderboard" },
      { href: "/staff/chat", label: "Live Chat" },
      { href: "/dashboard/staff/suggestions", label: "Suggestions" },
    ],
  },
];

export default async function StaffLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!isClerkConfigured) {
    return (
      <div className="flex flex-1 items-center justify-center px-4 py-16">
        <AuthNotConfigured title="Staff Area" />
      </div>
    );
  }

  const preview = await staffInboxPreviewRequest();
  const previewActor = preview ? await previewInboxActor() : null;
  const user = preview ? previewActor : await currentUser();
  if (!user && preview) return <PreviewInboxSignIn />;
  if (!user) redirect("/sign-in");
  if (previewActor?.lookupFailed) return <p role="status" className="mx-auto max-w-lg p-8">The preview accepted your sign-in, but couldn’t check your staff role. No reports were shown.</p>;

  const role = preview ? previewActor?.role : await getStaffRole();
  if (preview && !canAccessStaffResources(role)) {
    return <p role="status" className="mx-auto max-w-lg p-8">The Resource Inbox is only available to admins.</p>;
  }
  if (!role) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center px-4 py-24 text-center">
        <ShieldAlert className="size-10 text-gold" aria-hidden="true" />
        <h1 className="mt-4 text-2xl font-bold text-foreground">Staff only</h1>
        <p className="mt-2 text-sm text-secondary">
          Your account doesn&apos;t have staff access. If you think this is a
          mistake, ask an admin to set your role in Clerk.
        </p>
        <Link
          href="/"
          className="mt-6 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-primary hover:bg-accent/90 transition-colors"
        >
          Back to ElevateU
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:py-14">
      {preview&&<PreviewInboxHeartbeat />}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-accent">
            Staff Area
          </p>
          <h2 className="mt-1 text-xl font-bold text-foreground">
            {user.firstName ? `Hi, ${user.firstName}` : "Welcome"}
          </h2>
        </div>
        <span className="rounded-full border border-white/15 px-3 py-1 text-xs font-semibold text-secondary">
          {ROLE_LABELS[role]}
        </span>
      </div>

      <nav className="mt-4 space-y-3">
        {staffNavGroups.map((group, i) => (
          <div key={group.heading ?? `group-${i}`}>
            {group.heading && (
              <p className="mb-1 px-1 text-[11px] font-semibold uppercase tracking-wider text-secondary/70">
                {group.heading}
              </p>
            )}
            <div className="flex flex-wrap gap-1">
              {group.items.filter(item => !item.adminOnly || canAccessStaffResources(role)).map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="rounded-full px-3.5 py-1.5 text-sm font-medium text-secondary hover:bg-white/5 hover:text-foreground transition-colors"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="mt-6">
        <Suspense fallback={null}>
          <StaffContinueBar />
        </Suspense>
        {children}
      </div>
    </div>
  );
}
