import { currentUser } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthNotConfigured } from "@/components/auth/AuthNotConfigured";
import { HubShell } from "@/components/hub/HubShell";
import { isClerkConfigured } from "@/lib/clerk";
import { parseSelections, subjectChangeStatus } from "@/lib/onboarding";

export const metadata: Metadata = { title: "Hub | ElevateU" };

export default async function HubPage() {
  if (!isClerkConfigured) {
    return (
      <div className="flex flex-1 items-center justify-center px-4 py-16">
        <AuthNotConfigured title="Hub" />
      </div>
    );
  }

  const user = await currentUser();
  if (!user) redirect("/sign-in");

  const firstName = user.firstName || user.username || "there";
  const memberSince = new Date(user.createdAt).toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
  });
  const subjects = parseSelections(user.publicMetadata?.subjects);
  const updatedAt = user.publicMetadata?.subjectsUpdatedAt;
  const { locked, nextChangeAt } = subjectChangeStatus(
    typeof updatedAt === "number" ? updatedAt : undefined,
  );

  return (
    <HubShell
      firstName={firstName}
      memberSince={memberSince}
      subjects={subjects}
      canEditSubjects={!locked}
      nextChangeAt={nextChangeAt}
    />
  );
}
