import Link from "next/link";
import { secondaryMenu } from "@/lib/navigation";

export function DesktopSecondaryMenu({ onClose }: { onClose: () => void }) {
  return (
    <div className="hidden lg:block absolute right-0 top-full z-40 mt-2 w-64 rounded-xl border border-white/10 bg-primary-light p-2 shadow-xl shadow-black/40">
      {secondaryMenu.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          onClick={onClose}
          className="block rounded-md px-3 py-2 text-sm text-secondary hover:bg-white/5 hover:text-foreground transition-colors"
        >
          {item.label}
        </Link>
      ))}
    </div>
  );
}
