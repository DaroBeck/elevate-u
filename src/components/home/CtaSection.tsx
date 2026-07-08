import Link from "next/link";

export function CtaSection() {
  return (
    <section className="px-4 py-16 sm:py-20">
      <div className="mx-auto flex max-w-4xl flex-col items-center rounded-3xl border border-white/10 bg-gradient-to-br from-primary-light to-primary px-6 py-12 text-center sm:px-12">
        <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Ready to elevate your grades?
        </h2>
        <p className="mt-3 max-w-md text-sm text-secondary sm:text-base">
          Create a free account to unlock notes, past papers and course
          previews across every subject.
        </p>
        <Link
          href="/sign-up"
          className="mt-6 inline-flex min-h-11 items-center justify-center rounded-full bg-accent px-8 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent/90"
        >
          Sign Up Free
        </Link>
      </div>
    </section>
  );
}
