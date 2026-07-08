"use client";

import { UserButton, useAuth } from "@clerk/nextjs";
import Link from "next/link";

export function AuthControls({
  authEnabled,
  variant = "desktop",
  onNavigate,
}: {
  authEnabled: boolean;
  variant?: "desktop" | "mobile";
  onNavigate?: () => void;
}) {
  const signUpClass =
    variant === "desktop"
      ? "hidden sm:inline-flex rounded-full border border-white/30 px-4 py-1.5 text-sm font-semibold text-foreground hover:bg-white/10 transition-colors"
      : "flex-1 rounded-full border border-white/30 px-4 py-2 text-center text-sm font-semibold text-foreground hover:bg-white/10 transition-colors";

  const signInClass =
    variant === "desktop"
      ? "hidden sm:inline-flex rounded-full bg-accent px-4 py-1.5 text-sm font-semibold text-white hover:bg-accent/90 transition-colors"
      : "flex-1 rounded-full bg-accent px-4 py-2 text-center text-sm font-semibold text-white hover:bg-accent/90 transition-colors";

  const authLinks = (
    <>
      <Link href="/sign-up" onClick={onNavigate} className={signUpClass}>
        Sign Up
      </Link>
      <Link href="/sign-in" onClick={onNavigate} className={signInClass}>
        Sign In
      </Link>
    </>
  );

  if (!authEnabled) return authLinks;

  return <ClerkAuthControls authLinks={authLinks} />;
}

function ClerkAuthControls({ authLinks }: { authLinks: React.ReactNode }) {
  const { isLoaded, isSignedIn } = useAuth();

  if (!isLoaded) return null;
  if (!isSignedIn) return <>{authLinks}</>;

  return <UserButton />;
}
