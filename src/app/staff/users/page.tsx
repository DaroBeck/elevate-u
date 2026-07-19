import { clerkClient } from "@clerk/nextjs/server";
import { ChevronRight, Lock } from "lucide-react";
import Link from "next/link";
import { levelLabels } from "@/lib/subjects";
import { parseMembershipTier, TIER_LABELS } from "@/lib/membership";
import {
  parseSelections,
  subjectChangeStatus,
  type SelectedSubject,
} from "@/lib/onboarding";

export const metadata = { title: "Users | Staff | ElevateU" };

function fullName(u: {
  firstName: string | null;
  lastName: string | null;
  username: string | null;
}) {
  return (
    [u.firstName, u.lastName].filter(Boolean).join(" ") ||
    u.username ||
    "Unnamed user"
  );
}

export default async function StaffUsersPage() {
  const client = await clerkClient();
  const { data: users, totalCount } = await client.users.getUserList({
    limit: 200,
    orderBy: "-created_at",
  });

  return (
    <div>
      <h1 className="text-2xl font-bold text-foreground">Users</h1>
      <p className="mt-1 text-sm text-secondary">
        {totalCount} {totalCount === 1 ? "user" : "users"} — view and edit each
        student&apos;s subject choices.
      </p>

      <div className="mt-6 flex flex-col divide-y divide-white/10 rounded-2xl border border-white/10">
        {users.map((u) => {
          const email = u.emailAddresses[0]?.emailAddress ?? "—";
          const tier = parseMembershipTier(u.publicMetadata?.membership);
          const subjects = parseSelections(u.publicMetadata?.subjects);
          const updatedAt = u.publicMetadata?.subjectsUpdatedAt;
          const { locked } = subjectChangeStatus(
            typeof updatedAt === "number" ? updatedAt : undefined,
          );
          return (
            <Link
              key={u.id}
              href={`/staff/users/${u.id}`}
              className="group flex items-center gap-4 px-4 py-4 transition-colors hover:bg-white/5"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-foreground">
                    {fullName(u)}
                  </span>
                  <span className="rounded-full border border-white/15 px-2 py-0.5 text-[11px] font-semibold text-secondary">
                    {TIER_LABELS[tier]}
                  </span>
                  {locked && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-gold">
                      <Lock className="size-3" aria-hidden="true" /> Locked
                    </span>
                  )}
                </div>
                <p className="truncate text-xs text-secondary">{email}</p>
                <SubjectSummary subjects={subjects} />
              </div>
              <ChevronRight
                className="size-5 shrink-0 text-secondary transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function SubjectSummary({ subjects }: { subjects: SelectedSubject[] }) {
  if (subjects.length === 0) {
    return <p className="mt-1 text-xs text-secondary/70">No subjects picked</p>;
  }
  const shown = subjects.slice(0, 6);
  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {shown.map((s) => (
        <span
          key={`${s.level}/${s.subject}/${s.board}`}
          className="rounded-full bg-white/5 px-2 py-0.5 text-[11px] text-secondary"
        >
          {s.subjectName}{" "}
          <span className="text-secondary/60">
            {levelLabels[s.level]} · {s.boardName}
          </span>
        </span>
      ))}
      {subjects.length > shown.length && (
        <span className="rounded-full bg-white/5 px-2 py-0.5 text-[11px] text-secondary">
          +{subjects.length - shown.length} more
        </span>
      )}
    </div>
  );
}
