import type { Metadata } from "next";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { can } from "@/lib/roles";
import { getStaffRole } from "@/lib/roles.server";
import { PaperTargetPicker } from "../past-papers/PaperTargetPicker";
import { GradeBoundaryForm } from "./GradeBoundaryForm";
import { GradeBoundaryRow } from "./GradeBoundaryRow";

export const metadata: Metadata = {
  title: "Manage Grade Boundaries | ElevateU Staff",
};

export default async function StaffGradeBoundariesPage({
  searchParams,
}: {
  searchParams: Promise<{ level?: string; subject?: string; board?: string }>;
}) {
  const role = await getStaffRole();
  const sp = await searchParams;
  const level = (sp.level ?? "").trim();
  const subjectSlug = (sp.subject ?? "").trim();
  const boardCode = (sp.board ?? "").trim();
  const hasTarget = Boolean(level && subjectSlug && boardCode);

  let docs: Awaited<ReturnType<typeof prisma.gradeBoundaryDoc.findMany>> = [];
  let dbError = false;
  if (hasTarget && isDatabaseConfigured) {
    try {
      docs = await prisma.gradeBoundaryDoc.findMany({
        where: { level, subjectSlug, boardCode },
        orderBy: { createdAt: "desc" },
      });
    } catch {
      dbError = true;
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-foreground">
        Manage Grade Boundaries
      </h1>
      <p className="mt-1 text-sm text-secondary">
        Pick a level, subject and board, then upload that subject&apos;s grade
        boundaries file (or paste a link). No titles or per-paper details — just
        the document.
      </p>

      <PaperTargetPicker
        basePath="/staff/grade-boundaries"
        initialLevel={level}
        initialSubject={subjectSlug}
        initialBoard={boardCode}
      />

      {!isDatabaseConfigured && (
        <p className="mt-4 rounded-xl border border-gold/30 bg-gold/5 px-4 py-3 text-sm text-secondary">
          A database isn&apos;t connected yet — set <code>DATABASE_URL</code> to
          enable saving grade boundaries.
        </p>
      )}
      {dbError && (
        <p className="mt-4 rounded-xl border border-gold/30 bg-gold/5 px-4 py-3 text-sm text-secondary">
          Couldn&apos;t reach the database.
        </p>
      )}

      {hasTarget ? (
        <div className="mt-8">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-secondary">
            {level} / {subjectSlug} / {boardCode}
          </h2>

          <div className="mt-3 space-y-2">
            {docs.length === 0 ? (
              <p className="rounded-xl border border-white/10 bg-white/5 px-4 py-6 text-center text-sm text-secondary">
                No grade boundaries uploaded here yet.
              </p>
            ) : (
              docs.map((doc) => (
                <GradeBoundaryRow
                  key={doc.id}
                  doc={{ id: doc.id, url: doc.url, createdAt: doc.createdAt }}
                  canDelete={can(role, "delete")}
                />
              ))
            )}
          </div>

          {can(role, "create") && (
            <GradeBoundaryForm
              level={level}
              subjectSlug={subjectSlug}
              boardCode={boardCode}
            />
          )}
        </div>
      ) : (
        <p className="mt-8 text-sm text-secondary">
          Choose a level, subject and board above to get started.
        </p>
      )}
    </div>
  );
}
