"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { deskHref, libraryHref } from "@/lib/deskNavigation";
import { useAccountStatus } from "@/components/auth/AccountStatus";

const mainButton = "inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[var(--site-action)] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent";
const outlineButton = "inline-flex min-h-12 items-center justify-center rounded-full border border-[var(--surface-border-strong)] px-5 py-2.5 text-sm font-semibold text-foreground hover:bg-[var(--surface-strong)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent";

export function HomeAccountActions() {
  const status = useAccountStatus();
  const configured = status !== "off";
  const signedIn = status === "signed-in";
  return (
    <div>
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Link href={signedIn ? deskHref : configured ? "/sign-up" : libraryHref} prefetch={false} className={mainButton}>
          {signedIn ? "Open my desk" : configured ? "Create a free account" : "Browse the Library"} <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
        </Link>
        {configured ? (
          <Link href={libraryHref} className={outlineButton}>Browse the Library</Link>
        ) : (
          <Link href="#free-account" className={outlineButton}>See free account benefits</Link>
        )}
      </div>
      {configured && !signedIn ? (
        <p className="mt-2 flex flex-wrap items-center gap-x-2 text-sm text-secondary">
          Already have an account?
          <Link href="/sign-in" prefetch={false} className="inline-flex min-h-11 items-center font-semibold text-accent underline underline-offset-4">Sign in</Link>
        </p>
      ) : !configured ? (
        <p className="mt-4 text-sm text-secondary">Free accounts aren’t open on this site yet. You can still browse and practise.</p>
      ) : null}
    </div>
  );
}

export function BronzeAccountLink() {
  const status = useAccountStatus();
  if (status === "off") return <p className="mt-4 text-sm font-semibold text-secondary">Sign-up isn’t open yet</p>;
  const signedIn = status === "signed-in";
  return (
    <Link href={signedIn ? "/hub" : "/sign-up"} prefetch={false} className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-accent underline underline-offset-4">
      {signedIn ? "Open my desk" : "Create a free account"} <ArrowRight className="size-4" aria-hidden="true" />
    </Link>
  );
}
