"use client";

import Image from "next/image";
import Link from "next/link";
import { useSiteTheme } from "@/components/layout/ThemePicker";

const marks = {
  dark: "/branding/logo.png",
  light: "/branding/logo-light.png",
  cozy: "/branding/logo-forest.png",
};

export function BrandMark({ compact = false }: { compact?: boolean }) {
  const theme = useSiteTheme();
  return <span className={`site-brand-mark ${compact ? "site-brand-mark-small" : ""}`} data-mark={theme} aria-hidden="true">
    <Image src={marks[theme]} alt="" width={theme === "dark" ? 64 : 600} height={theme === "dark" ? 54 : 478}
      sizes={theme === "dark" ? "70px" : "138px"} preload={!compact && theme === "dark"} />
  </span>;
}

export function Logo() {
  return (
    <Link
      href="/"
      className="flex items-center gap-2 shrink-0 ml-4 sm:ml-6 lg:ml-0"
      aria-label="ElevateU home"
    >
      <BrandMark />
      <span className="text-xl sm:text-2xl lg:text-xl xl:text-2xl font-bold tracking-tight text-foreground">
        Elevate<span className="text-[var(--site-brand-end)]">U</span>
      </span>
    </Link>
  );
}
