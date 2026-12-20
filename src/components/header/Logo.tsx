"use client";

import Image from "next/image";
import Link from "next/link";
import { useSiteTheme } from "@/components/layout/ThemePicker";

const markSrc = "/branding/logo.png";

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return <span className={`site-brand-mark ${compact ? "site-brand-mark-small" : ""}`} aria-hidden="true">
    <Image src={markSrc} alt="" width={compact ? 40 : 64} height={compact ? 34 : 54} sizes={compact ? "40px" : "64px"} preload={!compact} />
  </span>;
}

/** For places that ask for the full lockup, not navigation or printed marks. */
export function FullBrandLogo({ className = "" }: { className?: string }) {
  const theme = useSiteTheme();
  if (theme === "dark") return <span className={`inline-flex items-center gap-2 font-bold text-foreground ${className}`}>
    <BrandMark />
    <span>Elevate<span className="text-[var(--site-brand-end)]">U</span></span>
  </span>;
  return <Image
    src={theme === "cozy" ? "/branding/logo-forest.png" : "/branding/logo-light.png"}
    alt="ElevateU" width={600} height={478} sizes="(max-width: 640px) 160px, 240px"
    className={`h-auto w-40 max-w-full rounded-xl sm:w-60 ${className}`}
  />;
}

export function Logo() {
  return (
    <Link
      href="/"
      className="flex items-center gap-2 shrink-0 ml-4 sm:ml-6 lg:ml-0"
      aria-label="ElevateU home"
    >
      <BrandMark />
      {/* Between lg and xl the level menus need the room, so only the mark shows. */}
      <span className="text-xl sm:text-2xl lg:hidden xl:inline xl:text-2xl font-bold tracking-tight text-foreground">
        Elevate<span className="text-[var(--site-brand-end)]">U</span>
      </span>
    </Link>
  );
}
