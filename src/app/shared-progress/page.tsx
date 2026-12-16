import type { Metadata } from "next";
import { SharedProgressView } from "@/components/progress/SharedProgressView";

export const metadata: Metadata = {
  title: "Shared progress | ElevateU",
  robots: { index: false, follow: false },
};

// The snapshot lives in the URL fragment, which only the browser can read.
export default function SharedProgressPage() {
  return <div className="mx-auto max-w-4xl px-4 py-10 sm:py-14"><SharedProgressView /></div>;
}
