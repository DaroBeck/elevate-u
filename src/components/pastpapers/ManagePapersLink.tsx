"use client";

import { useUser } from "@clerk/nextjs";
import { Settings2 } from "lucide-react";
import Link from "next/link";
import { isStaffRole } from "@/lib/roles";

// A staff-only shortcut shown on a subject's public Past Papers page. It links
// straight into the staff manager with this exact level/subject/board so staff
// never have to guess the subject slug. Renders nothing for non-staff.
export function ManagePapersLink({
  level,
  subject,
  board,
}: {
  level: string;
  subject: string;
  board: string;
}) {
  const { isLoaded, user } = useUser();
  if (!isLoaded || !user || !isStaffRole(user.publicMetadata?.role)) return null;

  const href = `/staff/past-papers?level=${encodeURIComponent(level)}&subject=${encodeURIComponent(subject)}&board=${encodeURIComponent(board)}`;
  return (
    <Link
      href={href}
      className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-accent/10 px-3.5 py-1.5 text-sm font-semibold text-accent hover:bg-accent/20 transition-colors"
    >
      <Settings2 className="size-4" aria-hidden="true" />
      Manage these papers
    </Link>
  );
}
