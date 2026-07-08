import { currentUser } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthNotConfigured } from "@/components/auth/AuthNotConfigured";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { isClerkConfigured } from "@/lib/clerk";

export const metadata: Metadata = { title: "Dashboard | ElevateU" };

export default async function DashboardPage() {
  if (!isClerkConfigured) {
    return (
      <div className="flex flex-1 items-center justify-center px-4 py-16">
        <AuthNotConfigured title="Dashboard" />
      </div>
    );
  }

  const user = await currentUser();
  if (!user) redirect("/sign-in");

  const name =
    [user.firstName, user.lastName].filter(Boolean).join(" ") ||
    user.username ||
    "Student";

  return (
    <DashboardShell
      name={name}
      email={user.emailAddresses[0]?.emailAddress ?? null}
      imageUrl={user.imageUrl}
    />
  );
}
