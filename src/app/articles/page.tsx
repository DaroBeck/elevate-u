import type { Metadata } from "next";
import { ComingSoon } from "@/components/layout/ComingSoon";

export const metadata: Metadata = { title: "Articles | ElevateU" };

export default function ArticlesPage() {
  return <ComingSoon title="Articles" />;
}
