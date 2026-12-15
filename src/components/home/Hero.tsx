import Link from "next/link";

export function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-white/10 px-4 py-16 sm:py-20 text-center">
      <div
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(60% 60% at 50% 0%, rgba(75,70,214,0.22) 0%, rgba(0,0,48,0) 70%), radial-gradient(45% 50% at 10% 80%, rgba(22,5,51,0.9) 0%, rgba(0,0,48,0) 70%)",
        }}
        aria-hidden="true"
      />
      <p className="mb-4 text-sm font-semibold uppercase tracking-widest text-brain">
        GCSE &middot; IGCSE &middot; O Level &middot; A Level &middot; IB
      </p>
      <h1 className="mx-auto max-w-3xl text-4xl font-bold leading-tight tracking-tight text-foreground sm:text-5xl lg:text-6xl">
        Elevate your grades.
        <br />
        Elevate your future.
      </h1>
      <p className="mx-auto mt-6 max-w-xl text-base text-secondary sm:text-lg">
        Real past paper questions sorted by topic, with mark schemes, examiner
        comments and a Student Hub that shows what to revise next.
      </p>
      <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <Link
          href="#start"
          className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-accent px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent/90 sm:w-auto"
        >
          Start practising
        </Link>
        <Link
          href="#find-exam-level"
          className="inline-flex min-h-11 w-full items-center justify-center rounded-full border border-white/30 px-6 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-white/10 sm:w-auto"
        >
          Find your subject
        </Link>
      </div>
    </section>
  );
}
