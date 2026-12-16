import type { Metadata } from "next";
import Link from "next/link";
import { MistakeBank } from "@/components/study/MistakeBank";

export const metadata: Metadata = { title: "Saved & retries | ElevateU" };
export default function MistakeBankPage() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="brand-underline text-3xl font-bold tracking-tight sm:text-4xl">Saved &amp; retries</h1>
        <div className="flex flex-wrap gap-4"><Link href="/hub?view=mistakes" className="text-sm font-semibold text-accent hover:underline">Student Hub</Link><Link href="/my-subjects" className="text-sm font-semibold text-accent hover:underline">My Subjects</Link></div>
      </div>
      <p className="mt-2 text-sm text-secondary sm:text-base">Find bookmarks and tricky questions together. Sign-in and sync availability may vary by device.</p>
      <MistakeBank />
    </div>
  );
}
