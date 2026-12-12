import type { Metadata } from "next";
import Link from "next/link";
import { MySubjects } from "@/components/study/MySubjects";

export const metadata: Metadata = { title: "My Subjects | ElevateU" };
export default function MySubjectsPage() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">My Subjects</h1>
        <Link href="/mistake-bank" className="text-sm font-semibold text-accent hover:underline">Mistake Bank</Link>
      </div>
      <p className="mt-2 text-sm text-secondary sm:text-base">Pick up where you left off. Pins and progress stay in this browser; no account needed.</p>
      <MySubjects />
    </div>
  );
}
