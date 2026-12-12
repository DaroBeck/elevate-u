import Link from "next/link";

export function AuthNotConfigured({ title }: { title: string }) {
  return (
    <div className="mx-auto flex max-w-sm flex-col items-center rounded-2xl border border-white/10 bg-primary-light px-6 py-10 text-center">
      <h1 className="text-xl font-bold text-foreground">{title}</h1>
      <p className="mt-3 text-sm text-secondary">
        Sign-in isn&apos;t available on this deployment. You can still browse subjects and use the free study tools without an account.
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
