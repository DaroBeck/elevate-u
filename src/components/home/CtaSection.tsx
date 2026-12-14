import Link from "next/link";

export function CtaSection() {
  return (
    <section className="px-4 py-16 sm:py-20">
      <div className="mx-auto flex max-w-4xl flex-col items-center rounded-3xl border border-white/10 bg-gradient-to-br from-plum-light via-plum to-primary px-6 py-12 text-center sm:px-12">
        <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Ready to elevate your grades?
        </h2>
        <p className="mt-3 max-w-md text-sm text-secondary sm:text-base">
          Create a free account to unlock notes, past papers and course
          previews across every subject.
        </p>
        <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row">
          <Link
            href="/sign-up"
            className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-accent px-8 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent/90 sm:w-auto"
          >
            Sign Up Free
          </Link>
          <Link
            href="/memberships"
            className="inline-flex min-h-11 w-full items-center justify-center rounded-full border border-white/30 px-8 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-white/10 sm:w-auto"
          >
            View Memberships
          </Link>
        </div>
      </div>
    </section>
  );
}
