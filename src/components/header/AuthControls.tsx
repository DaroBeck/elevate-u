"use client";

import { UserButton, useAuth } from "@clerk/nextjs";
import { CreditCard, Palette, Sparkles } from "lucide-react";
import Link from "next/link";
import {
  AppearanceProfilePage,
  BillingProfilePage,
  MembershipProfilePage,
} from "@/components/settings/ProfilePages";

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
      ? "hidden sm:inline-flex whitespace-nowrap rounded-full bg-[var(--site-action)] px-3 xl:px-4 py-1.5 text-sm font-semibold text-white shadow-sm hover:opacity-90 transition-colors"
      : "flex-1 whitespace-nowrap rounded-full bg-[var(--site-action)] px-4 py-2 text-center text-sm font-semibold text-white hover:opacity-90 transition-colors";

  // Beside the level menus there's only room for Sign Up; Sign In moves into the menu.
  const signInClass =
    variant === "desktop"
      ? "hidden sm:inline-flex lg:hidden 2xl:inline-flex whitespace-nowrap rounded-full border border-[var(--surface-border-strong)] px-3 xl:px-4 py-1.5 text-sm font-semibold text-foreground hover:bg-white/10 transition-colors"
      : "flex-1 whitespace-nowrap rounded-full border border-[var(--surface-border-strong)] px-4 py-2 text-center text-sm font-semibold text-foreground hover:bg-white/10 transition-colors";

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

  // App settings live as custom pages inside Clerk's "Manage account" modal,
  // alongside the built-in Account & Security pages — one profile entry, no
  // separate /settings route.
  return (
    <UserButton>
      <UserButton.UserProfilePage
        label="Appearance"
        labelIcon={<Palette className="size-4" />}
        url="appearance"
      >
        <AppearanceProfilePage />
      </UserButton.UserProfilePage>
      <UserButton.UserProfilePage
        label="Membership"
        labelIcon={<Sparkles className="size-4" />}
        url="membership"
      >
        <MembershipProfilePage />
      </UserButton.UserProfilePage>
      <UserButton.UserProfilePage
        label="Payments"
        labelIcon={<CreditCard className="size-4" />}
        url="payments"
      >
        <BillingProfilePage />
      </UserButton.UserProfilePage>
    </UserButton>
  );
}
