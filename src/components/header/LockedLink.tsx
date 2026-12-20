import { Lock } from "lucide-react";
import Link from "next/link";
import type { NavItem } from "@/lib/navigation";

export function LockedLink({
  item,
  className = "",
  onNavigate,
}: {
  item: NavItem;
  className?: string;
  onNavigate?: () => void;
}) {
  // Locked items are "coming soon" — they show the padlock but don't navigate
  // anywhere (there's no page behind them yet), so render a non-interactive
  // row instead of a link.
  if (item.locked) {
    return (
      <div
        aria-disabled="true"
        title="Coming soon"
        className={`flex cursor-not-allowed items-center gap-2 rounded-md px-2 py-1.5 text-sm text-secondary/60 ${className}`}
      >
        <Lock className="size-3.5 text-gold shrink-0" aria-hidden="true" />
        <span>{item.label}</span>
      </div>
    );
  }

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-secondary hover:bg-white/5 hover:text-foreground transition-colors ${className}`}
    >
      <span>{item.label}</span>
    </Link>
  );
}
