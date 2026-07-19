"use client";

import { useUser } from "@clerk/nextjs";
import { Settings2 } from "lucide-react";
import Link from "next/link";
import { isStaffRole } from "@/lib/roles";

// Staff-only shortcut on a subject's public Grade Boundaries page — links into
// the staff manager pre-scoped to this level/subject/board. Hidden for
// non-staff.
export function ManageGradeBoundariesLink({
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

  const href = `/staff/grade-boundaries?level=${encodeURIComponent(level)}&subject=${encodeURIComponent(subject)}&board=${encodeURIComponent(board)}`;
  return (
    <Link
      href={href}
      className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-accent/10 px-3.5 py-1.5 text-sm font-semibold text-accent hover:bg-accent/20 transition-colors"
    >
      <Settings2 className="size-4" aria-hidden="true" />
      Manage grade boundaries
    </Link>
  );
}
