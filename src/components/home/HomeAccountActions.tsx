"use client";

import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { deskHref } from "@/lib/deskNavigation";
import { useAccountStatus } from "@/components/auth/AccountStatus";

const mainButton = "inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[var(--site-action)] px-6 py-3 text-base font-bold text-white shadow-lg shadow-[var(--site-action)]/25 transition hover:-translate-y-0.5 hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent";
const outlineButton = "inline-flex min-h-12 items-center justify-center rounded-full border border-[var(--surface-border-strong)] px-5 py-3 text-sm font-semibold text-foreground hover:bg-[var(--surface-strong)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent";

export function HomeAccountActions() {
  const signedIn = useAccountStatus() === "signed-in";
  if (signedIn) return (
    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
      <Link href={deskHref} prefetch={false} className={mainButton}>Open my desk <ArrowRight className="size-4 shrink-0" aria-hidden="true" /></Link>
      <Link href="#find-exam-level" className={outlineButton}>Find a course</Link>
    </div>
  );
  return (
    <div>
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <Link href="/sign-up" prefetch={false} className={mainButton}>
          Create your free account <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
        </Link>
        <Link href="#find-exam-level" className={outlineButton}>Browse past papers</Link>
      </div>
      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-secondary">
        {["Free forever", "No card needed", "Takes under a minute"].map(item => (
          <li key={item} className="inline-flex items-center gap-1.5"><Check className="size-4 text-accent" aria-hidden="true" />{item}</li>
        ))}
      </ul>
      <p className="mt-2 text-sm text-secondary">
        Already have an account?{" "}
        <Link href="/sign-in" prefetch={false} className="inline-flex min-h-11 items-center font-semibold text-accent underline underline-offset-4">Sign in</Link>
      </p>
    </div>
  );
}

export function HomeFinalCta() {
  const signedIn = useAccountStatus() === "signed-in";
  return (
    <div className="flex flex-col items-center gap-3 sm:flex-row">
      <Link href={signedIn ? deskHref : "/sign-up"} prefetch={false} className={mainButton}>
        {signedIn ? "Back to my desk" : "Create your free account"} <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
      </Link>
      <Link href="/memberships" prefetch={false} className={outlineButton}>Compare memberships</Link>
    </div>
  );
}
