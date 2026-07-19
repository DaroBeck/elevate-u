import { currentUser } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthNotConfigured } from "@/components/auth/AuthNotConfigured";
import { OnboardingFlow } from "@/components/onboarding/OnboardingFlow";
import { isClerkConfigured } from "@/lib/clerk";
import { parseSelections, subjectChangeStatus } from "@/lib/onboarding";

export const metadata: Metadata = { title: "Choose your subjects | ElevateU" };

export default async function OnboardingPage() {
  if (!isClerkConfigured) {
    return (
      <div className="flex flex-1 items-center justify-center px-4 py-16">
        <AuthNotConfigured title="Choose your subjects" />
      </div>
    );
  }

  const user = await currentUser();
  if (!user) redirect("/sign-in");

  const existing = parseSelections(user.publicMetadata?.subjects);
  const updatedAt = user.publicMetadata?.subjectsUpdatedAt;
  const { locked, nextChangeAt } = subjectChangeStatus(
    typeof updatedAt === "number" ? updatedAt : undefined,
  );

  return (
    <OnboardingFlow
      initial={existing}
      locked={locked}
      nextChangeAt={nextChangeAt}
    />
  );
}
