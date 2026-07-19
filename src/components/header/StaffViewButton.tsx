"use client";

import { useUser } from "@clerk/nextjs";
import { ShieldCheck } from "lucide-react";
import Link from "next/link";
import { ROLE_LABELS, isStaffRole } from "@/lib/roles";

// Shown in the header only for signed-in users who have a staff role on their
// Clerk publicMetadata. Links into the staff area. Rendered only when Clerk is
// configured (so useUser is inside a ClerkProvider).
export function StaffViewButton() {
  const { isLoaded, user } = useUser();
  if (!isLoaded || !user) return null;

  const role = user.publicMetadata?.role;
  if (!isStaffRole(role)) return null;

  return (
    <Link
      href="/staff"
      className="inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-accent/10 px-3 py-2 text-sm font-semibold text-accent hover:bg-accent/20 transition-colors"
    >
      <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
      <span className="whitespace-nowrap">{ROLE_LABELS[role]} view</span>
    </Link>
  );
}
