import { clerkClient } from "@clerk/nextjs/server";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StaffUserSubjectsEditor } from "@/components/staff/StaffUserSubjectsEditor";
import { parseMembershipTier, TIER_LABELS } from "@/lib/membership";
import { parseSelections, subjectChangeStatus } from "@/lib/onboarding";

export const metadata = { title: "Edit user | Staff | ElevateU" };

export default async function StaffUserEditPage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const { userId } = await params;

  const client = await clerkClient();
  let user;
  try {
    user = await client.users.getUser(userId);
  } catch {
    notFound();
  }

  const name =
    [user.firstName, user.lastName].filter(Boolean).join(" ") ||
    user.username ||
    "Unnamed user";
  const email = user.emailAddresses[0]?.emailAddress ?? "—";
  const tier = parseMembershipTier(user.publicMetadata?.membership);
  const subjects = parseSelections(user.publicMetadata?.subjects);
  const updatedAt = user.publicMetadata?.subjectsUpdatedAt;
  const { locked, nextChangeAt } = subjectChangeStatus(
    typeof updatedAt === "number" ? updatedAt : undefined,
  );

  return (
    <div>
      <Link
        href="/staff/users"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-secondary hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        All users
      </Link>

      <div className="mt-4">
        <h1 className="text-2xl font-bold text-foreground">{name}</h1>
        <p className="mt-1 text-sm text-secondary">
          {email} · {TIER_LABELS[tier]}
        </p>
      </div>

      <StaffUserSubjectsEditor
        userId={userId}
        initial={subjects}
        locked={locked}
        nextChangeAt={nextChangeAt}
      />
    </div>
  );
}
