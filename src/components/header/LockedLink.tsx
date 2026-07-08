import { Lock } from "lucide-react";
import Link from "next/link";
import type { NavItem } from "@/lib/navigation";

export function LockedLink({
  item,
  className = "",
}: {
  item: NavItem;
  className?: string;
}) {
  return (
    <Link
      href={item.href}
      className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-secondary hover:bg-white/5 hover:text-foreground transition-colors ${className}`}
    >
      {item.locked && (
        <Lock className="size-3.5 text-gold shrink-0" aria-hidden="true" />
      )}
      <span>{item.label}</span>
    </Link>
  );
}
