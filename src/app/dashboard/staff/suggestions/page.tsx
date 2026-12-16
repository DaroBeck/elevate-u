import { getStaffRole } from "@/lib/roles.server";
import { currentUser } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthNotConfigured } from "@/components/auth/AuthNotConfigured";
import { isClerkConfigured } from "@/lib/clerk";
import { QualificationRequestPriorities } from "@/components/staff/QualificationRequestPriorities";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Suggestions Log | ElevateU Staff" };

export default async function StaffSuggestionsPage() {
  if (!isClerkConfigured) {
    return (
      <div className="flex flex-1 items-center justify-center px-4 py-16">
        <AuthNotConfigured title="Suggestions Log" />
      </div>
    );
  }

  const user = await currentUser();
  if (!user) redirect("/sign-in");
  if (!(await getStaffRole())) redirect("/hub");

  let suggestions: Awaited<ReturnType<typeof prisma.suggestion.findMany>> = [];
  let loadError = false;
  try {
    suggestions = await prisma.suggestion.findMany({
      // Resource reports belong exclusively to the admin inbox.
      where: { OR: [{ name: null }, { name: { not: "Resource report" } }] },
      orderBy: { createdAt: "desc" },
    });
  } catch {
    loadError = true;
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
      <p className="text-xs font-semibold uppercase tracking-wider text-brain">
        Staff only
      </p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
        Suggestions Log
      </h1>
      <p className="mt-2 text-sm text-secondary sm:text-base">
        Suggestions submitted by visitors.
      </p>


      {!loadError && <QualificationRequestPriorities submissions={suggestions} />}

      <div className="mt-8">
        {loadError ? (
          <div className="rounded-2xl border border-white/10 bg-white/5 px-6 py-10 text-center">
            <p className="text-sm text-secondary">
              Couldn&apos;t load suggestions — the database isn&apos;t
              connected yet. Set a real{" "}
              <code className="rounded bg-white/10 px-1 py-0.5 text-xs">
                DATABASE_URL
              </code>{" "}
              to enable this.
            </p>
          </div>
        ) : suggestions.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-white/5 px-6 py-10 text-center">
            <p className="text-sm text-secondary">No suggestions yet.</p>
          </div>
        ) : (
          <ul className="flex flex-col gap-4">
            {suggestions.map((suggestion) => (
              <li
                key={suggestion.id}
                id={`suggestion-${suggestion.id}`}
                className="scroll-mt-28 rounded-2xl border border-white/10 bg-white/5 p-5"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <p className="text-sm font-bold text-foreground">
                    {suggestion.name || "Anonymous"}
                    {suggestion.email && (
                      <span className="ml-2 font-normal text-secondary">
                        {suggestion.email}
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-secondary">
                    {suggestion.createdAt.toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </p>
                </div>
                <p className="mt-2 text-sm text-secondary whitespace-pre-wrap">
                  {suggestion.message}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
