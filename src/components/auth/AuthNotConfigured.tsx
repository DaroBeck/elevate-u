import Link from "next/link";

export function AuthNotConfigured({ title }: { title: string }) {
  return (
    <div className="mx-auto flex max-w-sm flex-col items-center rounded-2xl border border-white/10 bg-primary-light px-6 py-10 text-center">
      <h1 className="text-xl font-bold text-foreground">{title}</h1>
      <p className="mt-3 text-sm text-secondary">
        Authentication isn&apos;t configured yet. Add{" "}
        <code className="rounded bg-white/10 px-1 py-0.5 text-xs">
          NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
        </code>{" "}
        and{" "}
        <code className="rounded bg-white/10 px-1 py-0.5 text-xs">
          CLERK_SECRET_KEY
        </code>{" "}
        to your <code className="rounded bg-white/10 px-1 py-0.5 text-xs">.env</code>{" "}
        file to enable sign in.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-full border border-white/30 px-5 py-2 text-sm font-semibold text-foreground hover:bg-white/10 transition-colors"
      >
        Back to home
      </Link>
    </div>
  );
}
