import { LockKeyhole } from "lucide-react";
import { resourceAccessLabels, resourceAccessMetals, type ResourceAccess } from "@/lib/resourceAccess";

const accessColors: Record<ResourceAccess, string> = {
  public: "border-accent/25 bg-accent/10",
  account: "border-[#bd805e]/65 bg-[#bd805e]/14",
  novice: "border-slate-300/45 bg-slate-400/14",
  master: "border-amber-300/45 bg-amber-400/14",
};

const iconColors = {
  account: "text-[var(--tier-bronze)]",
  novice: "text-[var(--tier-silver)]",
  master: "text-[var(--tier-gold)]",
};

export function AccessBadge({ access, label }: { access: ResourceAccess; label?: string }) {
  const text = label ?? (access === "public"
    ? resourceAccessLabels.public
    : resourceAccessMetals[access] + " · " + resourceAccessLabels[access]);
  return (
    <span className={`inline-flex min-w-0 items-center gap-1.5 rounded-full border px-2 py-1 text-xs font-semibold text-foreground ${accessColors[access]}`}>
      {access !== "public" && <LockKeyhole className={`size-3 shrink-0 ${iconColors[access]}`} aria-hidden="true" />}
      {text}
    </span>
  );
}
