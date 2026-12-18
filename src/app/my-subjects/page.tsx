import { auth } from "@clerk/nextjs/server";
import { isClerkConfigured } from "@/lib/clerk";
import type { Metadata } from "next";
import { MySubjects } from "@/components/study/MySubjects";

export const metadata: Metadata = { title: "My Subjects | ElevateU" };

export default async function MySubjectsPage() {
  const userId=(isClerkConfigured?(await auth()).userId:null)??"visitor";
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <MySubjects userId={userId} />
    </div>
  );
}
